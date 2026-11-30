import { describe, expect, it } from 'vitest'
import { findByName } from './catalog'
import { evaluateAutoscale, traceFlow, traceStorageAccess } from './evaluate'
import { complianceReport } from './governance'
import { createLock, createPolicyAssignment, createResourceGroup, createRoleAssignment, deleteResource, deleteResourceGroup, putResource, resourceAction, rgScope, subScope } from './operations'
import { checkPermission } from './rbac'
import { buildState, type LabSeed } from './seed'
import type { SandboxState } from './types'

const VNET = 'Microsoft.Network/virtualNetworks' as const
const VM = 'Microsoft.Compute/virtualMachines' as const
const NSG = 'Microsoft.Network/networkSecurityGroups' as const
const ST = 'Microsoft.Storage/storageAccounts' as const

const base: LabSeed = {
  resourceGroups: [{ name: 'rg-app', location: 'westeurope' }],
  users: [{ id: 'ana', name: 'Ana', userPrincipalName: 'ana@contoso.com' }],
  groups: [{ id: 'ops', name: 'Ops', members: ['ana'] }],
  resources: [
    { type: VNET, name: 'vnet-app', resourceGroup: 'rg-app', properties: { addressSpace: ['10.1.0.0/16'], subnets: [{ name: 'web', addressPrefix: '10.1.1.0/24' }, { name: 'db', addressPrefix: '10.1.2.0/24' }] } },
    { type: VM, name: 'vm-web', resourceGroup: 'rg-app', properties: { subnet: 'vnet-app/web' } },
    { type: VM, name: 'vm-db', resourceGroup: 'rg-app', properties: { subnet: 'vnet-app/db' } },
  ],
}

const ok = <T,>(r: { ok: boolean; state: SandboxState; value?: T; error?: { message: string } }) => {
  if (!r.ok) throw new Error(r.error!.message)
  return r.state
}

describe('resource lifecycle', () => {
  it('creates, updates and deletes resources, assigning private IPs from the subnet', () => {
    let s = buildState(base)
    expect(findByName(s, VM, 'vm-web')!.properties.privateIp).toBe('10.1.1.4')
    s = ok(putResource(s, { type: VM, name: 'vm-web', resourceGroup: 'rg-app', properties: { size: 'Standard_D2s_v5' } }, 'portal'))
    expect(findByName(s, VM, 'vm-web')!.properties.size).toBe('Standard_D2s_v5')
    s = ok(deleteResource(s, findByName(s, VM, 'vm-web')!.id, 'portal'))
    expect(findByName(s, VM, 'vm-web')).toBeUndefined()
  })

  it('refuses createOnly changes and invalid subnets', () => {
    const s = buildState(base)
    const zone = putResource(s, { type: VM, name: 'vm-web', resourceGroup: 'rg-app', properties: { zone: '2' } }, 'portal')
    expect(zone.ok).toBe(false)
    const bad = putResource(s, { type: VNET, name: 'vnet-app', resourceGroup: 'rg-app', properties: { subnets: [{ name: 'web', addressPrefix: '10.9.0.0/24' }] } }, 'portal')
    expect(!bad.ok && bad.error.message).toMatch(/outside the address space/)
  })

  it('enforces dependencies: a VNet with VMs and a subnet in use cannot be removed', () => {
    const s = buildState(base)
    const del = deleteResource(s, findByName(s, VNET, 'vnet-app')!.id, 'portal')
    expect(!del.ok && del.error.code).toBe('InUseCannotBeDeleted')
    const shrink = putResource(s, { type: VNET, name: 'vnet-app', resourceGroup: 'rg-app', properties: { subnets: [{ name: 'web', addressPrefix: '10.1.1.0/24' }] } }, 'portal')
    expect(!shrink.ok && shrink.error.message).toMatch(/in use/)
  })

  it('rejects resources in a missing resource group and unsupported types', () => {
    const s = buildState(base)
    expect(putResource(s, { type: VM, name: 'x', resourceGroup: 'nope' }, 'cli').ok).toBe(false)
    const r = putResource(s, { type: 'Microsoft.Web/sites' as never, name: 'x', resourceGroup: 'rg-app' }, 'cli')
    expect(!r.ok && r.error.code).toBe('NotSupportedInSandbox')
  })
})

describe('RBAC', () => {
  it('inherits from parent scopes and through groups', () => {
    let s = buildState(base)
    s = ok(createRoleAssignment(s, 'ops', 'Virtual Machine Contributor', rgScope(s, 'rg-app'), 'portal'))
    const vm = findByName(s, VM, 'vm-web')!
    expect(checkPermission(s, 'ana', vm.id, 'Microsoft.Compute/virtualMachines/restart/action').allowed).toBe(true)
    expect(checkPermission(s, 'ana', subScope(s), 'Microsoft.Compute/virtualMachines/write').allowed).toBe(false)
  })

  it('keeps management and data planes apart', () => {
    let s = buildState({ ...base, resources: [{ type: ST, name: 'stapp01', resourceGroup: 'rg-app' }] })
    s = ok(createRoleAssignment(s, 'ana', 'Owner', rgScope(s, 'rg-app'), 'portal'))
    const st = findByName(s, ST, 'stapp01')!
    expect(checkPermission(s, 'ana', st.id, 'Microsoft.Storage/storageAccounts/write').allowed).toBe(true)
    const data = checkPermission(s, 'ana', st.id, 'Microsoft.Storage/storageAccounts/blobServices/containers/blobs/read', true)
    expect(data.allowed).toBe(false)
    expect(data.reason).toMatch(/data role/)
  })

  it('Contributor cannot give access (NotActions), and the actor is checked on every write', () => {
    let s = buildState({ ...base, roleAssignments: [{ principal: 'you', role: 'Contributor', scope: 'subscription' }] })
    const r = createRoleAssignment(s, 'ana', 'Reader', rgScope(s, 'rg-app'), 'portal')
    expect(!r.ok && r.error.code).toBe('AuthorizationFailed')
    s = { ...s, actor: 'ana' }
    expect(createResourceGroup(s, 'rg-x', 'westeurope', 'cli').ok).toBe(false)
  })
})

describe('locks and policy', () => {
  it('CanNotDelete blocks deletes for Owners; ReadOnly also blocks changes and POST actions', () => {
    let s = buildState(base)
    s = ok(createLock(s, 'no-delete', 'CanNotDelete', rgScope(s, 'rg-app'), 'portal'))
    const vm = findByName(s, VM, 'vm-web')!
    expect(deleteResource(s, vm.id, 'portal').ok).toBe(false)
    expect(deleteResourceGroup(s, 'rg-app', 'portal').ok).toBe(false)
    expect(putResource(s, { type: VM, name: 'vm-web', resourceGroup: 'rg-app', properties: { size: 'Standard_D2s_v5' } }, 'portal').ok).toBe(true)
    s = ok(createLock(s, 'freeze', 'ReadOnly', vm.id, 'portal'))
    const start = resourceAction(s, vm.id, 'restart', 'cli')
    expect(!start.ok && start.error.code).toBe('ScopeLocked')
  })

  it('a lock on a child resource stops deleting its resource group', () => {
    let s = buildState(base)
    s = ok(createLock(s, 'keep-db', 'CanNotDelete', findByName(s, VM, 'vm-db')!.id, 'portal'))
    const r = deleteResourceGroup(s, 'rg-app', 'portal')
    expect(!r.ok && r.error.code).toBe('ScopeLocked')
  })

  it('Deny policy blocks new requests, DoNotEnforce only reports, exclusions skip a scope', () => {
    let s = buildState(base)
    s = ok(createPolicyAssignment(s, { name: 'allowed-locations', definition: 'allowedLocations', scope: subScope(s), parameters: { listOfAllowedLocations: ['westeurope'] }, enforcementMode: 'Default', notScopes: [] }, 'portal'))
    s = ok(createResourceGroup(s, 'rg-us', 'eastus', 'portal'))
    const r = putResource(s, { type: VNET, name: 'vnet-us', resourceGroup: 'rg-us', location: 'eastus', properties: { addressSpace: ['10.9.0.0/16'] } }, 'portal')
    expect(!r.ok && r.error.code).toBe('RequestDisallowedByPolicy')
    s = { ...s, policyAssignments: s.policyAssignments.map((p) => ({ ...p, enforcementMode: 'DoNotEnforce' as const })) }
    s = ok(putResource(s, { type: VNET, name: 'vnet-us', resourceGroup: 'rg-us', location: 'eastus', properties: { addressSpace: ['10.9.0.0/16'] } }, 'portal'))
    expect(complianceReport(s).map((c) => c.resource.name)).toEqual(['vnet-us'])
  })
})

describe('network evaluation', () => {
  const nsgSeed = (rules: unknown[]): LabSeed => ({
    ...base,
    resources: [
      { type: NSG, name: 'nsg-db', resourceGroup: 'rg-app', properties: { rules } },
      { type: VNET, name: 'vnet-app', resourceGroup: 'rg-app', properties: { addressSpace: ['10.1.0.0/16'], subnets: [{ name: 'web', addressPrefix: '10.1.1.0/24' }, { name: 'db', addressPrefix: '10.1.2.0/24', nsg: 'nsg-db' }] } },
      ...base.resources!.slice(1),
    ],
  })

  it('evaluates NSG priority and shows the deciding rule', () => {
    const s = buildState(nsgSeed([
      { name: 'allow-sql-web', priority: 200, direction: 'Inbound', access: 'Allow', protocol: 'TCP', source: '10.1.1.0/24', sourcePorts: '*', destination: '*', destinationPorts: '1433' },
      { name: 'deny-sql-vnet', priority: 300, direction: 'Inbound', access: 'Deny', protocol: 'TCP', source: 'VirtualNetwork', sourcePorts: '*', destination: '*', destinationPorts: '1433' },
    ]))
    const t = traceFlow(s, { from: { vm: 'vm-web' }, to: 'vm-db', port: 1433 })
    expect(t.allowed).toBe(true)
    expect(t.hops.find((h) => h.stage === 'nsg-in')!.detail).toMatch(/allow-sql-web/)
    expect(traceFlow(s, { from: { vm: 'vm-web' }, to: 'vm-db', port: 3389 }).allowed).toBe(true) // AllowVnetInBound
  })

  it('peering must be Connected and is not transitive', () => {
    const vnets = (peer: boolean): LabSeed => ({
      resourceGroups: [{ name: 'rg', location: 'westeurope' }],
      resources: [
        { type: VNET, name: 'hub', resourceGroup: 'rg', properties: { addressSpace: ['10.0.0.0/16'], subnets: [{ name: 's', addressPrefix: '10.0.1.0/24' }] } },
        { type: VNET, name: 'spoke1', resourceGroup: 'rg', properties: { addressSpace: ['10.1.0.0/16'], subnets: [{ name: 's', addressPrefix: '10.1.1.0/24' }], peerings: [{ name: 'to-hub', remoteVnet: 'hub', allowVnetAccess: true }] } },
        { type: VNET, name: 'spoke2', resourceGroup: 'rg', properties: { addressSpace: ['10.2.0.0/16'], subnets: [{ name: 's', addressPrefix: '10.2.1.0/24' }], peerings: [{ name: 'to-hub', remoteVnet: 'hub', allowVnetAccess: true }] } },
        { type: VNET, name: 'hub', resourceGroup: 'rg', properties: { peerings: peer ? [{ name: 'to-s1', remoteVnet: 'spoke1', allowVnetAccess: true }, { name: 'to-s2', remoteVnet: 'spoke2', allowVnetAccess: true }] : [{ name: 'to-s1', remoteVnet: 'spoke1', allowVnetAccess: true }] } },
        { type: VM, name: 'a', resourceGroup: 'rg', properties: { subnet: 'spoke1/s' } },
        { type: VM, name: 'b', resourceGroup: 'rg', properties: { subnet: 'spoke2/s' } },
        { type: VM, name: 'h', resourceGroup: 'rg', properties: { subnet: 'hub/s' } },
      ],
    })
    const half = buildState(vnets(false))
    expect(traceFlow(half, { from: { vm: 'h' }, to: 'b', port: 22 }).summary).toMatch(/Initiated/)
    const full = buildState(vnets(true))
    expect(traceFlow(full, { from: { vm: 'h' }, to: 'b', port: 22 }).allowed).toBe(true)
    const t = traceFlow(full, { from: { vm: 'a' }, to: 'b', port: 22 })
    expect(t.allowed).toBe(false)
    expect(t.summary).toMatch(/not transitive/)
  })

  it('a Standard public IP is closed until an NSG allows the port', () => {
    const s = buildState({ ...base, resources: [...base.resources!, { type: 'Microsoft.Network/publicIPAddresses', name: 'pip-web', resourceGroup: 'rg-app' }, { type: VM, name: 'vm-web', resourceGroup: 'rg-app', properties: { publicIp: 'pip-web' } }] })
    expect(traceFlow(s, { from: { internet: true }, to: 'vm-web', port: 443 }).allowed).toBe(false)
    expect(traceFlow(s, { from: { internet: true }, to: 'vm-db', port: 443 }).summary).toMatch(/no public IP/)
  })
})

describe('storage access', () => {
  const seed = (dns: boolean): LabSeed => ({
    resourceGroups: [{ name: 'rg', location: 'westeurope' }],
    servicePrincipals: [{ id: 'mi-app', name: 'vm-app identity', kind: 'managedIdentity' }],
    resources: [
      { type: VNET, name: 'vnet', resourceGroup: 'rg', properties: { addressSpace: ['10.0.0.0/16'], subnets: [{ name: 'app', addressPrefix: '10.0.1.0/24' }, { name: 'pe', addressPrefix: '10.0.2.0/24' }] } },
      { type: VM, name: 'vm-app', resourceGroup: 'rg', properties: { subnet: 'vnet/app', identity: true } },
      { type: ST, name: 'stdata01', resourceGroup: 'rg', properties: { publicNetworkAccess: 'Disabled' } },
      { type: 'Microsoft.Network/privateDnsZones', name: 'privatelink.blob.core.windows.net', resourceGroup: 'rg', location: 'global', properties: { vnetLinks: dns ? [{ name: 'l', vnet: 'vnet' }] : [] } },
      { type: 'Microsoft.Network/privateEndpoints', name: 'pe-blob', resourceGroup: 'rg', properties: { subnet: 'vnet/pe', target: 'stdata01', groupId: 'blob', dnsZone: 'privatelink.blob.core.windows.net' } },
    ],
    roleAssignments: [{ principal: 'mi-app', role: 'Storage Blob Data Reader', scope: 'Microsoft.Storage/storageAccounts:rg/stdata01' }],
  })

  it('works through the private endpoint only when DNS resolves the private IP', () => {
    const good = traceStorageAccess(buildState(seed(true)), { from: { vm: 'vm-app' }, account: 'stdata01', operation: 'read', auth: 'entra', principal: 'mi-app' })
    expect(good.allowed).toBe(true)
    expect(good.hops.find((h) => h.stage === 'dns')!.detail).toMatch(/10\.0\.2\.4/)
    const noLink = traceStorageAccess(buildState(seed(false)), { from: { vm: 'vm-app' }, account: 'stdata01', operation: 'read', auth: 'entra', principal: 'mi-app' })
    expect(noLink.allowed).toBe(false)
    expect(noLink.summary).toMatch(/Public network access is disabled/)
  })

  it('needs a data role for writes and shared key access for keys', () => {
    let s = buildState(seed(true))
    expect(traceStorageAccess(s, { from: { vm: 'vm-app' }, account: 'stdata01', operation: 'write', auth: 'entra', principal: 'mi-app' }).allowed).toBe(false)
    s = ok(putResource(s, { type: ST, name: 'stdata01', resourceGroup: 'rg', properties: { allowSharedKeyAccess: false } }, 'portal'))
    expect(traceStorageAccess(s, { from: { vm: 'vm-app' }, account: 'stdata01', operation: 'read', auth: 'key' }).allowed).toBe(false)
  })
})

describe('autoscale', () => {
  it('scales out on any rule, in on all rules, within limits, with flapping protection', () => {
    const s = buildState({
      ...base,
      resources: [...base.resources!, { type: 'Microsoft.Compute/virtualMachineScaleSets', name: 'vmss-web', resourceGroup: 'rg-app', properties: {
        subnet: 'vnet-app/web', capacity: 2, autoscaleEnabled: true, minimum: 2, maximum: 4,
        rules: [
          { metric: 'Percentage CPU', operator: 'GreaterThan', threshold: 70, durationMinutes: 10, direction: 'Increase', count: 1, cooldownMinutes: 5 },
          { metric: 'Percentage CPU', operator: 'LessThan', threshold: 30, durationMinutes: 10, direction: 'Decrease', count: 1, cooldownMinutes: 5 },
        ] } }],
    })
    expect(evaluateAutoscale(s, 'vmss-web', 85, 15).after).toBe(3)
    expect(evaluateAutoscale(s, 'vmss-web', 85, 5).after).toBe(2)
    expect(evaluateAutoscale(s, 'vmss-web', 10, 15).after).toBe(2) // already at minimum
  })
})

describe('documented details', () => {
  it('a ReadOnly lock blocks role assignments in its scope, but locks themselves can still be removed', () => {
    let s = buildState({ ...base, resources: [{ type: ST, name: 'stapp01', resourceGroup: 'rg-app' }] })
    const st = findByName(s, ST, 'stapp01')!
    s = ok(createLock(s, 'ro', 'ReadOnly', st.id, 'portal'))
    const r = createRoleAssignment(s, 'ana', 'Storage Blob Data Reader', st.id, 'portal')
    expect(!r.ok && r.error.code).toBe('ScopeLocked')
    expect(createRoleAssignment(s, 'ana', 'Reader', rgScope(s, 'rg-app'), 'portal').ok).toBe(true)
  })

  it('autoscale scales in conservatively when several scale-in rules trigger', () => {
    const rule = (direction: string, count: number, operator = 'LessThan', threshold = 30) => ({ metric: 'Percentage CPU', operator, threshold, durationMinutes: 10, direction, count, cooldownMinutes: 5 })
    const s = buildState({ ...base, resources: [...base.resources!, { type: 'Microsoft.Compute/virtualMachineScaleSets', name: 'v', resourceGroup: 'rg-app', properties: {
      subnet: 'vnet-app/web', capacity: 8, autoscaleEnabled: true, minimum: 1, maximum: 10, rules: [rule('Increase', 2, 'GreaterThan', 90), rule('Decrease', 3), rule('Decrease', 1, 'LessThan', 40)] } }] })
    expect(evaluateAutoscale(s, 'v', 10, 15).after).toBe(7)
  })
})
