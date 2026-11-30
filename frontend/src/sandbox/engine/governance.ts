/**
 * Resource locks and Azure Policy as the sandbox's Resource Manager applies them.
 *
 * Locks (https://learn.microsoft.com/azure/azure-resource-manager/management/lock-resources):
 *  - Apply to everyone, including Owner, and are inherited by child scopes.
 *  - CanNotDelete blocks delete. ReadOnly blocks write, delete and POST actions (for example listKeys, start, restart).
 *  - Deleting a scope fails when anything inside it is locked.
 *  - Only management-plane requests are affected. Role and policy assignments are extension resources and inherit the
 *    lock of the scope they sit on (documented example: ReadOnly on a storage account blocks role assignments on it);
 *    creating and deleting locks is not blocked.
 * Policy (https://learn.microsoft.com/azure/governance/policy/concepts/effect-basics):
 *  - Deny effects block create/update requests that break the rule; existing resources are only reported.
 *  - enforcementMode DoNotEnforce stops the effect but compliance is still reported.
 *  - notScopes (exclusions) skip the assignment for that scope and everything under it.
 *  - Deny doesn't evaluate deletes.
 */
import type { ManagementLock, OperationKind, PolicyAssignment, Resource, SandboxState } from './types'
import { scopeChain } from './rbac'

const lower = (s: string) => s.toLowerCase()
const under = (target: string, scope: string) => lower(target) === lower(scope) || lower(target).startsWith(lower(scope) + '/')

/** The lock that blocks this operation, if any. */
export function blockingLock(state: SandboxState, target: string, kind: OperationKind): ManagementLock | null {
  const chain = scopeChain(state, target).map(lower)
  const inherited = state.locks.filter((l) => chain.includes(lower(l.scope)))
  const below = kind === 'delete' ? state.locks.filter((l) => under(l.scope, target) && lower(l.scope) !== lower(target)) : []
  const candidates = [...inherited, ...below]
  if (kind === 'delete') return candidates[0] ?? null
  return candidates.find((l) => l.level === 'ReadOnly') ?? null
}

export const POLICY_DEFINITIONS: Record<PolicyAssignment['definition'], { displayName: string; description: string; parameters: string[] }> = {
  allowedLocations: { displayName: 'Allowed locations', description: 'Resources may only be created in the listed regions. (Resource groups are covered by a separate built-in policy.)', parameters: ['listOfAllowedLocations'] },
  requireTag: { displayName: 'Require a tag on resources', description: 'Resources must have the named tag.', parameters: ['tagName'] },
  allowedVmSizes: { displayName: 'Allowed virtual machine size SKUs', description: 'VMs and scale sets may only use the listed sizes.', parameters: ['listOfAllowedSKUs'] },
  denyStoragePublicAccess: { displayName: 'Storage accounts should disable public network access', description: 'Storage accounts must set public network access to Disabled (Deny effect).', parameters: [] },
}

/** Returns why a resource breaks the policy, or null when it complies. */
export function violation(p: PolicyAssignment, r: Resource): string | null {
  switch (p.definition) {
    case 'allowedLocations': {
      const allowed = (p.parameters.listOfAllowedLocations as string[] | undefined) ?? []
      return allowed.includes(r.location) || r.location === 'global' ? null : `location ${r.location} is not in the allowed list (${allowed.join(', ')})`
    }
    case 'requireTag': {
      const tag = String(p.parameters.tagName ?? '')
      return tag && !(tag in r.tags) ? `the tag "${tag}" is missing` : null
    }
    case 'allowedVmSizes': {
      if (r.type !== 'Microsoft.Compute/virtualMachines' && r.type !== 'Microsoft.Compute/virtualMachineScaleSets') return null
      const allowed = (p.parameters.listOfAllowedSKUs as string[] | undefined) ?? []
      return allowed.includes(String(r.properties.size)) ? null : `size ${r.properties.size} is not in the allowed list (${allowed.join(', ')})`
    }
    case 'denyStoragePublicAccess':
      return r.type === 'Microsoft.Storage/storageAccounts' && r.properties.publicNetworkAccess !== 'Disabled' ? 'public network access is not Disabled' : null
  }
}

export function assignmentsFor(state: SandboxState, target: string): PolicyAssignment[] {
  const chain = scopeChain(state, target).map(lower)
  return state.policyAssignments.filter((p) => chain.includes(lower(p.scope)) && !p.notScopes.some((n) => under(target, n)))
}

/** The enforced assignment that denies this resource, with the reason. */
export function denyingPolicy(state: SandboxState, r: Resource): { assignment: PolicyAssignment; reason: string } | null {
  for (const p of assignmentsFor(state, r.id)) {
    if (p.enforcementMode !== 'Default') continue
    const v = violation(p, r)
    if (v) return { assignment: p, reason: v }
  }
  return null
}

/** Compliance report: existing resources that break an assignment (enforced or not). Nothing is changed. */
export function complianceReport(state: SandboxState): Array<{ resource: Resource; assignment: PolicyAssignment; reason: string }> {
  const out: Array<{ resource: Resource; assignment: PolicyAssignment; reason: string }> = []
  for (const r of state.resources) for (const p of assignmentsFor(state, r.id)) {
    const v = violation(p, r)
    if (v) out.push({ resource: r, assignment: p, reason: v })
  }
  return out
}
