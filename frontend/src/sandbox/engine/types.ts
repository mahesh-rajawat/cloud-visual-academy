/**
 * Data model of the educational Azure sandbox. Nothing here talks to real Azure: every resource is a plain object in
 * the browser, so labs work on GitHub Pages without a subscription.
 */

export type ResourceType =
  | 'Microsoft.Network/virtualNetworks'
  | 'Microsoft.Network/networkSecurityGroups'
  | 'Microsoft.Network/routeTables'
  | 'Microsoft.Network/privateEndpoints'
  | 'Microsoft.Network/privateDnsZones'
  | 'Microsoft.Network/publicIPAddresses'
  | 'Microsoft.Storage/storageAccounts'
  | 'Microsoft.Compute/virtualMachines'
  | 'Microsoft.Compute/virtualMachineScaleSets'
  | 'Microsoft.KeyVault/vaults'
  | 'Microsoft.OperationalInsights/workspaces'
  | 'Microsoft.RecoveryServices/vaults'

export interface Resource {
  /** ARM-style ID: /subscriptions/<sub>/resourceGroups/<rg>/providers/<type>/<name> */
  id: string
  type: ResourceType
  name: string
  subscriptionId: string
  resourceGroup: string
  location: string
  tags: Record<string, string>
  properties: Record<string, unknown>
}

export interface ResourceGroup {
  id: string
  name: string
  subscriptionId: string
  location: string
  tags: Record<string, string>
}

export interface Subscription {
  id: string
  name: string
  managementGroupId: string | null
}

export interface ManagementGroup {
  id: string
  name: string
  parentId: string | null
}

export interface DirectoryUser {
  id: string
  name: string
  userPrincipalName: string
  department?: string
}

export interface DirectoryGroup {
  id: string
  name: string
  members: string[]
}

/** A managed identity or app the lab uses as a caller (for example a VM's system-assigned identity). */
export interface ServicePrincipal {
  id: string
  name: string
  kind: 'managedIdentity' | 'servicePrincipal'
}

export interface RoleAssignment {
  id: string
  principalId: string
  roleName: string
  scope: string
}

export type LockLevel = 'CanNotDelete' | 'ReadOnly'

export interface ManagementLock {
  id: string
  name: string
  level: LockLevel
  scope: string
}

export type PolicyRuleKind = 'allowedLocations' | 'requireTag' | 'allowedVmSizes' | 'denyStoragePublicAccess'

export interface PolicyAssignment {
  id: string
  name: string
  /** Built-in definition modelled by the sandbox. */
  definition: PolicyRuleKind
  scope: string
  parameters: Record<string, unknown>
  enforcementMode: 'Default' | 'DoNotEnforce'
  notScopes: string[]
}

export interface ActivityLogEntry {
  at: number
  caller: string
  operation: string
  target: string
  status: 'Succeeded' | 'Failed'
  detail?: string
  via: 'portal' | 'cli' | 'powershell' | 'lab'
}

export interface SandboxState {
  /** Bumped when the stored shape changes; older saved states are discarded. */
  version: 1
  tenantId: string
  managementGroups: ManagementGroup[]
  subscriptions: Subscription[]
  resourceGroups: ResourceGroup[]
  resources: Resource[]
  users: DirectoryUser[]
  groups: DirectoryGroup[]
  servicePrincipals: ServicePrincipal[]
  roleAssignments: RoleAssignment[]
  locks: ManagementLock[]
  policyAssignments: PolicyAssignment[]
  /** The identity the student is acting as. */
  actor: string
  activityLog: ActivityLogEntry[]
}

export type OperationKind = 'write' | 'delete' | 'action'

/** One request to the sandbox's Resource Manager. */
export interface Operation {
  kind: OperationKind
  /** ARM operation string checked against roles, for example Microsoft.Network/virtualNetworks/write. */
  armOperation: string
  /** Scope the request targets (resource ID, resource group ID or subscription ID). */
  target: string
  via: ActivityLogEntry['via']
}

export interface OperationError {
  code:
    | 'AuthorizationFailed'
    | 'ScopeLocked'
    | 'RequestDisallowedByPolicy'
    | 'ResourceNotFound'
    | 'ResourceGroupNotFound'
    | 'InvalidParameter'
    | 'Conflict'
    | 'InUseCannotBeDeleted'
    | 'NotSupportedInSandbox'
  message: string
  /** Plain-English explanation of the rule that produced the error. */
  explanation: string
  docs?: string
}

export type Result<T> = { ok: true; value: T; state: SandboxState } | { ok: false; error: OperationError; state: SandboxState }
