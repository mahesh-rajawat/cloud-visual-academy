/**
 * Azure RBAC for the sandbox, including the data plane (DataActions), which the lesson-level model in
 * src/simulations/rbac.ts leaves out.
 *
 * Modelled (https://learn.microsoft.com/azure/role-based-access-control/overview,
 * https://learn.microsoft.com/azure/role-based-access-control/role-definitions):
 *  - Access is the union of every role assigned to the principal and its groups, at the scope and all parent scopes.
 *  - Allowed = Actions minus NotActions (and DataActions minus NotDataActions). NotActions are not deny rules.
 *  - Management (Actions) and data (DataActions) permissions are separate: Owner gives no blob data access.
 */
import { operationMatches } from '../../simulations/rbac'
import type { SandboxState } from './types'

export interface SandboxRole {
  name: string
  actions: string[]
  notActions: string[]
  dataActions: string[]
  description: string
}

const role = (name: string, actions: string[], notActions: string[], dataActions: string[], description: string): SandboxRole => ({ name, actions, notActions, dataActions, description })

export const ROLES: Record<string, SandboxRole> = Object.fromEntries([
  role('Owner', ['*'], [], [], 'Full access to manage all resources, including giving roles to others. No data access by itself.'),
  role('Contributor', ['*'], ['Microsoft.Authorization/*/Delete', 'Microsoft.Authorization/*/Write', 'Microsoft.Authorization/elevateAccess/Action'], [], 'Manage all resources, but not give access or manage policy and locks.'),
  role('Reader', ['*/read'], [], [], 'View all resources, change nothing.'),
  role('User Access Administrator', ['*/read', 'Microsoft.Authorization/*'], [], [], 'Manage who has access (role assignments).'),
  role('Role Based Access Control Administrator', ['*/read', 'Microsoft.Authorization/roleAssignments/*'], [], [], 'Manage role assignments only.'),
  role('Virtual Machine Contributor', ['Microsoft.Compute/virtualMachines/*', 'Microsoft.Network/networkInterfaces/*', 'Microsoft.Network/virtualNetworks/subnets/join/action', 'Microsoft.Resources/subscriptions/resourceGroups/read', '*/read'], [], [], 'Manage virtual machines, but not the network they connect to or access to them.'),
  role('Network Contributor', ['Microsoft.Network/*', '*/read'], [], [], 'Manage networks, but not access to them.'),
  role('Storage Account Contributor', ['Microsoft.Storage/storageAccounts/*', '*/read'], [], [], 'Manage storage accounts, including reading the keys. No data access through Entra ID.'),
  role('Storage Blob Data Reader', ['Microsoft.Storage/storageAccounts/blobServices/containers/read'], [], ['Microsoft.Storage/storageAccounts/blobServices/containers/blobs/read'], 'Read and list blobs (data plane).'),
  role('Storage Blob Data Contributor', ['Microsoft.Storage/storageAccounts/blobServices/containers/*'], [], ['Microsoft.Storage/storageAccounts/blobServices/containers/blobs/*'], 'Read, write and delete blobs (data plane).'),
  role('Resource Policy Contributor', ['Microsoft.Authorization/policyAssignments/*', 'Microsoft.Authorization/policyDefinitions/*', '*/read'], [], [], 'Create and manage policy assignments.'),
  role('Backup Contributor', ['Microsoft.RecoveryServices/*', 'Microsoft.Compute/virtualMachines/read', '*/read'], [], [], 'Manage backup, but not delete vaults or give access.'),
  role('Monitoring Contributor', ['Microsoft.Insights/*', 'Microsoft.OperationalInsights/*', '*/read'], [], [], 'Manage monitoring settings, alerts and diagnostic settings.'),
].map((r) => [r.name, r]))

/** Scope chain from the target up to the management group root, target first. */
export function scopeChain(state: SandboxState, scope: string): string[] {
  const s = scope.replace(/\/+$/, '')
  const out: string[] = []
  const m = /^(\/subscriptions\/[^/]+)(\/resourceGroups\/[^/]+)?(\/providers\/.+)?$/i.exec(s)
  if (m) {
    if (m[3]) out.push(s)
    if (m[2]) out.push(m[1]! + m[2])
    out.push(m[1]!)
    const sub = state.subscriptions.find((x) => `/subscriptions/${x.id}`.toLowerCase() === m[1]!.toLowerCase())
    let mg = sub?.managementGroupId ?? null
    while (mg) {
      out.push(`/providers/Microsoft.Management/managementGroups/${mg}`)
      mg = state.managementGroups.find((g) => g.id === mg)?.parentId ?? null
    }
  } else {
    let mg: string | null = s.split('/').pop() ?? null
    while (mg) {
      out.push(`/providers/Microsoft.Management/managementGroups/${mg}`)
      mg = state.managementGroups.find((g) => g.id === mg)?.parentId ?? null
    }
  }
  return out
}

export function principalName(state: SandboxState, id: string): string {
  return state.users.find((u) => u.id === id)?.name ?? state.groups.find((g) => g.id === id)?.name ?? state.servicePrincipals.find((p) => p.id === id)?.name ?? id
}

/** Accepts an ID, display name or sign-in name. */
export function resolvePrincipal(state: SandboxState, ref: string): string | null {
  const r = ref.toLowerCase()
  const hit = [...state.users.map((u) => [u.id, u.name, u.userPrincipalName]), ...state.groups.map((g) => [g.id, g.name]), ...state.servicePrincipals.map((p) => [p.id, p.name])]
    .find((names) => names.some((n) => n?.toLowerCase() === r))
  return hit ? hit[0]! : null
}

export interface AccessDecision {
  allowed: boolean
  /** Role assignments that apply at this scope (granting or not). */
  applying: Array<{ roleName: string; scope: string; via: string; inherited: boolean; grants: boolean }>
  reason: string
}

const allows = (patterns: string[], op: string) => patterns.some((p) => operationMatches(p, op))

/** Checks one operation. `dataPlane` operations are matched against DataActions only. */
export function checkPermission(state: SandboxState, principalId: string, scope: string, operation: string, dataPlane = false): AccessDecision {
  const identities = new Set([principalId, ...state.groups.filter((g) => g.members.includes(principalId)).map((g) => g.id)])
  const chain = scopeChain(state, scope).map((s) => s.toLowerCase())
  const applying = state.roleAssignments
    .filter((a) => identities.has(a.principalId) && chain.includes(a.scope.toLowerCase()))
    .map((a) => {
      const r = ROLES[a.roleName]
      const grants = !!r && (dataPlane ? allows(r.dataActions, operation) : allows(r.actions, operation) && !allows(r.notActions, operation))
      return { roleName: a.roleName, scope: a.scope, via: a.principalId === principalId ? 'directly' : `through group ${principalName(state, a.principalId)}`, inherited: a.scope.toLowerCase() !== chain[0], grants }
    })
  const g = applying.find((x) => x.grants)
  const who = principalName(state, principalId)
  if (g) return { allowed: true, applying, reason: `${who} has ${g.roleName} ${g.via} at ${g.scope}${g.inherited ? ' (inherited down to this scope)' : ''}, which allows ${operation}.` }
  if (!applying.length) return { allowed: false, applying, reason: `${who} has no role at ${scope} or any scope above it.` }
  const mgmtOnly = dataPlane && applying.some((a) => ROLES[a.roleName]?.actions.length)
  return {
    allowed: false,
    applying,
    reason: mgmtOnly
      ? `${who} has ${applying.map((a) => a.roleName).join(', ')}, but these roles only manage the resource. Reading or writing data needs a data role such as Storage Blob Data Reader.`
      : `${who} has ${applying.map((a) => a.roleName).join(', ')}, but none of them allows ${operation}${applying.some((a) => ROLES[a.roleName]?.notActions.some((n) => operationMatches(n, operation))) ? ' (it is removed by NotActions)' : ''}.`,
  }
}
