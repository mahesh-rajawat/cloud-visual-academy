/**
 * Builds a lab's starting environment from plain data. Setup runs through the same Resource Manager as the student
 * (so IPs are assigned and every rule is checked), as a temporary setup identity that is removed afterwards.
 */
import { createLock, createPolicyAssignment, createResourceGroup, createRoleAssignment, putResource, rgScope, subScope, type ResourceInput } from './operations'
import { resolvePrincipal } from './rbac'
import type { DirectoryGroup, DirectoryUser, LockLevel, ManagementGroup, PolicyAssignment, ResourceType, SandboxState, ServicePrincipal } from './types'

/** Scope shorthand used in lab files: 'subscription', 'rg:<name>' or '<type>:<rg>/<name>'. */
export type ScopeRef = string

export interface LabSeed {
  managementGroups?: ManagementGroup[]
  resourceGroups: Array<{ name: string; location: string; tags?: Record<string, string> }>
  resources?: ResourceInput[]
  users?: DirectoryUser[]
  groups?: DirectoryGroup[]
  servicePrincipals?: ServicePrincipal[]
  roleAssignments?: Array<{ principal: string; role: string; scope: ScopeRef }>
  locks?: Array<{ name: string; level: LockLevel; scope: ScopeRef }>
  policies?: Array<Omit<PolicyAssignment, 'id' | 'scope' | 'notScopes' | 'enforcementMode'> & { scope: ScopeRef; notScopes?: ScopeRef[]; enforcementMode?: PolicyAssignment['enforcementMode'] }>
  /** Who the student acts as. Defaults to "you", an Owner of the subscription. */
  actor?: string
}

export const STUDENT = 'you'
const SETUP = 'lab-setup'

export function resolveScope(state: SandboxState, ref: ScopeRef): string {
  if (ref === 'subscription') return subScope(state)
  if (ref.startsWith('rg:')) return rgScope(state, ref.slice(3))
  if (ref.startsWith('mg:')) return `/providers/Microsoft.Management/managementGroups/${ref.slice(3)}`
  const m = /^(Microsoft\.[^:]+):([^/]+)\/(.+)$/.exec(ref)
  if (m) return `${rgScope(state, m[2]!)}/providers/${m[1] as ResourceType}/${m[3]}`
  return ref
}

export function emptyState(): SandboxState {
  return {
    version: 1,
    tenantId: 'contoso.onmicrosoft.com',
    managementGroups: [{ id: 'contoso', name: 'Contoso (root)', parentId: null }],
    subscriptions: [{ id: '00000000-sbx0-4000-8000-000000000001', name: 'Sandbox subscription', managementGroupId: 'contoso' }],
    resourceGroups: [],
    resources: [],
    users: [{ id: STUDENT, name: 'You (lab student)', userPrincipalName: 'student@contoso.onmicrosoft.com' }],
    groups: [],
    servicePrincipals: [{ id: SETUP, name: 'Lab setup', kind: 'servicePrincipal' }],
    roleAssignments: [],
    locks: [],
    policyAssignments: [],
    actor: STUDENT,
    activityLog: [],
  }
}

export function buildState(seed: LabSeed): SandboxState {
  let s = emptyState()
  s = {
    ...s,
    managementGroups: seed.managementGroups ?? s.managementGroups,
    users: [...s.users, ...(seed.users ?? [])],
    groups: seed.groups ?? [],
    servicePrincipals: [...s.servicePrincipals, ...(seed.servicePrincipals ?? [])],
    roleAssignments: [{ id: 'ra-setup', principalId: SETUP, roleName: 'Owner', scope: subScope(s) }],
    actor: SETUP,
  }
  if (seed.managementGroups?.length) s.subscriptions = s.subscriptions.map((x) => ({ ...x, managementGroupId: seed.managementGroups!.find((m) => !m.parentId)?.id ?? x.managementGroupId }))
  const must = <T>(r: { ok: true; state: SandboxState; value: T } | { ok: false; error: { message: string }; state: SandboxState }, what: string) => {
    if (!r.ok) throw new Error(`Lab setup failed at ${what}: ${r.error.message}`)
    s = r.state
  }
  for (const g of seed.resourceGroups) must(createResourceGroup(s, g.name, g.location, 'lab', g.tags), `resource group ${g.name}`)
  // Create in the given order; lab files list dependencies first.
  for (const r of seed.resources ?? []) must(putResource(s, r, 'lab'), `${r.type} ${r.name}`)
  for (const a of seed.roleAssignments ?? []) {
    const id = resolvePrincipal(s, a.principal)
    if (!id) throw new Error(`Lab setup: unknown principal ${a.principal}`)
    must(createRoleAssignment(s, id, a.role, resolveScope(s, a.scope), 'lab'), `role ${a.role}`)
  }
  for (const p of seed.policies ?? []) must(createPolicyAssignment(s, { ...p, scope: resolveScope(s, p.scope), notScopes: (p.notScopes ?? []).map((n) => resolveScope(s, n)), enforcementMode: p.enforcementMode ?? 'Default' }, 'lab'), `policy ${p.name}`)
  for (const l of seed.locks ?? []) must(createLock(s, l.name, l.level, resolveScope(s, l.scope), 'lab'), `lock ${l.name}`)
  const actor = seed.actor ?? STUDENT
  const studentHasRole = (seed.roleAssignments ?? []).some((a) => a.principal === STUDENT)
  return {
    ...s,
    roleAssignments: [...s.roleAssignments.filter((a) => a.principalId !== SETUP), ...(studentHasRole || seed.actor ? [] : [{ id: 'ra-student', principalId: STUDENT, roleName: 'Owner', scope: subScope(s) }])],
    servicePrincipals: s.servicePrincipals.filter((p) => p.id !== SETUP),
    actor,
    activityLog: [],
  }
}
