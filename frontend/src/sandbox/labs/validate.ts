/** Grades a lab against the simulated environment's actual configuration and behaviour. */
import { evaluateAutoscale, traceFlow, traceStorageAccess, type Trace } from '../engine/evaluate'
import { denyingPolicy } from '../engine/governance'
import { checkPermission, resolvePrincipal, scopeChain } from '../engine/rbac'
import { resolveScope } from '../engine/seed'
import type { Resource, SandboxState } from '../engine/types'
import type { Check, Condition, LabDefinition, Task } from './schema'

export interface CheckResult { label: string; passed: boolean; detail: string; trace?: Trace }
export interface TaskResult { taskId: string; title: string; passed: boolean; points: number; earned: number; checks: CheckResult[] }
export interface LabResult { score: number; max: number; percent: number; tasks: TaskResult[] }

function at(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), obj)
}

export function meets(target: unknown, c: Condition): boolean {
  const v = at(target, c.path)
  switch (c.op) {
    case 'eq': return String(v).toLowerCase() === String(c.value).toLowerCase()
    case 'neq': return String(v).toLowerCase() !== String(c.value).toLowerCase()
    case 'in': return (c.value as unknown[]).map((x) => String(x).toLowerCase()).includes(String(v).toLowerCase())
    case 'includes': return (Array.isArray(v) ? v : String(v ?? '').split(',')).map((x) => String(x).trim().toLowerCase()).includes(String(c.value).toLowerCase())
    case 'gte': return Number(v) >= Number(c.value)
    case 'lte': return Number(v) <= Number(c.value)
    case 'truthy': return !!v && v !== 'false'
    case 'falsy': return !v || v === 'false'
    case 'some': return Array.isArray(v) && v.some((item) => (c.where ?? []).every((w) => meets(item, w)))
  }
}

function runCheck(state: SandboxState, c: Check): CheckResult {
  const res = (passed: boolean, detail?: string, trace?: Trace): CheckResult => ({ label: c.label, passed, detail: passed ? (detail ?? 'Done.') : `${c.fail}${detail ? ` (${detail})` : ''}`, trace })
  switch (c.kind) {
    case 'resource': {
      const candidates = state.resources.filter((r) => r.type === c.type && (!c.name || r.name.toLowerCase() === c.name.toLowerCase()) && (!c.resourceGroup || r.resourceGroup.toLowerCase() === c.resourceGroup.toLowerCase()))
      const ok = candidates.some((r: Resource) => (c.where ?? []).every((w) => meets(r, w)))
      return res(c.expect === 'absent' ? !ok : ok)
    }
    case 'flow': {
      const t = traceFlow(state, c)
      if (t.unsupported) return { label: c.label, passed: false, detail: `Not checked: ${t.summary}`, trace: t }
      return res(t.allowed === (c.expect === 'allowed'), t.summary, t)
    }
    case 'permission': {
      const id = resolvePrincipal(state, c.principal)
      if (!id) return res(false, `unknown principal ${c.principal}`)
      const d = checkPermission(state, id, resolveScope(state, c.scope), c.operation, c.dataPlane)
      return res(d.allowed === (c.expect === 'allowed'), d.reason)
    }
    case 'storageAccess': {
      const principal = c.principal ? resolvePrincipal(state, c.principal) ?? c.principal : undefined
      const t = traceStorageAccess(state, { ...c, principal })
      const viaPe = t.hops.some((h) => h.stage === 'firewall' && h.title.startsWith('Private endpoint') && h.ok)
      const ok = t.allowed === (c.expect === 'allowed') && (!c.mustUsePrivateEndpoint || viaPe)
      return res(ok, c.mustUsePrivateEndpoint && t.allowed && !viaPe ? 'the request worked, but over the public endpoint, not the private endpoint' : t.summary, t)
    }
    case 'autoscale': {
      const r = evaluateAutoscale(state, c.vmss, c.cpu, c.minutes)
      const got = r.after > r.before ? 'out' : r.after < r.before ? 'in' : 'none'
      return res(got === c.expect, `CPU ${c.cpu}% for ${c.minutes} min: ${r.trace.summary}`, r.trace)
    }
    case 'lock': {
      const scope = resolveScope(state, c.scope)
      const chain = scopeChain(state, scope).map((s) => s.toLowerCase())
      const found = state.locks.find((l) => chain.includes(l.scope.toLowerCase()) && (!c.level || l.level === c.level))
      return res((c.expect ?? 'present') === 'present' ? !!found : !found, found ? `${found.level} lock ${found.name} at ${found.scope}` : undefined)
    }
    case 'policyWouldDeny': {
      const scope = resolveScope(state, c.scope)
      const probe: Resource = { id: `${scope}/providers/${c.resource.type}/policy-probe`, type: c.resource.type, name: 'policy-probe', subscriptionId: state.subscriptions[0]!.id, resourceGroup: scope.split('/resourceGroups/')[1]?.split('/')[0] ?? '', location: c.resource.location, tags: c.resource.tags ?? {}, properties: c.resource.properties ?? {} }
      const d = denyingPolicy(state, probe)
      return res(!!d === c.expect, d ? `denied by ${d.assignment.name}: ${d.reason}` : 'no enforced policy denies it')
    }
    case 'roleCount': {
      const id = c.principal ? resolvePrincipal(state, c.principal) : null
      const scope = c.scope ? resolveScope(state, c.scope).toLowerCase() : null
      const n = state.roleAssignments.filter((a) => (!id || a.principalId === id) && (!c.role || a.roleName === c.role) && (!scope || a.scope.toLowerCase() === scope)).length
      return res(n <= c.max, `${n} found`)
    }
    case 'distinct': {
      const values = new Set(state.resources.filter((r) => r.type === c.type && (c.where ?? []).every((w) => meets(r, w))).map((r) => String(at(r, c.path))))
      return res(values.size >= c.min, `${values.size} different value(s): ${[...values].join(', ') || 'none'}`)
    }
    case 'any': {
      const results = c.of.map((x) => runCheck(state, x))
      const hit = results.find((r) => r.passed)
      return { label: c.label, passed: !!hit, detail: hit ? hit.detail : c.fail, trace: hit?.trace ?? results[0]?.trace }
    }
  }
}

export function gradeTask(state: SandboxState, task: Task): TaskResult {
  const checks = task.checks.map((c) => runCheck(state, c))
  const passed = checks.every((c) => c.passed)
  // Partial credit: each independent check is worth an equal share of the task.
  const earned = Math.round((task.points * checks.filter((c) => c.passed).length) / Math.max(1, checks.length))
  return { taskId: task.id, title: task.title, passed, points: task.points, earned, checks }
}

export function gradeLab(state: SandboxState, lab: LabDefinition): LabResult {
  const tasks = lab.tasks.map((t) => gradeTask(state, t))
  const score = tasks.reduce((n, t) => n + t.earned, 0)
  const max = tasks.reduce((n, t) => n + t.points, 0)
  return { score, max, percent: max ? Math.round((score / max) * 100) : 0, tasks }
}

