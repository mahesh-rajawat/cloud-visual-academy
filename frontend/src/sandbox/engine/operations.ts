/**
 * The sandbox's Resource Manager. Portal forms, the simulated CLI/PowerShell and lab setup all change state only
 * through these functions, so every path gets the same checks in the same order as Azure:
 * authorization (RBAC) → locks → resource rules → policy → apply.
 * State is immutable: each call returns a new state.
 */
import { intToIp, ipToInt, parseCidr } from '../../simulations/subnet'
import { TYPES, defaults, findByName, listProp, prop, resolveSubnet } from './catalog'
import { blockingLock, denyingPolicy } from './governance'
import { checkPermission, principalName } from './rbac'
import type { ActivityLogEntry, LockLevel, OperationError, OperationKind, PolicyAssignment, Resource, ResourceGroup, ResourceType, Result, SandboxState } from './types'

type Via = ActivityLogEntry['via']

export const subId = (state: SandboxState) => state.subscriptions[0]!.id
export const subScope = (state: SandboxState) => `/subscriptions/${subId(state)}`
export const rgScope = (state: SandboxState, rg: string) => `${subScope(state)}/resourceGroups/${rg}`
export const resourceId = (state: SandboxState, rg: string, type: ResourceType, name: string) => `${rgScope(state, rg)}/providers/${type}/${name}`

const fail = <T>(state: SandboxState, error: OperationError): Result<T> => ({ ok: false, error, state })

function log(state: SandboxState, entry: Omit<ActivityLogEntry, 'at' | 'caller'>): SandboxState {
  const e: ActivityLogEntry = { ...entry, at: Date.now(), caller: principalName(state, state.actor) }
  return { ...state, activityLog: [e, ...state.activityLog].slice(0, 200) }
}

/** Runs the RBAC and lock checks shared by every operation. */
function gate(state: SandboxState, target: string, armOperation: string, kind: OperationKind, via: Via): OperationError | null {
  const access = checkPermission(state, state.actor, target, armOperation)
  if (!access.allowed) {
    return {
      code: 'AuthorizationFailed',
      message: `The client '${principalName(state, state.actor)}' does not have authorization to perform action '${armOperation}' over scope '${target}'.`,
      explanation: access.reason,
      docs: 'https://learn.microsoft.com/azure/role-based-access-control/troubleshooting',
    }
  }
  // Role and policy assignments are extension resources and inherit locks; only lock management itself is exempt.
  if (!armOperation.toLowerCase().startsWith('microsoft.authorization/locks/')) {
    const lock = blockingLock(state, target, kind)
    if (lock) {
      return {
        code: 'ScopeLocked',
        message: `The scope '${target}' cannot perform ${kind} operation because following scope(s) are locked: '${lock.scope}'. Please remove the lock and try again.`,
        explanation: lock.level === 'CanNotDelete'
          ? `The ${lock.name} lock (CanNotDelete) at ${lock.scope} blocks deletes for everyone, including Owners.`
          : `The ${lock.name} lock (ReadOnly) at ${lock.scope} blocks every change, delete and POST action (such as start, restart and listing keys) for everyone, including Owners.`,
        docs: 'https://learn.microsoft.com/azure/azure-resource-manager/management/lock-resources',
      }
    }
  }
  void via
  return null
}

function nextIp(state: SandboxState, subnetRef: string, exceptId?: string): string {
  const s = resolveSubnet(state, subnetRef)!
  const c = parseCidr(String(s.subnet.addressPrefix))
  const used = new Set(state.resources.filter((r) => r.id !== exceptId && String(r.properties.subnet ?? '').toLowerCase() === subnetRef.toLowerCase()).map((r) => String(r.properties.privateIp)))
  // Azure keeps .0-.3 and the last address; the first usable is .4.
  for (let n = c.network + 4; n < c.network + 2 ** (32 - c.prefix) - 1; n++) if (!used.has(intToIp(n))) return intToIp(n)
  return ''
}

let ipCounter = 20
const publicIp = () => `20.61.${Math.floor(ipCounter / 250)}.${(ipCounter++ % 250) + 4}`

export interface ResourceInput {
  type: ResourceType
  name: string
  resourceGroup: string
  location?: string
  tags?: Record<string, string>
  properties?: Record<string, unknown>
}

/** Creates a resource, or updates it when it already exists (PUT semantics: given properties replace old ones). */
export function putResource(state: SandboxState, input: ResourceInput, via: Via): Result<Resource> {
  const def = TYPES[input.type]
  if (!def) return fail(state, { code: 'NotSupportedInSandbox', message: `Resource type ${input.type} is not supported in the sandbox.`, explanation: 'Only the resource types listed in the sandbox portal are simulated.' })
  const rg = state.resourceGroups.find((g) => g.name.toLowerCase() === input.resourceGroup.toLowerCase())
  if (!rg) return fail(state, { code: 'ResourceGroupNotFound', message: `Resource group '${input.resourceGroup}' could not be found.`, explanation: 'Create the resource group first. Every resource lives in exactly one resource group.' })
  const id = resourceId(state, rg.name, input.type, input.name)
  const prev = state.resources.find((r) => r.id.toLowerCase() === id.toLowerCase()) ?? null
  const denied = gate(state, id, `${input.type}/write`, 'write', via)
  if (denied) return fail(state, denied)

  const props = { ...(prev ? prev.properties : defaults(input.type)), ...(input.properties ?? {}) }
  if (prev) {
    for (const f of def.fields) {
      if (f.createOnly && input.properties && f.key in input.properties && JSON.stringify(input.properties[f.key]) !== JSON.stringify(prev.properties[f.key]))
        return fail(state, { code: 'InvalidParameter', message: `Property '${f.key}' cannot be changed after the resource is created.`, explanation: `${f.label} is fixed at creation. Create a new ${def.label.toLowerCase()} instead.` })
    }
  }
  const next: Resource = {
    id: prev?.id ?? id,
    type: input.type,
    name: prev?.name ?? input.name,
    subscriptionId: rg.subscriptionId,
    resourceGroup: rg.name,
    location: prev?.location ?? input.location ?? rg.location,
    tags: input.tags ?? prev?.tags ?? {},
    properties: props,
  }
  if (prev && input.location && input.location !== prev.location)
    return fail(state, { code: 'InvalidParameter', message: 'The location of an existing resource cannot be changed.', explanation: 'Moving a resource to another region means redeploying it (or using Azure Resource Mover).' })

  const invalid = def.validate?.(state, next, prev)
  if (invalid) return fail(state, { code: 'InvalidParameter', message: invalid, explanation: invalid, docs: def.docs })

  const policy = denyingPolicy(state, next)
  if (policy) {
    return fail(state, {
      code: 'RequestDisallowedByPolicy',
      message: `Resource '${next.name}' was disallowed by policy. Policy assignment: '${policy.assignment.name}'.`,
      explanation: `The "${policy.assignment.name}" assignment at ${policy.assignment.scope} denies this request because ${policy.reason}. Fix the request, or ask for an exemption.`,
      docs: 'https://learn.microsoft.com/azure/governance/policy/troubleshoot/general',
    })
  }

  // Values Azure fills in.
  if ('subnet' in next.properties && next.properties.subnet && (!next.properties.privateIp || (prev && prev.properties.subnet !== next.properties.subnet)))
    next.properties.privateIp = nextIp(state, String(next.properties.subnet), next.id)
  if (next.type === 'Microsoft.Network/publicIPAddresses' && !next.properties.ipAddress) next.properties.ipAddress = publicIp()

  let resources = prev ? state.resources.map((r) => (r.id === prev.id ? next : r)) : [...state.resources, next]
  // A private endpoint's DNS zone group writes the A record into the zone.
  if (next.type === 'Microsoft.Network/privateEndpoints' && next.properties.dnsZone) {
    resources = resources.map((z) => {
      if (z.type !== 'Microsoft.Network/privateDnsZones' || z.name !== next.properties.dnsZone) return z
      const records = listProp(prop(z, 'records')).filter((rec) => rec.name !== next.properties.target)
      return { ...z, properties: { ...z.properties, records: [...records, { name: next.properties.target, ip: next.properties.privateIp, managedBy: next.name }] } }
    })
  }
  const after = log({ ...state, resources }, { operation: `${input.type}/write`, target: next.id, status: 'Succeeded', via })
  return { ok: true, value: next, state: after }
}

export function deleteResource(state: SandboxState, id: string, via: Via): Result<null> {
  const r = state.resources.find((x) => x.id.toLowerCase() === id.toLowerCase())
  if (!r) return fail(state, { code: 'ResourceNotFound', message: `The resource '${id}' was not found.`, explanation: 'Check the name and resource group.' })
  const denied = gate(state, r.id, `${r.type}/delete`, 'delete', via)
  if (denied) return fail(state, denied)
  const blocked = TYPES[r.type].blocksDelete?.(state, r)
  if (blocked) return fail(state, { code: 'InUseCannotBeDeleted', message: blocked, explanation: blocked, docs: TYPES[r.type].docs })
  let resources = state.resources.filter((x) => x.id !== r.id)
  if (r.type === 'Microsoft.Network/privateEndpoints')
    resources = resources.map((z) => (z.type === 'Microsoft.Network/privateDnsZones' ? { ...z, properties: { ...z.properties, records: listProp(prop(z, 'records')).filter((rec) => rec.managedBy !== r.name) } } : z))
  return { ok: true, value: null, state: log({ ...state, resources, locks: state.locks.filter((l) => l.scope.toLowerCase() !== r.id.toLowerCase()) }, { operation: `${r.type}/delete`, target: r.id, status: 'Succeeded', via }) }
}

export type VmAction = 'start' | 'deallocate' | 'restart'

/** POST actions. ReadOnly locks block these too. */
export function resourceAction(state: SandboxState, id: string, action: VmAction | 'listKeys', via: Via): Result<unknown> {
  const r = state.resources.find((x) => x.id.toLowerCase() === id.toLowerCase())
  if (!r) return fail(state, { code: 'ResourceNotFound', message: `The resource '${id}' was not found.`, explanation: 'Check the name and resource group.' })
  const op = `${r.type}/${action}/action`
  const denied = gate(state, r.id, op, 'action', via)
  if (denied) return fail(state, denied)
  if (action === 'listKeys') {
    if (r.type !== 'Microsoft.Storage/storageAccounts') return fail(state, { code: 'InvalidParameter', message: 'listKeys works on storage accounts only.', explanation: 'Only storage accounts have account keys in the sandbox.' })
    return { ok: true, value: [{ keyName: 'key1', value: '(simulated key: not a real secret)' }, { keyName: 'key2', value: '(simulated key: not a real secret)' }], state: log(state, { operation: op, target: r.id, status: 'Succeeded', via }) }
  }
  if (r.type !== 'Microsoft.Compute/virtualMachines') return fail(state, { code: 'InvalidParameter', message: `${action} works on virtual machines only.`, explanation: 'Start, deallocate and restart are VM actions.' })
  const powerState = action === 'deallocate' ? 'deallocated' : 'running'
  const resources = state.resources.map((x) => (x.id === r.id ? { ...x, properties: { ...x.properties, powerState } } : x))
  return { ok: true, value: powerState, state: log({ ...state, resources }, { operation: op, target: r.id, status: 'Succeeded', via }) }
}

export function createResourceGroup(state: SandboxState, name: string, location: string, via: Via, tags: Record<string, string> = {}): Result<ResourceGroup> {
  if (!/^[\w.()-]{1,90}$/.test(name) || name.endsWith('.')) return fail(state, { code: 'InvalidParameter', message: 'Resource group names are 1 to 90 characters: letters, numbers, underscores, hyphens, periods and parentheses, and can\'t end with a period.', explanation: 'Pick a valid name.' })
  const id = rgScope(state, name)
  const denied = gate(state, id, 'Microsoft.Resources/subscriptions/resourceGroups/write', 'write', via)
  if (denied) return fail(state, denied)
  const existing = state.resourceGroups.find((g) => g.name.toLowerCase() === name.toLowerCase())
  if (existing && existing.location !== location) return fail(state, { code: 'Conflict', message: `Invalid resource group location '${location}'. The Resource group already exists in location '${existing.location}'.`, explanation: 'A resource group\'s location is fixed. It only stores the group\'s metadata.' })
  const rg: ResourceGroup = existing ? { ...existing, tags: { ...existing.tags, ...tags } } : { id, name, subscriptionId: subId(state), location, tags }
  const groups = existing ? state.resourceGroups.map((g) => (g === existing ? rg : g)) : [...state.resourceGroups, rg]
  return { ok: true, value: rg, state: log({ ...state, resourceGroups: groups }, { operation: 'Microsoft.Resources/subscriptions/resourceGroups/write', target: id, status: 'Succeeded', via }) }
}

export function deleteResourceGroup(state: SandboxState, name: string, via: Via): Result<null> {
  const rg = state.resourceGroups.find((g) => g.name.toLowerCase() === name.toLowerCase())
  if (!rg) return fail(state, { code: 'ResourceGroupNotFound', message: `Resource group '${name}' could not be found.`, explanation: 'Check the name.' })
  const denied = gate(state, rg.id, 'Microsoft.Resources/subscriptions/resourceGroups/delete', 'delete', via)
  if (denied) return fail(state, denied)
  const inside = state.resources.filter((r) => r.resourceGroup === rg.name)
  // Azure deletes in dependency order; resources other groups still depend on stop the delete.
  for (const r of inside) {
    const blocked = TYPES[r.type].blocksDelete?.({ ...state, resources: state.resources.filter((x) => x.resourceGroup !== rg.name || x.id === r.id) }, r)
    if (blocked) return fail(state, { code: 'InUseCannotBeDeleted', message: `${r.name}: ${blocked}`, explanation: 'Something outside this resource group still depends on a resource inside it.' })
  }
  const prefix = rg.id.toLowerCase()
  return {
    ok: true,
    value: null,
    state: log({
      ...state,
      resourceGroups: state.resourceGroups.filter((g) => g !== rg),
      resources: state.resources.filter((r) => r.resourceGroup !== rg.name),
      locks: state.locks.filter((l) => !l.scope.toLowerCase().startsWith(prefix)),
      roleAssignments: state.roleAssignments.filter((a) => !a.scope.toLowerCase().startsWith(prefix)),
      policyAssignments: state.policyAssignments.filter((p) => !p.scope.toLowerCase().startsWith(prefix)),
    }, { operation: 'Microsoft.Resources/subscriptions/resourceGroups/delete', target: rg.id, status: 'Succeeded', via }),
  }
}

function scopeExists(state: SandboxState, scope: string): boolean {
  const s = scope.toLowerCase()
  return s === subScope(state).toLowerCase() || state.resourceGroups.some((g) => g.id.toLowerCase() === s) || state.resources.some((r) => r.id.toLowerCase() === s)
    || state.managementGroups.some((m) => `/providers/microsoft.management/managementgroups/${m.id}`.toLowerCase() === s)
}

let seq = 0
const newId = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`

export function createRoleAssignment(state: SandboxState, principalId: string, roleName: string, scope: string, via: Via): Result<string> {
  if (!scopeExists(state, scope)) return fail(state, { code: 'ResourceNotFound', message: `Scope '${scope}' was not found.`, explanation: 'Use the ID of an existing management group, subscription, resource group or resource.' })
  const denied = gate(state, scope, 'Microsoft.Authorization/roleAssignments/write', 'write', via)
  if (denied) return fail(state, denied)
  if (state.roleAssignments.some((a) => a.principalId === principalId && a.roleName === roleName && a.scope.toLowerCase() === scope.toLowerCase()))
    return fail(state, { code: 'Conflict', message: 'RoleAssignmentExists: The role assignment already exists.', explanation: 'This principal already has this role at this scope.' })
  const id = newId('ra')
  return { ok: true, value: id, state: log({ ...state, roleAssignments: [...state.roleAssignments, { id, principalId, roleName, scope }] }, { operation: 'Microsoft.Authorization/roleAssignments/write', target: scope, status: 'Succeeded', via, detail: `${roleName} → ${principalName(state, principalId)}` }) }
}

export function deleteRoleAssignment(state: SandboxState, id: string, via: Via): Result<null> {
  const a = state.roleAssignments.find((x) => x.id === id)
  if (!a) return fail(state, { code: 'ResourceNotFound', message: 'Role assignment not found.', explanation: 'It may already be removed.' })
  const denied = gate(state, a.scope, 'Microsoft.Authorization/roleAssignments/delete', 'delete', via)
  if (denied) return fail(state, denied)
  return { ok: true, value: null, state: log({ ...state, roleAssignments: state.roleAssignments.filter((x) => x !== a) }, { operation: 'Microsoft.Authorization/roleAssignments/delete', target: a.scope, status: 'Succeeded', via }) }
}

export function createLock(state: SandboxState, name: string, level: LockLevel, scope: string, via: Via): Result<string> {
  if (!scopeExists(state, scope) || scope.toLowerCase().includes('managementgroups')) return fail(state, { code: 'InvalidParameter', message: `Locks can be applied to a subscription, resource group or resource. '${scope}' is not one of these.`, explanation: 'You can\'t lock a management group.' })
  const denied = gate(state, scope, 'Microsoft.Authorization/locks/write', 'write', via)
  if (denied) return fail(state, denied)
  const id = newId('lock')
  const locks = [...state.locks.filter((l) => !(l.name === name && l.scope.toLowerCase() === scope.toLowerCase())), { id, name, level, scope }]
  return { ok: true, value: id, state: log({ ...state, locks }, { operation: 'Microsoft.Authorization/locks/write', target: scope, status: 'Succeeded', via, detail: `${level} lock ${name}` }) }
}

export function deleteLock(state: SandboxState, id: string, via: Via): Result<null> {
  const l = state.locks.find((x) => x.id === id)
  if (!l) return fail(state, { code: 'ResourceNotFound', message: 'Lock not found.', explanation: 'It may already be removed.' })
  const denied = gate(state, l.scope, 'Microsoft.Authorization/locks/delete', 'delete', via)
  if (denied) return fail(state, denied)
  return { ok: true, value: null, state: log({ ...state, locks: state.locks.filter((x) => x !== l) }, { operation: 'Microsoft.Authorization/locks/delete', target: l.scope, status: 'Succeeded', via }) }
}

export function createPolicyAssignment(state: SandboxState, input: Omit<PolicyAssignment, 'id'>, via: Via): Result<string> {
  if (!scopeExists(state, input.scope)) return fail(state, { code: 'ResourceNotFound', message: `Scope '${input.scope}' was not found.`, explanation: 'Assign policy to a management group, subscription or resource group that exists.' })
  const denied = gate(state, input.scope, 'Microsoft.Authorization/policyAssignments/write', 'write', via)
  if (denied) return fail(state, denied)
  const id = newId('pa')
  const rest = state.policyAssignments.filter((p) => !(p.name === input.name && p.scope.toLowerCase() === input.scope.toLowerCase()))
  return { ok: true, value: id, state: log({ ...state, policyAssignments: [...rest, { ...input, id }] }, { operation: 'Microsoft.Authorization/policyAssignments/write', target: input.scope, status: 'Succeeded', via, detail: input.name }) }
}

export function deletePolicyAssignment(state: SandboxState, id: string, via: Via): Result<null> {
  const p = state.policyAssignments.find((x) => x.id === id)
  if (!p) return fail(state, { code: 'ResourceNotFound', message: 'Policy assignment not found.', explanation: 'It may already be removed.' })
  const denied = gate(state, p.scope, 'Microsoft.Authorization/policyAssignments/delete', 'delete', via)
  if (denied) return fail(state, denied)
  return { ok: true, value: null, state: log({ ...state, policyAssignments: state.policyAssignments.filter((x) => x !== p) }, { operation: 'Microsoft.Authorization/policyAssignments/delete', target: p.scope, status: 'Succeeded', via }) }
}

/** Convenience used by forms and the terminal. */
export function getResource(state: SandboxState, type: ResourceType, name: string, rg?: string): Resource | undefined {
  return findByName(state, type, name, rg)
}

export function isPrivate(ip: string): boolean {
  try { const n = ipToInt(ip); return (n >>> 24) === 10 || (n >>> 20) === (172 << 4 | 1) || (n >>> 16) === (192 << 8 | 168) } catch { return false }
}
