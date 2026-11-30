/**
 * Resource types the sandbox understands: their fields (used by portal forms and the terminal), defaults, the rules
 * checked on create or update, and what blocks a delete. Every rule names the Microsoft Learn page it comes from;
 * docs/sandbox-verification.md records how each was checked.
 */
import { contains, overlaps, parseCidr } from '../../simulations/subnet'
import type { Resource, ResourceType, SandboxState } from './types'

export type FieldKind = 'text' | 'number' | 'select' | 'bool' | 'cidrList' | 'ref' | 'list' | 'textList'

export interface Field {
  key: string
  label: string
  kind: FieldKind
  options?: string[]
  /** For ref fields: the type referenced, or 'subnet' for "<vnet>/<subnet>". */
  refType?: ResourceType | 'subnet'
  /** For list fields: the fields of each item. */
  itemFields?: Field[]
  default?: unknown
  help?: string
  /** Fixed once the resource exists. */
  createOnly?: boolean
}

export interface TypeDef {
  type: ResourceType
  label: string
  plural: string
  /** Portal section this type appears under. */
  service: string
  fields: Field[]
  /** Returns an error message, or null when the configuration is valid. */
  validate?: (state: SandboxState, next: Resource, prev: Resource | null) => string | null
  /** Returns why the resource can't be deleted yet, or null. */
  blocksDelete?: (state: SandboxState, r: Resource) => string | null
  docs: string
}

export const REGIONS = ['westeurope', 'northeurope', 'eastus', 'westus', 'uaenorth', 'southeastasia']
export const VM_SIZES = ['Standard_B2s', 'Standard_D2s_v5', 'Standard_D4s_v5', 'Standard_E4s_v5', 'Standard_F4s_v2']

const list = (v: unknown): Array<Record<string, unknown>> => (Array.isArray(v) ? (v as Array<Record<string, unknown>>) : [])
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === 'string' && v ? v.split(',').map((s) => s.trim()).filter(Boolean) : [])
export const prop = <T = unknown>(r: Resource, key: string): T => r.properties[key] as T

export function byType(state: SandboxState, type: ResourceType): Resource[] {
  return state.resources.filter((r) => r.type === type)
}

/** Finds a resource by name, preferring the given resource group. */
export function findByName(state: SandboxState, type: ResourceType, name: string, resourceGroup?: string): Resource | undefined {
  const all = byType(state, type).filter((r) => r.name.toLowerCase() === name.toLowerCase())
  return all.find((r) => !resourceGroup || r.resourceGroup.toLowerCase() === resourceGroup.toLowerCase()) ?? (resourceGroup ? undefined : all[0])
}

/** Resolves "vnet/subnet" to the VNet and subnet item. */
export function resolveSubnet(state: SandboxState, ref: unknown): { vnet: Resource; subnet: Record<string, unknown> } | null {
  if (typeof ref !== 'string' || !ref.includes('/')) return null
  const [vnetName, subnetName] = ref.split('/')
  const vnet = findByName(state, 'Microsoft.Network/virtualNetworks', vnetName!)
  const subnet = vnet && list(prop(vnet, 'subnets')).find((s) => String(s.name).toLowerCase() === subnetName!.toLowerCase())
  return vnet && subnet ? { vnet, subnet } : null
}

/** Everything that sits in a subnet (VM NICs, private endpoints, scale sets). */
export function subnetUsers(state: SandboxState, vnet: string, subnet: string): Resource[] {
  const ref = `${vnet}/${subnet}`.toLowerCase()
  return state.resources.filter((r) => String(r.properties.subnet ?? '').toLowerCase() === ref)
}

function validCidrs(cidrs: string[]): string | null {
  for (const c of cidrs) {
    try { parseCidr(c) } catch { return `"${c}" is not a valid IPv4 address range (CIDR), for example 10.0.0.0/16.` }
  }
  return null
}

const NSG_RULE_FIELDS: Field[] = [
  { key: 'name', label: 'Name', kind: 'text' },
  { key: 'priority', label: 'Priority (100–4096)', kind: 'number', default: 100 },
  { key: 'direction', label: 'Direction', kind: 'select', options: ['Inbound', 'Outbound'], default: 'Inbound' },
  { key: 'access', label: 'Action', kind: 'select', options: ['Allow', 'Deny'], default: 'Allow' },
  { key: 'protocol', label: 'Protocol', kind: 'select', options: ['TCP', 'UDP', 'ICMP', '*'], default: 'TCP' },
  { key: 'source', label: 'Source', kind: 'text', default: '*', help: 'CIDR, service tag (Internet, VirtualNetwork, AzureLoadBalancer) or *' },
  { key: 'sourcePorts', label: 'Source ports', kind: 'text', default: '*' },
  { key: 'destination', label: 'Destination', kind: 'text', default: '*' },
  { key: 'destinationPorts', label: 'Destination ports', kind: 'text', default: '443' },
]

export const TYPES: Record<ResourceType, TypeDef> = {
  'Microsoft.Network/virtualNetworks': {
    type: 'Microsoft.Network/virtualNetworks', label: 'Virtual network', plural: 'Virtual networks', service: 'Networking',
    docs: 'https://learn.microsoft.com/azure/virtual-network/virtual-networks-overview',
    fields: [
      { key: 'addressSpace', label: 'Address space', kind: 'cidrList', default: ['10.0.0.0/16'] },
      { key: 'subnets', label: 'Subnets', kind: 'list', itemFields: [
        { key: 'name', label: 'Name', kind: 'text' },
        { key: 'addressPrefix', label: 'Address range', kind: 'text' },
        { key: 'nsg', label: 'Network security group', kind: 'ref', refType: 'Microsoft.Network/networkSecurityGroups' },
        { key: 'routeTable', label: 'Route table', kind: 'ref', refType: 'Microsoft.Network/routeTables' },
        { key: 'serviceEndpoints', label: 'Service endpoints', kind: 'textList', help: 'For example Microsoft.Storage' },
      ] },
      { key: 'peerings', label: 'Peerings', kind: 'list', itemFields: [
        { key: 'name', label: 'Name', kind: 'text' },
        { key: 'remoteVnet', label: 'Remote virtual network', kind: 'ref', refType: 'Microsoft.Network/virtualNetworks' },
        { key: 'allowVnetAccess', label: 'Allow access to the remote network', kind: 'bool', default: true },
        { key: 'allowForwardedTraffic', label: 'Allow forwarded traffic', kind: 'bool', default: false },
      ] },
    ],
    validate(state, next, prev) {
      const space = strs(prop(next, 'addressSpace'))
      if (!space.length) return 'A virtual network needs at least one address space.'
      const bad = validCidrs(space)
      if (bad) return bad
      const subnets = list(prop(next, 'subnets'))
      const names = new Set<string>()
      for (const s of subnets) {
        const name = String(s.name ?? '')
        const prefix = String(s.addressPrefix ?? '')
        if (!name) return 'Every subnet needs a name.'
        if (names.has(name.toLowerCase())) return `Subnet name "${name}" is used twice.`
        names.add(name.toLowerCase())
        const err = validCidrs([prefix])
        if (err) return `Subnet ${name}: ${err}`
        if (!space.some((a) => contains(a, prefix))) return `Subnet ${name} (${prefix}) is outside the address space ${space.join(', ')}.`
        if (parseCidr(prefix).prefix > 29) return `Subnet ${name} is too small: Azure subnets must be /29 or larger, because Azure keeps 5 addresses in each subnet.`
        for (const o of subnets) if (o !== s && o.addressPrefix && overlaps(prefix, String(o.addressPrefix))) return `Subnets ${name} and ${o.name} overlap.`
        for (const ref of ['nsg', 'routeTable'] as const) {
          const v = s[ref]
          const t = ref === 'nsg' ? 'Microsoft.Network/networkSecurityGroups' : 'Microsoft.Network/routeTables'
          if (v) {
            const target = findByName(state, t, String(v))
            if (!target) return `Subnet ${name}: ${ref === 'nsg' ? 'network security group' : 'route table'} "${v}" doesn't exist.`
            if (target.location !== next.location) return `Subnet ${name}: "${v}" is in ${target.location}, but the VNet is in ${next.location}. They must be in the same region.`
          }
        }
      }
      if (prev) {
        for (const old of list(prop(prev, 'subnets'))) {
          const now = subnets.find((s) => String(s.name).toLowerCase() === String(old.name).toLowerCase())
          const users = subnetUsers(state, prev.name, String(old.name))
          if (users.length && (!now || now.addressPrefix !== old.addressPrefix))
            return `Subnet ${old.name} is in use by ${users.map((u) => u.name).join(', ')}. You can only remove a subnet or change its range when it's empty.`
        }
      }
      for (const p of list(prop(next, 'peerings'))) {
        const remote = findByName(state, 'Microsoft.Network/virtualNetworks', String(p.remoteVnet ?? ''))
        if (!remote) return `Peering ${p.name}: remote virtual network "${p.remoteVnet}" doesn't exist.`
        if (remote.name === next.name) return 'A virtual network can\'t peer with itself.'
        for (const a of space) for (const b of strs(prop(remote, 'addressSpace')))
          if (overlaps(a, b)) return `Peering ${p.name} fails: address spaces overlap (${a} and ${b}). Peering never works with overlapping ranges.`
      }
      return null
    },
    blocksDelete(state, r) {
      const used = list(prop(r, 'subnets')).flatMap((s) => subnetUsers(state, r.name, String(s.name)))
      return used.length ? `InUseSubnetCannotBeDeleted: ${used.map((u) => u.name).join(', ')} still use subnets of this virtual network.` : null
    },
  },

  'Microsoft.Network/networkSecurityGroups': {
    type: 'Microsoft.Network/networkSecurityGroups', label: 'Network security group', plural: 'Network security groups', service: 'Networking',
    docs: 'https://learn.microsoft.com/azure/virtual-network/network-security-group-how-it-works',
    fields: [{ key: 'rules', label: 'Security rules', kind: 'list', itemFields: NSG_RULE_FIELDS }],
    validate(_s, next) {
      const seen = new Map<string, string>()
      for (const r of list(prop(next, 'rules'))) {
        const p = Number(r.priority)
        if (!r.name) return 'Every rule needs a name.'
        if (!Number.isInteger(p) || p < 100 || p > 4096) return `Rule ${r.name}: priority must be a whole number from 100 to 4096.`
        const key = `${r.direction}:${p}`
        if (seen.has(key)) return `Rules ${seen.get(key)} and ${r.name} both use priority ${p} for ${r.direction} traffic. Each priority must be unique per direction.`
        seen.set(key, String(r.name))
      }
      return null
    },
    blocksDelete(state, r) {
      const users = [
        ...byType(state, 'Microsoft.Network/virtualNetworks').flatMap((v) => list(prop(v, 'subnets')).filter((s) => s.nsg === r.name).map((s) => `subnet ${v.name}/${s.name}`)),
        ...state.resources.filter((x) => x.properties.nicNsg === r.name).map((x) => `network card of ${x.name}`),
      ]
      return users.length ? `InUseNetworkSecurityGroupCannotBeDeleted: still associated with ${users.join(', ')}.` : null
    },
  },

  'Microsoft.Network/routeTables': {
    type: 'Microsoft.Network/routeTables', label: 'Route table', plural: 'Route tables', service: 'Networking',
    docs: 'https://learn.microsoft.com/azure/virtual-network/virtual-networks-udr-overview',
    fields: [
      { key: 'routes', label: 'Routes', kind: 'list', itemFields: [
        { key: 'name', label: 'Name', kind: 'text' },
        { key: 'addressPrefix', label: 'Destination', kind: 'text', default: '0.0.0.0/0' },
        { key: 'nextHopType', label: 'Next hop type', kind: 'select', options: ['VirtualAppliance', 'VirtualNetworkGateway', 'VnetLocal', 'Internet', 'None'], default: 'VirtualAppliance' },
        { key: 'nextHopIp', label: 'Next hop IP (virtual appliance only)', kind: 'text' },
      ] },
      { key: 'disableBgpRoutePropagation', label: 'Stop gateway route propagation', kind: 'bool', default: false },
    ],
    validate(_s, next) {
      for (const r of list(prop(next, 'routes'))) {
        const err = validCidrs([String(r.addressPrefix ?? '')])
        if (err) return `Route ${r.name}: ${err}`
        if (r.nextHopType === 'VirtualAppliance' && !r.nextHopIp) return `Route ${r.name}: a Virtual appliance next hop needs the appliance's private IP.`
        if (r.nextHopType !== 'VirtualAppliance' && r.nextHopIp) return `Route ${r.name}: only the Virtual appliance next hop takes an IP address.`
      }
      return null
    },
    blocksDelete(state, r) {
      const users = byType(state, 'Microsoft.Network/virtualNetworks').flatMap((v) => list(prop(v, 'subnets')).filter((s) => s.routeTable === r.name).map((s) => `${v.name}/${s.name}`))
      return users.length ? `The route table is still associated with subnet ${users.join(', ')}.` : null
    },
  },

  'Microsoft.Network/publicIPAddresses': {
    type: 'Microsoft.Network/publicIPAddresses', label: 'Public IP address', plural: 'Public IP addresses', service: 'Networking',
    docs: 'https://learn.microsoft.com/azure/virtual-network/ip-services/public-ip-addresses',
    fields: [
      { key: 'sku', label: 'SKU', kind: 'select', options: ['Standard'], default: 'Standard', help: 'Basic public IPs were retired on 30 September 2025.' },
      { key: 'zones', label: 'Availability zones', kind: 'select', options: ['zone-redundant', '1', '2', '3', 'none'], default: 'zone-redundant', createOnly: true },
      { key: 'ipAddress', label: 'IP address (assigned by Azure)', kind: 'text' },
    ],
    blocksDelete(state, r) {
      const vm = state.resources.find((x) => x.properties.publicIp === r.name)
      return vm ? `PublicIPAddressInUse: the address is attached to ${vm.name}. Detach it first.` : null
    },
  },

  'Microsoft.Storage/storageAccounts': {
    type: 'Microsoft.Storage/storageAccounts', label: 'Storage account', plural: 'Storage accounts', service: 'Storage',
    docs: 'https://learn.microsoft.com/azure/storage/common/storage-account-overview',
    fields: [
      { key: 'kind', label: 'Account type', kind: 'select', options: ['StorageV2', 'BlockBlobStorage', 'FileStorage'], default: 'StorageV2', createOnly: true },
      { key: 'sku', label: 'Redundancy', kind: 'select', options: ['Standard_LRS', 'Standard_ZRS', 'Standard_GRS', 'Standard_RAGRS', 'Standard_GZRS', 'Standard_RAGZRS', 'Premium_LRS', 'Premium_ZRS'], default: 'Standard_LRS' },
      { key: 'minimumTlsVersion', label: 'Minimum TLS version', kind: 'select', options: ['TLS1_0', 'TLS1_1', 'TLS1_2'], default: 'TLS1_2' },
      { key: 'allowBlobPublicAccess', label: 'Allow blob anonymous access', kind: 'bool', default: false },
      { key: 'allowSharedKeyAccess', label: 'Allow storage account key access', kind: 'bool', default: true },
      { key: 'publicNetworkAccess', label: 'Public network access', kind: 'select', options: ['Enabled', 'Disabled'], default: 'Enabled' },
      { key: 'defaultAction', label: 'Firewall default action (when public access is enabled)', kind: 'select', options: ['Allow', 'Deny'], default: 'Allow', help: 'Deny means "Enabled from selected virtual networks and IP addresses".' },
      { key: 'ipRules', label: 'Allowed public IP ranges', kind: 'textList' },
      { key: 'vnetRules', label: 'Allowed subnets (vnet/subnet)', kind: 'textList' },
      { key: 'blobSoftDeleteDays', label: 'Blob soft delete (days, 0 = off)', kind: 'number', default: 7 },
      { key: 'containerSoftDeleteDays', label: 'Container soft delete (days, 0 = off)', kind: 'number', default: 7 },
      { key: 'versioning', label: 'Blob versioning', kind: 'bool', default: false },
      { key: 'infrastructureEncryption', label: 'Infrastructure (double) encryption', kind: 'bool', default: false, createOnly: true },
      { key: 'diagnosticSettings', label: 'Diagnostic settings', kind: 'list', itemFields: [
        { key: 'name', label: 'Name', kind: 'text' },
        { key: 'workspace', label: 'Send to Log Analytics workspace', kind: 'ref', refType: 'Microsoft.OperationalInsights/workspaces' },
      ] },
    ],
    validate(state, next, prev) {
      if (!/^[a-z0-9]{3,24}$/.test(next.name)) return 'Storage account names must be 3 to 24 characters, lowercase letters and numbers only.'
      if (!prev && state.resources.some((r) => r.type === next.type && r.name === next.name)) return `The storage account name "${next.name}" is already taken. Names are unique across all of Azure.`
      const sku = String(prop(next, 'sku'))
      const premiumKind = prop(next, 'kind') !== 'StorageV2'
      if (premiumKind && !sku.startsWith('Premium_')) return `${prop(next, 'kind')} accounts are premium: use Premium_LRS or Premium_ZRS.`
      if (!premiumKind && sku.startsWith('Premium_')) return 'Standard general-purpose v2 accounts use Standard_* redundancy options.'
      if (prev && String(prop(prev, 'sku')).split('_')[0] !== sku.split('_')[0]) return 'Performance (Standard or Premium) is fixed when the account is created. Create a new account and copy the data.'
      for (const rule of strs(prop(next, 'ipRules'))) {
        const err = validCidrs([rule.includes('/') ? rule : `${rule}/32`])
        if (err) return err
        if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(rule)) return `IP rule ${rule}: storage firewall IP rules accept public addresses only, never private (RFC 1918) ranges.`
      }
      for (const ref of strs(prop(next, 'vnetRules'))) {
        const s = resolveSubnet(state, ref)
        if (!s) return `Subnet "${ref}" doesn't exist. Use the form vnet/subnet.`
        if (!strs(s.subnet.serviceEndpoints).includes('Microsoft.Storage'))
          return `Subnet ${ref} has no Microsoft.Storage service endpoint. Turn it on for the subnet before adding a virtual network rule.`
      }
      for (const key of ['blobSoftDeleteDays', 'containerSoftDeleteDays']) {
        const d = Number(prop(next, key))
        if (d !== 0 && (d < 1 || d > 365)) return 'Soft delete keeps items for 1 to 365 days (0 turns it off).'
      }
      for (const d of list(prop(next, 'diagnosticSettings'))) if (!findByName(state, 'Microsoft.OperationalInsights/workspaces', String(d.workspace ?? ''))) return `Diagnostic setting ${d.name}: workspace "${d.workspace}" doesn't exist.`
      return null
    },
  },

  'Microsoft.Network/privateEndpoints': {
    type: 'Microsoft.Network/privateEndpoints', label: 'Private endpoint', plural: 'Private endpoints', service: 'Networking',
    docs: 'https://learn.microsoft.com/azure/private-link/private-endpoint-overview',
    fields: [
      { key: 'subnet', label: 'Subnet (vnet/subnet)', kind: 'ref', refType: 'subnet', createOnly: true },
      { key: 'target', label: 'Target resource', kind: 'ref', refType: 'Microsoft.Storage/storageAccounts', createOnly: true },
      { key: 'groupId', label: 'Target sub-resource', kind: 'select', options: ['blob', 'file', 'queue', 'table', 'dfs', 'web'], default: 'blob', createOnly: true },
      { key: 'dnsZone', label: 'Private DNS integration (zone)', kind: 'ref', refType: 'Microsoft.Network/privateDnsZones', help: 'A DNS zone group adds the A record for you.' },
      { key: 'privateIp', label: 'Private IP (assigned by Azure)', kind: 'text' },
    ],
    validate(state, next) {
      const s = resolveSubnet(state, prop(next, 'subnet'))
      if (!s) return 'Choose an existing subnet (vnet/subnet).'
      if (s.vnet.location !== next.location) return `A private endpoint must be in the same region as its virtual network (${s.vnet.location}).`
      if (!findByName(state, 'Microsoft.Storage/storageAccounts', String(prop(next, 'target') ?? ''))) return `Target storage account "${prop(next, 'target')}" doesn't exist.`
      const zone = prop<string>(next, 'dnsZone')
      if (zone && !findByName(state, 'Microsoft.Network/privateDnsZones', zone)) return `Private DNS zone "${zone}" doesn't exist.`
      return null
    },
  },

  'Microsoft.Network/privateDnsZones': {
    type: 'Microsoft.Network/privateDnsZones', label: 'Private DNS zone', plural: 'Private DNS zones', service: 'Networking',
    docs: 'https://learn.microsoft.com/azure/dns/private-dns-privatednszone',
    fields: [
      { key: 'records', label: 'A records', kind: 'list', itemFields: [
        { key: 'name', label: 'Name (for example the storage account name)', kind: 'text' },
        { key: 'ip', label: 'IP address', kind: 'text' },
      ] },
      { key: 'vnetLinks', label: 'Virtual network links', kind: 'list', itemFields: [
        { key: 'name', label: 'Name', kind: 'text' },
        { key: 'vnet', label: 'Virtual network', kind: 'ref', refType: 'Microsoft.Network/virtualNetworks' },
        { key: 'registrationEnabled', label: 'Autoregistration', kind: 'bool', default: false },
      ] },
    ],
    validate(state, next) {
      if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(next.name)) return 'A DNS zone name looks like privatelink.blob.core.windows.net.'
      for (const l of list(prop(next, 'vnetLinks'))) {
        const vnet = String(l.vnet ?? '')
        if (!findByName(state, 'Microsoft.Network/virtualNetworks', vnet)) return `Link ${l.name}: virtual network "${vnet}" doesn't exist.`
        if (l.registrationEnabled) {
          const other = byType(state, 'Microsoft.Network/privateDnsZones').find((z) => z.name !== next.name && list(prop(z, 'vnetLinks')).some((x) => x.vnet === vnet && x.registrationEnabled))
          if (other) return `Virtual network ${vnet} already autoregisters in ${other.name}. A virtual network can autoregister in only one private zone.`
        }
      }
      return null
    },
  },

  'Microsoft.Compute/virtualMachines': {
    type: 'Microsoft.Compute/virtualMachines', label: 'Virtual machine', plural: 'Virtual machines', service: 'Compute',
    docs: 'https://learn.microsoft.com/azure/virtual-machines/overview',
    fields: [
      { key: 'size', label: 'Size', kind: 'select', options: VM_SIZES, default: 'Standard_B2s' },
      { key: 'zone', label: 'Availability zone', kind: 'select', options: ['none', '1', '2', '3'], default: 'none', createOnly: true },
      { key: 'subnet', label: 'Subnet (vnet/subnet)', kind: 'ref', refType: 'subnet', createOnly: true },
      { key: 'privateIp', label: 'Private IP (assigned by Azure)', kind: 'text' },
      { key: 'publicIp', label: 'Public IP address', kind: 'ref', refType: 'Microsoft.Network/publicIPAddresses' },
      { key: 'nicNsg', label: 'Network card (NIC) NSG', kind: 'ref', refType: 'Microsoft.Network/networkSecurityGroups' },
      { key: 'asgs', label: 'Application security groups', kind: 'textList' },
      { key: 'identity', label: 'System-assigned managed identity', kind: 'bool', default: false },
      { key: 'ipForwarding', label: 'IP forwarding on the NIC', kind: 'bool', default: false },
      { key: 'powerState', label: 'Power state', kind: 'select', options: ['running', 'deallocated'], default: 'running' },
      { key: 'backupVault', label: 'Backed up by (vault)', kind: 'text', help: 'Set by enabling backup in a Recovery Services vault.' },
    ],
    validate(state, next, prev) {
      const s = resolveSubnet(state, prop(next, 'subnet'))
      if (!s) return 'Choose an existing subnet (vnet/subnet).'
      if (s.vnet.location !== next.location) return `The VM is in ${next.location} but ${s.vnet.name} is in ${s.vnet.location}. A VM's network card must be in the same region as its virtual network.`
      const pip = prop<string>(next, 'publicIp')
      if (pip) {
        const ip = findByName(state, 'Microsoft.Network/publicIPAddresses', pip)
        if (!ip) return `Public IP "${pip}" doesn't exist.`
        const owner = state.resources.find((r) => r.id !== next.id && r.properties.publicIp === pip)
        if (owner) return `Public IP ${pip} is already attached to ${owner.name}.`
        const z = String(prop(next, 'zone'))
        const ipz = String(prop(ip, 'zones'))
        if (z !== 'none' && ipz !== 'zone-redundant' && ipz !== 'none' && ipz !== z) return `Public IP ${pip} is in zone ${ipz}, but the VM is in zone ${z}.`
      }
      const nsg = prop<string>(next, 'nicNsg')
      if (nsg && !findByName(state, 'Microsoft.Network/networkSecurityGroups', nsg)) return `Network security group "${nsg}" doesn't exist.`
      if (prev && prop(prev, 'size') !== prop(next, 'size') && prop(prev, 'powerState') === 'running' && prop(next, 'size') === 'Standard_E4s_v5')
        return 'Standard_E4s_v5 isn\'t available on the hardware this VM runs on now. Deallocate the VM first, then resize it.'
      return null
    },
  },

  'Microsoft.Compute/virtualMachineScaleSets': {
    type: 'Microsoft.Compute/virtualMachineScaleSets', label: 'Virtual machine scale set', plural: 'Virtual machine scale sets', service: 'Compute',
    docs: 'https://learn.microsoft.com/azure/azure-monitor/autoscale/autoscale-understanding-settings',
    fields: [
      { key: 'orchestration', label: 'Orchestration mode', kind: 'select', options: ['Flexible', 'Uniform'], default: 'Flexible', createOnly: true },
      { key: 'size', label: 'Size', kind: 'select', options: VM_SIZES, default: 'Standard_B2s' },
      { key: 'zones', label: 'Zones', kind: 'textList', default: [], createOnly: true },
      { key: 'subnet', label: 'Subnet (vnet/subnet)', kind: 'ref', refType: 'subnet', createOnly: true },
      { key: 'capacity', label: 'Instance count now', kind: 'number', default: 2 },
      { key: 'autoscaleEnabled', label: 'Custom autoscale', kind: 'bool', default: false },
      { key: 'minimum', label: 'Minimum instances', kind: 'number', default: 1 },
      { key: 'maximum', label: 'Maximum instances', kind: 'number', default: 3 },
      { key: 'rules', label: 'Scale rules', kind: 'list', itemFields: [
        { key: 'metric', label: 'Metric', kind: 'select', options: ['Percentage CPU'], default: 'Percentage CPU' },
        { key: 'operator', label: 'Operator', kind: 'select', options: ['GreaterThan', 'LessThan'], default: 'GreaterThan' },
        { key: 'threshold', label: 'Threshold (%)', kind: 'number', default: 70 },
        { key: 'durationMinutes', label: 'Look-back window (minutes)', kind: 'number', default: 10 },
        { key: 'direction', label: 'Action', kind: 'select', options: ['Increase', 'Decrease'], default: 'Increase' },
        { key: 'count', label: 'Instance change', kind: 'number', default: 1 },
        { key: 'cooldownMinutes', label: 'Cool down (minutes)', kind: 'number', default: 5 },
      ] },
    ],
    validate(state, next) {
      if (!resolveSubnet(state, prop(next, 'subnet'))) return 'Choose an existing subnet (vnet/subnet).'
      const min = Number(prop(next, 'minimum')), max = Number(prop(next, 'maximum')), cap = Number(prop(next, 'capacity'))
      if (!(min >= 0 && max >= min)) return 'The maximum must be at least the minimum.'
      if (max > 1000) return 'A scale set can have up to 1,000 instances.'
      if (prop(next, 'autoscaleEnabled') && (cap < min || cap > max)) return `The instance count (${cap}) must be between the minimum (${min}) and maximum (${max}).`
      for (const r of list(prop(next, 'rules'))) {
        const t = Number(r.threshold)
        if (!(t >= 0 && t <= 100)) return 'CPU thresholds are percentages from 0 to 100.'
        if (!(Number(r.count) >= 1)) return 'Each rule must change the count by at least 1.'
        if (!(Number(r.durationMinutes) >= 5)) return 'The look-back window must be at least 5 minutes.'
      }
      return null
    },
  },

  'Microsoft.KeyVault/vaults': {
    type: 'Microsoft.KeyVault/vaults', label: 'Key vault', plural: 'Key vaults', service: 'Security',
    docs: 'https://learn.microsoft.com/azure/key-vault/general/logging',
    fields: [
      { key: 'purgeProtection', label: 'Purge protection', kind: 'bool', default: false },
      { key: 'diagnosticSettings', label: 'Diagnostic settings', kind: 'list', itemFields: [
        { key: 'name', label: 'Name', kind: 'text' },
        { key: 'category', label: 'Log categories', kind: 'select', options: ['AuditEvent', 'allLogs'], default: 'AuditEvent' },
        { key: 'workspace', label: 'Send to Log Analytics workspace', kind: 'ref', refType: 'Microsoft.OperationalInsights/workspaces' },
      ] },
    ],
    validate(state, next) {
      const ds = list(prop(next, 'diagnosticSettings'))
      if (ds.length > 5) return 'A resource can have up to 5 diagnostic settings.'
      for (const d of ds) if (!findByName(state, 'Microsoft.OperationalInsights/workspaces', String(d.workspace ?? ''))) return `Diagnostic setting ${d.name}: workspace "${d.workspace}" doesn't exist.`
      return null
    },
  },

  'Microsoft.OperationalInsights/workspaces': {
    type: 'Microsoft.OperationalInsights/workspaces', label: 'Log Analytics workspace', plural: 'Log Analytics workspaces', service: 'Monitoring',
    docs: 'https://learn.microsoft.com/azure/azure-monitor/logs/log-analytics-workspace-overview',
    fields: [{ key: 'retentionDays', label: 'Interactive retention (days)', kind: 'number', default: 30 }],
    validate(_s, next) {
      const d = Number(prop(next, 'retentionDays'))
      return d >= 30 && d <= 730 ? null : 'Interactive (analytics) retention is 30 to 730 days.'
    },
  },

  'Microsoft.RecoveryServices/vaults': {
    type: 'Microsoft.RecoveryServices/vaults', label: 'Recovery Services vault', plural: 'Recovery Services vaults', service: 'Backup',
    docs: 'https://learn.microsoft.com/azure/backup/backup-azure-recovery-services-vault-overview',
    fields: [
      { key: 'storageRedundancy', label: 'Backup storage redundancy', kind: 'select', options: ['GeoRedundant', 'LocallyRedundant', 'ZoneRedundant'], default: 'GeoRedundant' },
      { key: 'crossRegionRestore', label: 'Cross Region Restore', kind: 'bool', default: false },
      { key: 'policies', label: 'Backup policies', kind: 'list', default: [{ name: 'DefaultPolicy', tier: 'Standard', frequencyHours: 24, dailyRetentionDays: 30 }], itemFields: [
        { key: 'name', label: 'Name', kind: 'text' },
        { key: 'tier', label: 'Policy type', kind: 'select', options: ['Standard', 'Enhanced'], default: 'Enhanced' },
        { key: 'frequencyHours', label: 'Backup every (hours)', kind: 'number', default: 24 },
        { key: 'dailyRetentionDays', label: 'Keep daily points (days)', kind: 'number', default: 30 },
      ] },
      { key: 'protectedItems', label: 'Protected VMs', kind: 'list', itemFields: [
        { key: 'vm', label: 'Virtual machine', kind: 'ref', refType: 'Microsoft.Compute/virtualMachines' },
        { key: 'policy', label: 'Policy', kind: 'text' },
      ] },
    ],
    validate(state, next, prev) {
      if (prop(next, 'crossRegionRestore') && prop(next, 'storageRedundancy') !== 'GeoRedundant') return 'Cross Region Restore needs GeoRedundant backup storage.'
      const policies = list(prop(next, 'policies'))
      for (const p of policies) {
        const h = Number(p.frequencyHours)
        if (p.tier === 'Standard' && h !== 24) return `Policy ${p.name}: a Standard policy backs up once a day (24 hours). Use Enhanced for backups every 4, 6, 8 or 12 hours.`
        if (p.tier === 'Enhanced' && ![4, 6, 8, 12, 24].includes(h)) return `Policy ${p.name}: Enhanced policies back up every 4, 6, 8, 12 or 24 hours.`
        const d = Number(p.dailyRetentionDays)
        if (!(d >= 7 && d <= 9999)) return `Policy ${p.name}: daily recovery points are kept 7 to 9999 days.`
      }
      const items = list(prop(next, 'protectedItems'))
      for (const it of items) {
        const vm = findByName(state, 'Microsoft.Compute/virtualMachines', String(it.vm ?? ''))
        if (!vm) return `Virtual machine "${it.vm}" doesn't exist.`
        if (vm.location !== next.location) return `${vm.name} is in ${vm.location}, but the vault is in ${next.location}. A Recovery Services vault protects VMs in its own region.`
        if (!policies.some((p) => p.name === it.policy)) return `Backup policy "${it.policy}" doesn't exist in this vault.`
        const other = byType(state, 'Microsoft.RecoveryServices/vaults').find((v) => v.id !== next.id && list(prop(v, 'protectedItems')).some((x) => x.vm === it.vm))
        if (other) return `${vm.name} is already protected by vault ${other.name}. A VM can be backed up by only one vault.`
      }
      if (prev && list(prop(prev, 'protectedItems')).length && prop(prev, 'storageRedundancy') !== prop(next, 'storageRedundancy'))
        return 'Backup storage redundancy can\'t be changed after items are protected. Stop protection first, or create a new vault.'
      return null
    },
    blocksDelete(_s, r) {
      return list(prop(r, 'protectedItems')).length ? 'The vault still has protected items. Stop backup and delete the backup data before deleting the vault.' : null
    },
  },
}

/** Default property values for a new resource of this type. */
export function defaults(type: ResourceType): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const f of TYPES[type].fields) out[f.key] = f.default !== undefined ? structuredClone(f.default) : f.kind === 'list' || f.kind === 'textList' || f.kind === 'cidrList' ? [] : ''
  return out
}

export { list as listProp, strs as stringList }
