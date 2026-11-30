/**
 * Simulated Azure CLI and Azure PowerShell. Commands are parsed (never executed by a shell) and turned into the same
 * sandbox Resource Manager calls the portal uses, so both always show the same state. No real Azure call is made, no
 * credentials are asked for, and unknown commands say plainly that they aren't simulated.
 */
import { byType, findByName, listProp, prop } from '../engine/catalog'
import { traceFlow } from '../engine/evaluate'
import { POLICY_DEFINITIONS } from '../engine/governance'
import {
  createLock, createPolicyAssignment, createResourceGroup, createRoleAssignment, deleteLock, deleteResource, deleteResourceGroup,
  deleteRoleAssignment, putResource, resourceAction, rgScope, subScope, type ResourceInput, type VmAction,
} from '../engine/operations'
import { principalName, resolvePrincipal } from '../engine/rbac'
import type { PolicyAssignment, ResourceType, Result, SandboxState } from '../engine/types'

export interface TermResult { output: string; error: boolean; state: SandboxState }
type Flags = Record<string, string | true>
type Shell = 'az' | 'pwsh'

export function tokenize(line: string): string[] {
  const out: string[] = []
  let cur = '', quote: string | null = null, has = false
  for (const ch of line.trim()) {
    if (quote) { if (ch === quote) quote = null; else cur += ch; continue }
    if (ch === '"' || ch === "'") { quote = ch; has = true; continue }
    if (/\s/.test(ch)) { if (cur || has) out.push(cur); cur = ''; has = false; continue }
    cur += ch
  }
  if (cur || has) out.push(cur)
  return out
}

/** Splits positional words from --flags (az) or -Parameters (PowerShell). */
function parse(tokens: string[], shell: Shell): { words: string[]; flags: Flags } {
  const words: string[] = [], flags: Flags = {}
  const isFlag = (t: string) => (shell === 'az' ? /^--?[a-z]/i.test(t) : /^-[a-z]/i.test(t))
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!
    if (isFlag(t)) {
      const key = t.replace(/^-+/, '').toLowerCase()
      const next = tokens[i + 1]
      if (next !== undefined && !isFlag(next)) { flags[key] = next; i++ } else flags[key] = true
    } else if (shell === 'az' && Object.keys(flags).length) {
      // az flags take several values ("--scale out 1", "--address-prefixes 10.0.0.0/16 10.1.0.0/16").
      const last = Object.keys(flags).at(-1)!
      flags[last] = flags[last] === true ? t : `${flags[last]} ${t}`
    } else words.push(t)
  }
  return { words, flags }
}

const AZ_ALIASES: Record<string, string> = { n: 'name', g: 'resource-group', l: 'location', o: 'output', z: 'zone-name', a: 'ipv4-address' }
const get = (f: Flags, ...keys: string[]): string | undefined => {
  for (const k of keys) { const v = f[k] ?? f[Object.keys(AZ_ALIASES).find((a) => AZ_ALIASES[a] === k) ?? '']; if (typeof v === 'string') return v }
  return undefined
}
const bool = (v: string | true | undefined) => v === true || /^(true|\$true|yes|enabled)$/i.test(String(v))
const csv = (v: string | undefined) => (v ? v.split(/[ ,]+/).filter(Boolean) : [])

class Usage extends Error {}
const need = (f: Flags, ...keys: string[]): string => {
  const v = get(f, ...keys)
  if (!v) throw new Usage(`the following arguments are required: --${keys[0]}`)
  return v
}

function show(value: unknown, flags: Flags): string {
  const fmt = get(flags, 'output')
  if (fmt === 'table' && Array.isArray(value)) {
    const rows = value as Array<Record<string, unknown>>
    if (!rows.length) return ''
    const cols = Object.keys(rows[0]!).filter((k) => typeof rows[0]![k] !== 'object')
    return [cols.join('    '), cols.map((c) => '-'.repeat(c.length)).join('    '), ...rows.map((r) => cols.map((c) => String(r[c] ?? '')).join('    '))].join('\n')
  }
  if (fmt === 'tsv') return (Array.isArray(value) ? value : [value]).map((r) => Object.values(r as object).filter((x) => typeof x !== 'object').join('\t')).join('\n')
  return JSON.stringify(value, null, 2)
}

function done<T>(r: Result<T>, render: (v: T, s: SandboxState) => string, shell: Shell): TermResult {
  if (!r.ok) {
    const e = r.error
    const text = shell === 'az' ? `(${e.code}) ${e.message}\nCode: ${e.code}\nMessage: ${e.message}` : `${e.code}: ${e.message}`
    return { output: `${text}\n\nWhy: ${e.explanation}${e.docs ? `\nDocs: ${e.docs}` : ''}`, error: true, state: r.state }
  }
  return { output: render(r.value, r.state), error: false, state: r.state }
}

const view = (state: SandboxState, type: ResourceType, name: string) => {
  const r = findByName(state, type, name)
  return r ? { id: r.id, name: r.name, location: r.location, resourceGroup: r.resourceGroup, type: r.type, tags: r.tags, ...r.properties, provisioningState: 'Succeeded' } : null
}

function upsert(state: SandboxState, type: ResourceType, name: string, rg: string, props: Record<string, unknown>, location?: string, tags?: Record<string, string>) {
  return putResource(state, { type, name, resourceGroup: rg, location, tags, properties: props } as ResourceInput, 'cli')
}

function mutateList(state: SandboxState, type: ResourceType, name: string, rg: string, key: string, item: Record<string, unknown>, match = 'name') {
  const r = findByName(state, type, name, rg)
  if (!r) return null
  const items = listProp(prop(r, key)).filter((x) => String(x[match]).toLowerCase() !== String(item[match]).toLowerCase())
  return putResource(state, { type, name: r.name, resourceGroup: r.resourceGroup, properties: { [key]: [...items, item] } }, 'cli')
}

const notFound = (state: SandboxState, what: string, shell: Shell): TermResult => ({ output: shell === 'az' ? `(ResourceNotFound) The ${what} was not found.` : `ResourceNotFound: The ${what} was not found.`, error: true, state })

function tags(v: string | undefined): Record<string, string> | undefined {
  if (!v) return undefined
  return Object.fromEntries(v.split(/\s+/).map((kv) => kv.split('=') as [string, string]))
}

function scopeFrom(state: SandboxState, f: Flags): string {
  const scope = get(f, 'scope')
  if (scope) return scope
  const rg = get(f, 'resource-group')
  return rg ? rgScope(state, rg) : subScope(state)
}

/** The az commands the sandbox simulates. */
export const AZ_COMMANDS = [
  'account show', 'group create|list|show|delete', 'network vnet create|list|show|delete', 'network vnet subnet create|update', 'network vnet peering create|list',
  'network nsg create|show|delete', 'network nsg rule create|list|delete', 'network route-table create', 'network route-table route create', 'network public-ip create',
  'network private-dns zone create', 'network private-dns link vnet create', 'network private-dns record-set a add-record', 'network private-endpoint create',
  'network private-endpoint dns-zone-group create', 'network watcher test-connectivity', 'storage account create|update|show|list|delete', 'storage account keys list',
  'storage account network-rule add', 'storage account blob-service-properties update', 'network nic update', 'backup policy create', 'vm create|list|show|start|deallocate|restart|resize|delete', 'vmss create', 'monitor autoscale create', 'monitor autoscale rule create',
  'monitor log-analytics workspace create', 'monitor diagnostic-settings create', 'keyvault create', 'backup vault create', 'backup protection enable-for-vm',
  'role assignment create|list|delete', 'lock create|list|delete', 'policy assignment create|list',
]

function az(state: SandboxState, words: string[], f: Flags): TermResult {
  const cmd = words.join(' ')
  const rg = () => need(f, 'resource-group')
  const sh: Shell = 'az'
  switch (cmd) {
    case 'account show':
      return { output: show({ id: state.subscriptions[0]!.id, name: state.subscriptions[0]!.name, tenantId: state.tenantId, user: { name: principalName(state, state.actor), type: 'user' }, environmentName: 'Sandbox (simulated, not real Azure)' }, f), error: false, state }
    case 'group create':
      return done(createResourceGroup(state, need(f, 'name'), need(f, 'location'), 'cli', tags(get(f, 'tags'))), (g) => show({ ...g, properties: { provisioningState: 'Succeeded' } }, f), sh)
    case 'group list':
      return { output: show(state.resourceGroups.map((g) => ({ name: g.name, location: g.location, id: g.id })), f), error: false, state }
    case 'group show': {
      const g = state.resourceGroups.find((x) => x.name.toLowerCase() === need(f, 'name').toLowerCase())
      return g ? { output: show(g, f), error: false, state } : notFound(state, `resource group '${get(f, 'name')}'`, sh)
    }
    case 'group delete':
      return done(deleteResourceGroup(state, need(f, 'name'), 'cli'), () => '', sh)
    case 'network vnet create': {
      const sub = get(f, 'subnet-name')
      return done(upsert(state, 'Microsoft.Network/virtualNetworks', need(f, 'name'), rg(), {
        addressSpace: csv(get(f, 'address-prefixes', 'address-prefix') ?? '10.0.0.0/16'),
        subnets: sub ? [{ name: sub, addressPrefix: need(f, 'subnet-prefixes', 'subnet-prefix') }] : [],
      }, get(f, 'location')), (r, s) => show({ newVNet: view(s, r.type, r.name) }, f), sh)
    }
    case 'network vnet list':
      return { output: show(byType(state, 'Microsoft.Network/virtualNetworks').filter((v) => !get(f, 'resource-group') || v.resourceGroup === get(f, 'resource-group')).map((v) => ({ name: v.name, location: v.location, resourceGroup: v.resourceGroup, addressPrefixes: prop(v, 'addressSpace') })), f), error: false, state }
    case 'network vnet show': {
      const v = view(state, 'Microsoft.Network/virtualNetworks', need(f, 'name'))
      return v ? { output: show(v, f), error: false, state } : notFound(state, `virtual network '${get(f, 'name')}'`, sh)
    }
    case 'network vnet delete': {
      const v = findByName(state, 'Microsoft.Network/virtualNetworks', need(f, 'name'), rg())
      return v ? done(deleteResource(state, v.id, 'cli'), () => '', sh) : notFound(state, `virtual network '${get(f, 'name')}'`, sh)
    }
    case 'network vnet subnet create':
    case 'network vnet subnet update': {
      const vnet = findByName(state, 'Microsoft.Network/virtualNetworks', need(f, 'vnet-name'), rg())
      if (!vnet) return notFound(state, `virtual network '${get(f, 'vnet-name')}'`, sh)
      const name = need(f, 'name')
      const old = listProp(prop(vnet, 'subnets')).find((s) => String(s.name).toLowerCase() === name.toLowerCase())
      if (cmd.endsWith('update') && !old) return notFound(state, `subnet '${name}'`, sh)
      const item: Record<string, unknown> = { ...(old ?? {}), name }
      if (get(f, 'address-prefixes', 'address-prefix')) item.addressPrefix = get(f, 'address-prefixes', 'address-prefix')
      if (!item.addressPrefix) throw new Usage('the following arguments are required: --address-prefixes')
      const nsg = get(f, 'network-security-group', 'nsg'); if (nsg !== undefined) item.nsg = nsg === '""' ? '' : nsg
      const rt = get(f, 'route-table'); if (rt !== undefined) item.routeTable = rt
      const se = get(f, 'service-endpoints'); if (se !== undefined) item.serviceEndpoints = csv(se)
      return done(mutateList(state, vnet.type, vnet.name, vnet.resourceGroup, 'subnets', item)!, () => show(item, f), sh)
    }
    case 'network vnet peering create': {
      const vnet = findByName(state, 'Microsoft.Network/virtualNetworks', need(f, 'vnet-name'), rg())
      if (!vnet) return notFound(state, `virtual network '${get(f, 'vnet-name')}'`, sh)
      const remote = need(f, 'remote-vnet').split('/').pop()!
      const item = { name: need(f, 'name'), remoteVnet: remote, allowVnetAccess: f['allow-vnet-access'] === undefined ? true : bool(f['allow-vnet-access']), allowForwardedTraffic: bool(f['allow-forwarded-traffic']) }
      return done(mutateList(state, vnet.type, vnet.name, vnet.resourceGroup, 'peerings', item)!, (_v, s) => {
        const back = listProp(prop(findByName(s, 'Microsoft.Network/virtualNetworks', remote)!, 'peerings')).some((p) => p.remoteVnet === vnet.name)
        return show({ ...item, peeringState: back ? 'Connected' : 'Initiated' }, f)
      }, sh)
    }
    case 'network vnet peering list': {
      const vnet = findByName(state, 'Microsoft.Network/virtualNetworks', need(f, 'vnet-name'), rg())
      if (!vnet) return notFound(state, `virtual network '${get(f, 'vnet-name')}'`, sh)
      return { output: show(listProp(prop(vnet, 'peerings')).map((p) => {
        const remote = findByName(state, 'Microsoft.Network/virtualNetworks', String(p.remoteVnet))
        return { name: p.name, remoteVnet: p.remoteVnet, peeringState: remote && listProp(prop(remote, 'peerings')).some((x) => x.remoteVnet === vnet.name) ? 'Connected' : 'Initiated', allowForwardedTraffic: !!p.allowForwardedTraffic }
      }), f), error: false, state }
    }
    case 'network nsg create':
      return done(upsert(state, 'Microsoft.Network/networkSecurityGroups', need(f, 'name'), rg(), {}, get(f, 'location')), (r, s) => show({ NewNSG: view(s, r.type, r.name) }, f), sh)
    case 'network nsg show': {
      const v = view(state, 'Microsoft.Network/networkSecurityGroups', need(f, 'name'))
      return v ? { output: show(v, f), error: false, state } : notFound(state, `network security group '${get(f, 'name')}'`, sh)
    }
    case 'network nsg delete': {
      const n = findByName(state, 'Microsoft.Network/networkSecurityGroups', need(f, 'name'), rg())
      return n ? done(deleteResource(state, n.id, 'cli'), () => '', sh) : notFound(state, `network security group '${get(f, 'name')}'`, sh)
    }
    case 'network nsg rule create': {
      const proto = (get(f, 'protocol') ?? '*').toUpperCase()
      const item = {
        name: need(f, 'name'), priority: Number(need(f, 'priority')), direction: cap(get(f, 'direction') ?? 'Inbound'), access: cap(get(f, 'access') ?? 'Allow'),
        protocol: proto === 'TCP' || proto === 'UDP' || proto === 'ICMP' ? proto : '*', source: get(f, 'source-address-prefixes', 'source-address-prefix') ?? '*',
        sourcePorts: get(f, 'source-port-ranges', 'source-port-range') ?? '*', destination: get(f, 'destination-address-prefixes', 'destination-address-prefix') ?? '*',
        destinationPorts: get(f, 'destination-port-ranges', 'destination-port-range') ?? '80',
      }
      const r = mutateList(state, 'Microsoft.Network/networkSecurityGroups', need(f, 'nsg-name'), rg(), 'rules', item)
      return r ? done(r, () => show(item, f), sh) : notFound(state, `network security group '${get(f, 'nsg-name')}'`, sh)
    }
    case 'network nsg rule list': {
      const n = findByName(state, 'Microsoft.Network/networkSecurityGroups', need(f, 'nsg-name'), rg())
      return n ? { output: show(listProp(prop(n, 'rules')), f), error: false, state } : notFound(state, `network security group '${get(f, 'nsg-name')}'`, sh)
    }
    case 'network nsg rule delete': {
      const n = findByName(state, 'Microsoft.Network/networkSecurityGroups', need(f, 'nsg-name'), rg())
      if (!n) return notFound(state, `network security group '${get(f, 'nsg-name')}'`, sh)
      const rules = listProp(prop(n, 'rules')).filter((x) => String(x.name).toLowerCase() !== need(f, 'name').toLowerCase())
      return done(putResource(state, { type: n.type, name: n.name, resourceGroup: n.resourceGroup, properties: { rules } }, 'cli'), () => '', sh)
    }
    case 'network route-table create':
      return done(upsert(state, 'Microsoft.Network/routeTables', need(f, 'name'), rg(), { disableBgpRoutePropagation: bool(f['disable-bgp-route-propagation']) }, get(f, 'location')), (r, s) => show(view(s, r.type, r.name), f), sh)
    case 'network route-table route create': {
      const item = { name: need(f, 'name'), addressPrefix: need(f, 'address-prefix'), nextHopType: need(f, 'next-hop-type'), nextHopIp: get(f, 'next-hop-ip-address') ?? '' }
      const r = mutateList(state, 'Microsoft.Network/routeTables', need(f, 'route-table-name'), rg(), 'routes', item)
      return r ? done(r, () => show(item, f), sh) : notFound(state, `route table '${get(f, 'route-table-name')}'`, sh)
    }
    case 'network public-ip create': {
      if (get(f, 'sku') && get(f, 'sku')!.toLowerCase() === 'basic') return { output: '(InvalidParameter) Basic SKU public IP addresses were retired on 30 September 2025. Use --sku Standard.', error: true, state }
      return done(upsert(state, 'Microsoft.Network/publicIPAddresses', need(f, 'name'), rg(), { sku: 'Standard', zones: get(f, 'zone') ?? 'zone-redundant' }, get(f, 'location')), (r, s) => show({ publicIp: view(s, r.type, r.name) }, f), sh)
    }
    case 'network private-dns zone create':
      return done(upsert(state, 'Microsoft.Network/privateDnsZones', need(f, 'name'), rg(), {}, 'global'), (r, s) => show(view(s, r.type, r.name), f), sh)
    case 'network private-dns link vnet create': {
      const item = { name: need(f, 'name'), vnet: need(f, 'virtual-network').split('/').pop(), registrationEnabled: bool(f['registration-enabled']) }
      const r = mutateList(state, 'Microsoft.Network/privateDnsZones', need(f, 'zone-name'), rg(), 'vnetLinks', item)
      return r ? done(r, () => show(item, f), sh) : notFound(state, `private DNS zone '${get(f, 'zone-name')}'`, sh)
    }
    case 'network private-dns record-set a add-record': {
      const item = { name: need(f, 'record-set-name'), ip: need(f, 'ipv4-address') }
      const r = mutateList(state, 'Microsoft.Network/privateDnsZones', need(f, 'zone-name'), rg(), 'records', item)
      return r ? done(r, () => show({ aRecords: [{ ipv4Address: item.ip }], name: item.name }, f), sh) : notFound(state, `private DNS zone '${get(f, 'zone-name')}'`, sh)
    }
    case 'network private-endpoint create': {
      const target = need(f, 'private-connection-resource-id').split('/').pop()!
      return done(upsert(state, 'Microsoft.Network/privateEndpoints', need(f, 'name'), rg(), { subnet: `${need(f, 'vnet-name')}/${need(f, 'subnet')}`, target, groupId: need(f, 'group-id') }, get(f, 'location')), (r, s) => show(view(s, r.type, r.name), f), sh)
    }
    case 'network private-endpoint dns-zone-group create': {
      const pe = findByName(state, 'Microsoft.Network/privateEndpoints', need(f, 'endpoint-name'), rg())
      if (!pe) return notFound(state, `private endpoint '${get(f, 'endpoint-name')}'`, sh)
      return done(putResource(state, { type: pe.type, name: pe.name, resourceGroup: pe.resourceGroup, properties: { dnsZone: need(f, 'private-dns-zone').split('/').pop() } }, 'cli'), (r, s) => show(view(s, r.type, r.name), f), sh)
    }
    case 'network watcher test-connectivity': {
      const t = traceFlow(state, { from: { vm: need(f, 'source-resource').split('/').pop()! }, to: need(f, 'dest-resource').split('/').pop()!, port: Number(need(f, 'dest-port')) })
      return { output: show({ connectionStatus: t.allowed ? 'Reachable' : 'Unreachable', hops: t.hops.map((h) => ({ step: h.title, result: h.ok ? 'OK' : 'Blocked', detail: h.detail })) }, f), error: false, state }
    }
    case 'storage account create':
    case 'storage account update': {
      const props: Record<string, unknown> = {}
      const map: Array<[string, string, (v: string | true) => unknown]> = [
        ['sku', 'sku', String], ['kind', 'kind', String], ['min-tls-version', 'minimumTlsVersion', String], ['allow-blob-public-access', 'allowBlobPublicAccess', bool],
        ['allow-shared-key-access', 'allowSharedKeyAccess', bool], ['public-network-access', 'publicNetworkAccess', String], ['default-action', 'defaultAction', String],
        ['require-infrastructure-encryption', 'infrastructureEncryption', bool],
      ]
      for (const [flag, key, conv] of map) if (f[flag] !== undefined) props[key] = conv(f[flag]!)
      if (cmd.endsWith('update') && !findByName(state, 'Microsoft.Storage/storageAccounts', need(f, 'name'))) return notFound(state, `storage account '${get(f, 'name')}'`, sh)
      return done(upsert(state, 'Microsoft.Storage/storageAccounts', need(f, 'name'), rg(), props, get(f, 'location')), (r, s) => show(view(s, r.type, r.name), f), sh)
    }
    case 'storage account show': {
      const v = view(state, 'Microsoft.Storage/storageAccounts', need(f, 'name'))
      return v ? { output: show(v, f), error: false, state } : notFound(state, `storage account '${get(f, 'name')}'`, sh)
    }
    case 'storage account list':
      return { output: show(byType(state, 'Microsoft.Storage/storageAccounts').map((s) => ({ name: s.name, resourceGroup: s.resourceGroup, location: s.location, sku: prop(s, 'sku'), publicNetworkAccess: prop(s, 'publicNetworkAccess') })), f), error: false, state }
    case 'storage account delete': {
      const st = findByName(state, 'Microsoft.Storage/storageAccounts', need(f, 'name'), get(f, 'resource-group'))
      return st ? done(deleteResource(state, st.id, 'cli'), () => '', sh) : notFound(state, `storage account '${get(f, 'name')}'`, sh)
    }
    case 'storage account keys list': {
      const st = findByName(state, 'Microsoft.Storage/storageAccounts', need(f, 'account-name', 'name'))
      return st ? done(resourceAction(state, st.id, 'listKeys', 'cli'), (v) => show(v, f), sh) : notFound(state, `storage account '${get(f, 'account-name', 'name')}'`, sh)
    }
    case 'storage account network-rule add': {
      const st = findByName(state, 'Microsoft.Storage/storageAccounts', need(f, 'account-name'), rg())
      if (!st) return notFound(state, `storage account '${get(f, 'account-name')}'`, sh)
      const ip = get(f, 'ip-address')
      const props = ip ? { ipRules: [...(prop<string[]>(st, 'ipRules') ?? []), ip] } : { vnetRules: [...(prop<string[]>(st, 'vnetRules') ?? []), `${need(f, 'vnet-name')}/${need(f, 'subnet')}`] }
      return done(putResource(state, { type: st.type, name: st.name, resourceGroup: st.resourceGroup, properties: props }, 'cli'), (r, s) => show(view(s, r.type, r.name), f), sh)
    }
    case 'storage account blob-service-properties update': {
      const st = findByName(state, 'Microsoft.Storage/storageAccounts', need(f, 'account-name'), get(f, 'resource-group'))
      if (!st) return notFound(state, `storage account '${get(f, 'account-name')}'`, sh)
      const props: Record<string, unknown> = {}
      if (f['enable-delete-retention'] !== undefined) props.blobSoftDeleteDays = bool(f['enable-delete-retention']) ? Number(get(f, 'delete-retention-days') ?? 7) : 0
      if (f['enable-container-delete-retention'] !== undefined) props.containerSoftDeleteDays = bool(f['enable-container-delete-retention']) ? Number(get(f, 'container-delete-retention-days') ?? 7) : 0
      if (f['enable-versioning'] !== undefined) props.versioning = bool(f['enable-versioning'])
      return done(putResource(state, { type: st.type, name: st.name, resourceGroup: st.resourceGroup, properties: props }, 'cli'), (r) => show({ deleteRetentionPolicy: { enabled: Number(prop(r, 'blobSoftDeleteDays')) > 0, days: prop(r, 'blobSoftDeleteDays') }, containerDeleteRetentionPolicy: { enabled: Number(prop(r, 'containerSoftDeleteDays')) > 0, days: prop(r, 'containerSoftDeleteDays') }, isVersioningEnabled: prop(r, 'versioning') }, f), sh)
    }
    case 'network nic update': {
      // az vm create names the network card <vm>VMNic; the sandbox keeps NIC settings on the VM.
      const vm = findByName(state, 'Microsoft.Compute/virtualMachines', need(f, 'name').replace(/VMNic$/i, ''), rg())
      if (!vm) return notFound(state, `network interface '${get(f, 'name')}'`, sh)
      const props: Record<string, unknown> = {}
      if (f['ip-forwarding'] !== undefined) props.ipForwarding = bool(f['ip-forwarding'])
      if (get(f, 'network-security-group') !== undefined) props.nicNsg = get(f, 'network-security-group')
      return done(putResource(state, { type: vm.type, name: vm.name, resourceGroup: vm.resourceGroup, properties: props }, 'cli'), (r) => show({ name: `${r.name}VMNic`, enableIPForwarding: !!prop(r, 'ipForwarding'), networkSecurityGroup: prop(r, 'nicNsg') || null }, f), sh)
    }
    case 'backup policy create': {
      const vault = findByName(state, 'Microsoft.RecoveryServices/vaults', need(f, 'vault-name'), rg())
      if (!vault) return notFound(state, `vault '${get(f, 'vault-name')}'`, sh)
      let p: { properties?: { policyType?: string; schedulePolicy?: { scheduleRunFrequency?: string; hourlySchedule?: { interval?: number } }; retentionPolicy?: { dailySchedule?: { retentionDuration?: { count?: number } } } } }
      try { p = JSON.parse(need(f, 'policy')) } catch { return { output: 'ERROR: --policy must be the policy JSON (properties.policyType, schedulePolicy, retentionPolicy).', error: true, state } }
      const enhanced = p.properties?.policyType === 'V2'
      const hourly = p.properties?.schedulePolicy?.scheduleRunFrequency === 'Hourly'
      const item = { name: need(f, 'name'), tier: enhanced ? 'Enhanced' : 'Standard', frequencyHours: hourly ? Number(p.properties?.schedulePolicy?.hourlySchedule?.interval ?? 4) : 24, dailyRetentionDays: Number(p.properties?.retentionPolicy?.dailySchedule?.retentionDuration?.count ?? 30) }
      if (hourly && !enhanced) return { output: '(BMSUserErrorInvalidPolicyInput) Hourly schedules need an Enhanced policy (policyType V2).', error: true, state }
      return done(mutateList(state, vault.type, vault.name, vault.resourceGroup, 'policies', item)!, () => show({ name: item.name, properties: p.properties }, f), sh)
    }
    case 'vm create': {
      if (!get(f, 'image')) throw new Usage('the following arguments are required: --image')
      const pip = get(f, 'public-ip-address')
      const props: Record<string, unknown> = { size: get(f, 'size') ?? 'Standard_B2s', zone: get(f, 'zone') ?? 'none', subnet: `${need(f, 'vnet-name')}/${need(f, 'subnet')}`, identity: f['assign-identity'] !== undefined }
      if (get(f, 'nsg') && get(f, 'nsg') !== '""') props.nicNsg = get(f, 'nsg')
      let s = state
      if (pip && pip !== '""') {
        if (!findByName(s, 'Microsoft.Network/publicIPAddresses', pip)) {
          const p = upsert(s, 'Microsoft.Network/publicIPAddresses', pip, rg(), { sku: 'Standard', zones: props.zone === 'none' ? 'none' : String(props.zone) }, get(f, 'location'))
          if (!p.ok) return done(p, () => '', sh)
          s = p.state
        }
        props.publicIp = pip
      }
      return done(upsert(s, 'Microsoft.Compute/virtualMachines', need(f, 'name'), rg(), props, get(f, 'location')), (r, st) => show({ id: r.id, location: r.location, powerState: 'VM running', privateIpAddress: prop(r, 'privateIp'), publicIpAddress: pip ? prop(findByName(st, 'Microsoft.Network/publicIPAddresses', pip)!, 'ipAddress') : '', resourceGroup: r.resourceGroup, zones: props.zone === 'none' ? '' : props.zone }, f), sh)
    }
    case 'vm list':
      return { output: show(byType(state, 'Microsoft.Compute/virtualMachines').filter((v) => !get(f, 'resource-group') || v.resourceGroup === get(f, 'resource-group')).map((v) => ({ name: v.name, resourceGroup: v.resourceGroup, location: v.location, size: prop(v, 'size'), zone: prop(v, 'zone'), powerState: prop(v, 'powerState') })), f), error: false, state }
    case 'vm show': {
      const v = view(state, 'Microsoft.Compute/virtualMachines', need(f, 'name'))
      return v ? { output: show(v, f), error: false, state } : notFound(state, `virtual machine '${get(f, 'name')}'`, sh)
    }
    case 'vm start': case 'vm deallocate': case 'vm restart': {
      const v = findByName(state, 'Microsoft.Compute/virtualMachines', need(f, 'name'), rg())
      return v ? done(resourceAction(state, v.id, words[1] as VmAction, 'cli'), () => '', sh) : notFound(state, `virtual machine '${get(f, 'name')}'`, sh)
    }
    case 'vm resize': {
      const v = findByName(state, 'Microsoft.Compute/virtualMachines', need(f, 'name'), rg())
      return v ? done(putResource(state, { type: v.type, name: v.name, resourceGroup: v.resourceGroup, properties: { size: need(f, 'size') } }, 'cli'), (r, s) => show(view(s, r.type, r.name), f), sh) : notFound(state, `virtual machine '${get(f, 'name')}'`, sh)
    }
    case 'vm delete': {
      const v = findByName(state, 'Microsoft.Compute/virtualMachines', need(f, 'name'), rg())
      return v ? done(deleteResource(state, v.id, 'cli'), () => '', sh) : notFound(state, `virtual machine '${get(f, 'name')}'`, sh)
    }
    case 'vmss create':
      return done(upsert(state, 'Microsoft.Compute/virtualMachineScaleSets', need(f, 'name'), rg(), { orchestration: get(f, 'orchestration-mode') ?? 'Flexible', size: get(f, 'vm-sku') ?? 'Standard_B2s', subnet: `${need(f, 'vnet-name')}/${need(f, 'subnet')}`, capacity: Number(get(f, 'instance-count') ?? 2), zones: csv(get(f, 'zones')) }, get(f, 'location')), (r, s) => show(view(s, r.type, r.name), f), sh)
    case 'monitor autoscale create': {
      const target = findByName(state, 'Microsoft.Compute/virtualMachineScaleSets', need(f, 'resource').split('/').pop()!, rg())
      if (!target) return notFound(state, `scale set '${get(f, 'resource')}'`, sh)
      return done(putResource(state, { type: target.type, name: target.name, resourceGroup: target.resourceGroup, properties: { autoscaleEnabled: true, minimum: Number(need(f, 'min-count')), maximum: Number(need(f, 'max-count')), capacity: Number(get(f, 'count') ?? prop(target, 'capacity')) } }, 'cli'), (r) => show({ name: get(f, 'name') ?? `${r.name}-autoscale`, enabled: true, targetResourceUri: r.id, profiles: [{ capacity: { minimum: prop(r, 'minimum'), maximum: prop(r, 'maximum'), default: prop(r, 'capacity') } }] }, f), sh)
    }
    case 'monitor autoscale rule create': {
      const target = byType(state, 'Microsoft.Compute/virtualMachineScaleSets').find((v) => v.resourceGroup === rg() && (get(f, 'autoscale-name') === `${v.name}-autoscale` || get(f, 'autoscale-name') === v.name)) ?? byType(state, 'Microsoft.Compute/virtualMachineScaleSets').find((v) => v.resourceGroup === rg())
      if (!target) return notFound(state, 'autoscale setting', sh)
      const m = /^"?Percentage CPU\s*([<>])\s*(\d+)\s*avg\s*(\d+)m"?$/i.exec(need(f, 'condition'))
      if (!m) return { output: 'ERROR: The sandbox supports conditions like "Percentage CPU > 70 avg 10m".', error: true, state }
      const scale = need(f, 'scale').split(/\s+/)
      const item = { metric: 'Percentage CPU', operator: m[1] === '>' ? 'GreaterThan' : 'LessThan', threshold: Number(m[2]), durationMinutes: Number(m[3]), direction: scale[0] === 'out' ? 'Increase' : 'Decrease', count: Number(scale[1] ?? 1), cooldownMinutes: Number(get(f, 'cooldown') ?? 5) }
      const rules = [...listProp(prop(target, 'rules')), item]
      return done(putResource(state, { type: target.type, name: target.name, resourceGroup: target.resourceGroup, properties: { rules } }, 'cli'), () => show(item, f), sh)
    }
    case 'monitor log-analytics workspace create':
      return done(upsert(state, 'Microsoft.OperationalInsights/workspaces', need(f, 'workspace-name', 'name'), rg(), { retentionDays: Number(get(f, 'retention-time') ?? 30) }, get(f, 'location')), (r, s) => show(view(s, r.type, r.name), f), sh)
    case 'monitor diagnostic-settings create': {
      const name = need(f, 'resource').split('/').pop()!
      const r = state.resources.find((x) => x.name.toLowerCase() === name.toLowerCase() && (x.type === 'Microsoft.KeyVault/vaults' || x.type === 'Microsoft.Storage/storageAccounts'))
      if (!r) return { output: `(ResourceNotFound) The sandbox supports diagnostic settings on key vaults and storage accounts; '${name}' isn't one of them.`, error: true, state }
      const category = /allLogs/i.test(get(f, 'logs') ?? '') ? 'allLogs' : 'AuditEvent'
      const item = { name: need(f, 'name'), category, workspace: need(f, 'workspace').split('/').pop() }
      return done(mutateList(state, r.type, r.name, r.resourceGroup, 'diagnosticSettings', item)!, () => show(item, f), sh)
    }
    case 'keyvault create':
      return done(upsert(state, 'Microsoft.KeyVault/vaults', need(f, 'name'), rg(), { purgeProtection: bool(f['enable-purge-protection']) }, get(f, 'location')), (r, s) => show(view(s, r.type, r.name), f), sh)
    case 'backup vault create':
      return done(upsert(state, 'Microsoft.RecoveryServices/vaults', need(f, 'name'), rg(), { policies: [{ name: 'DefaultPolicy', tier: 'Standard', frequencyHours: 24, dailyRetentionDays: 30 }] }, need(f, 'location')), (r, s) => show(view(s, r.type, r.name), f), sh)
    case 'backup protection enable-for-vm': {
      const item = { vm: need(f, 'vm').split('/').pop(), policy: need(f, 'policy-name') }
      const r = mutateList(state, 'Microsoft.RecoveryServices/vaults', need(f, 'vault-name'), rg(), 'protectedItems', item, 'vm')
      return r ? done(r, () => show({ status: 'Completed', operation: 'ConfigureBackup', entityFriendlyName: item.vm }, f), sh) : notFound(state, `vault '${get(f, 'vault-name')}'`, sh)
    }
    case 'role assignment create': {
      const who = resolvePrincipal(state, need(f, 'assignee', 'assignee-object-id'))
      if (!who) return { output: `Cannot find user or service principal in graph database for '${get(f, 'assignee', 'assignee-object-id')}'.`, error: true, state }
      return done(createRoleAssignment(state, who, need(f, 'role'), scopeFrom(state, f), 'cli'), (id) => show({ id, principalId: who, principalName: principalName(state, who), roleDefinitionName: get(f, 'role'), scope: scopeFrom(state, f) }, f), sh)
    }
    case 'role assignment list': {
      const who = get(f, 'assignee') ? resolvePrincipal(state, get(f, 'assignee')!) : null
      const scope = get(f, 'scope') ?? (get(f, 'resource-group') ? rgScope(state, get(f, 'resource-group')!) : null)
      const rows = state.roleAssignments.filter((a) => (!who || a.principalId === who) && (f.all === true || !scope || a.scope.toLowerCase() === scope.toLowerCase()))
      return { output: show(rows.map((a) => ({ principalName: principalName(state, a.principalId), roleDefinitionName: a.roleName, scope: a.scope })), f), error: false, state }
    }
    case 'role assignment delete': {
      const who = resolvePrincipal(state, need(f, 'assignee'))
      const a = state.roleAssignments.find((x) => x.principalId === who && x.roleName === need(f, 'role') && x.scope.toLowerCase() === scopeFrom(state, f).toLowerCase())
      return a ? done(deleteRoleAssignment(state, a.id, 'cli'), () => '', sh) : notFound(state, 'role assignment', sh)
    }
    case 'lock create': {
      const level = need(f, 'lock-type')
      if (level !== 'CanNotDelete' && level !== 'ReadOnly') return { output: "argument --lock-type: invalid choice. Choose from 'CanNotDelete', 'ReadOnly'.", error: true, state }
      let scope = rgScope(state, rg())
      const resName = get(f, 'resource-name', 'resource')
      if (resName) {
        const r = state.resources.find((x) => x.name.toLowerCase() === resName.toLowerCase() && x.resourceGroup.toLowerCase() === rg().toLowerCase())
        if (!r) return notFound(state, `resource '${resName}'`, sh)
        scope = r.id
      }
      return done(createLock(state, need(f, 'name'), level, scope, 'cli'), (id) => show({ id, name: get(f, 'name'), level, scope }, f), sh)
    }
    case 'lock list':
      return { output: show(state.locks.filter((l) => !get(f, 'resource-group') || l.scope.toLowerCase().startsWith(rgScope(state, get(f, 'resource-group')!).toLowerCase())).map((l) => ({ name: l.name, level: l.level, scope: l.scope })), f), error: false, state }
    case 'lock delete': {
      const l = state.locks.find((x) => x.name === need(f, 'name') && (!get(f, 'resource-group') || x.scope.toLowerCase().startsWith(rgScope(state, get(f, 'resource-group')!).toLowerCase())))
      return l ? done(deleteLock(state, l.id, 'cli'), () => '', sh) : notFound(state, `lock '${get(f, 'name')}'`, sh)
    }
    case 'policy assignment create': {
      const def = need(f, 'policy') as PolicyAssignment['definition']
      if (!(def in POLICY_DEFINITIONS)) return { output: `(PolicyDefinitionNotFound) The sandbox models these built-in policies: ${Object.keys(POLICY_DEFINITIONS).join(', ')}.`, error: true, state }
      let params: Record<string, unknown> = {}
      try { params = Object.fromEntries(Object.entries(JSON.parse(get(f, 'params') ?? '{}') as Record<string, { value: unknown }>).map(([k, v]) => [k, v?.value ?? v])) } catch { return { output: 'ERROR: --params must be JSON, for example \'{"listOfAllowedLocations":{"value":["westeurope"]}}\'', error: true, state } }
      return done(createPolicyAssignment(state, { name: need(f, 'name'), definition: def, scope: scopeFrom(state, f), parameters: params, enforcementMode: get(f, 'enforcement-mode') === 'DoNotEnforce' ? 'DoNotEnforce' : 'Default', notScopes: csv(get(f, 'not-scopes')) }, 'cli'), (id) => show({ id, name: get(f, 'name'), displayName: POLICY_DEFINITIONS[def].displayName, scope: scopeFrom(state, f), parameters: params }, f), sh)
    }
    case 'policy assignment list':
      return { output: show(state.policyAssignments.map((p) => ({ name: p.name, policy: POLICY_DEFINITIONS[p.definition].displayName, scope: p.scope, enforcementMode: p.enforcementMode })), f), error: false, state }
  }
  return { output: `'${cmd}' is not supported in the sandbox. Supported az commands:\n  ${AZ_COMMANDS.map((c) => `az ${c}`).join('\n  ')}\n\nThis is a simulation: nothing runs in real Azure.`, error: true, state }
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()

export const PWSH_COMMANDS = ['Get-AzContext', 'New-AzResourceGroup', 'Get-AzResourceGroup', 'Remove-AzResourceGroup', 'Get-AzVM', 'Start-AzVM', 'Stop-AzVM', 'Restart-AzVM', 'New-AzRoleAssignment', 'Get-AzRoleAssignment', 'New-AzResourceLock', 'Get-AzResourceLock', 'Remove-AzResourceLock', 'New-AzStorageAccount', 'Set-AzStorageAccount', 'Get-AzStorageAccount', 'Get-AzVirtualNetwork', 'Get-AzNetworkSecurityGroup']

function fl(rows: Array<Record<string, unknown>>): string {
  return rows.map((r) => {
    const w = Math.max(...Object.keys(r).map((k) => k.length))
    return Object.entries(r).map(([k, v]) => `${k.padEnd(w)} : ${typeof v === 'object' ? JSON.stringify(v) : String(v ?? '')}`).join('\n')
  }).join('\n\n')
}

function pwsh(state: SandboxState, words: string[], f: Flags): TermResult {
  const name = (words[0] ?? '').toLowerCase()
  const sh: Shell = 'pwsh'
  const rgName = () => need(f, 'resourcegroupname')
  switch (name) {
    case 'get-azcontext':
      return { output: fl([{ Name: state.subscriptions[0]!.name, Account: principalName(state, state.actor), Environment: 'Sandbox (simulated)', Tenant: state.tenantId }]), error: false, state }
    case 'new-azresourcegroup':
      return done(createResourceGroup(state, need(f, 'name'), need(f, 'location'), 'powershell'), (g) => fl([{ ResourceGroupName: g.name, Location: g.location, ProvisioningState: 'Succeeded', ResourceId: g.id }]), sh)
    case 'get-azresourcegroup':
      return { output: fl(state.resourceGroups.filter((g) => !get(f, 'name') || g.name.toLowerCase() === get(f, 'name')!.toLowerCase()).map((g) => ({ ResourceGroupName: g.name, Location: g.location, ResourceId: g.id }))), error: false, state }
    case 'remove-azresourcegroup':
      return done(deleteResourceGroup(state, need(f, 'name'), 'powershell'), () => 'True', sh)
    case 'get-azvm':
      return { output: fl(byType(state, 'Microsoft.Compute/virtualMachines').filter((v) => (!get(f, 'resourcegroupname') || v.resourceGroup === get(f, 'resourcegroupname')) && (!get(f, 'name') || v.name === get(f, 'name'))).map((v) => ({ ResourceGroupName: v.resourceGroup, Name: v.name, Location: v.location, VmSize: prop(v, 'size'), PowerState: prop(v, 'powerState') }))), error: false, state }
    case 'start-azvm': case 'stop-azvm': case 'restart-azvm': {
      const v = findByName(state, 'Microsoft.Compute/virtualMachines', need(f, 'name'), rgName())
      const action: VmAction = name === 'start-azvm' ? 'start' : name === 'restart-azvm' ? 'restart' : 'deallocate'
      return v ? done(resourceAction(state, v.id, action, 'powershell'), () => fl([{ Status: 'Succeeded' }]), sh) : notFound(state, `virtual machine '${get(f, 'name')}'`, sh)
    }
    case 'new-azroleassignment': {
      const who = resolvePrincipal(state, need(f, 'signinname', 'objectid', 'applicationid'))
      if (!who) return { output: 'New-AzRoleAssignment: Cannot find principal using the specified options.', error: true, state }
      const scope = get(f, 'scope') ?? (get(f, 'resourcegroupname') ? rgScope(state, get(f, 'resourcegroupname')!) : subScope(state))
      return done(createRoleAssignment(state, who, need(f, 'roledefinitionname'), scope, 'powershell'), () => fl([{ DisplayName: principalName(state, who), RoleDefinitionName: get(f, 'roledefinitionname'), Scope: scope }]), sh)
    }
    case 'get-azroleassignment':
      return { output: fl(state.roleAssignments.filter((a) => !get(f, 'resourcegroupname') || a.scope.toLowerCase() === rgScope(state, get(f, 'resourcegroupname')!).toLowerCase()).map((a) => ({ DisplayName: principalName(state, a.principalId), RoleDefinitionName: a.roleName, Scope: a.scope }))), error: false, state }
    case 'new-azresourcelock': {
      const level = need(f, 'locklevel')
      if (level !== 'CanNotDelete' && level !== 'ReadOnly') return { output: "New-AzResourceLock: Cannot validate argument on parameter 'LockLevel'. Use CanNotDelete or ReadOnly.", error: true, state }
      let scope = rgScope(state, rgName())
      if (get(f, 'resourcename')) {
        const r = state.resources.find((x) => x.name.toLowerCase() === get(f, 'resourcename')!.toLowerCase())
        if (!r) return notFound(state, `resource '${get(f, 'resourcename')}'`, sh)
        scope = r.id
      }
      return done(createLock(state, need(f, 'lockname'), level, scope, 'powershell'), () => fl([{ Name: get(f, 'lockname'), Level: level, Scope: scope }]), sh)
    }
    case 'get-azresourcelock':
      return { output: fl(state.locks.map((l) => ({ Name: l.name, Level: l.level, Scope: l.scope }))), error: false, state }
    case 'remove-azresourcelock': {
      const l = state.locks.find((x) => x.name === need(f, 'lockname'))
      return l ? done(deleteLock(state, l.id, 'powershell'), () => 'True', sh) : notFound(state, `lock '${get(f, 'lockname')}'`, sh)
    }
    case 'new-azstorageaccount': case 'set-azstorageaccount': {
      const props: Record<string, unknown> = {}
      if (get(f, 'skuname')) props.sku = get(f, 'skuname')
      if (get(f, 'kind')) props.kind = get(f, 'kind')
      if (get(f, 'minimumtlsversion')) props.minimumTlsVersion = get(f, 'minimumtlsversion')
      if (f.allowblobpublicaccess !== undefined) props.allowBlobPublicAccess = bool(f.allowblobpublicaccess)
      if (f.allowsharedkeyaccess !== undefined) props.allowSharedKeyAccess = bool(f.allowsharedkeyaccess)
      if (get(f, 'publicnetworkaccess')) props.publicNetworkAccess = get(f, 'publicnetworkaccess')
      if (name === 'set-azstorageaccount' && !findByName(state, 'Microsoft.Storage/storageAccounts', need(f, 'name'))) return notFound(state, `storage account '${get(f, 'name')}'`, sh)
      return done(upsert(state, 'Microsoft.Storage/storageAccounts', need(f, 'name'), rgName(), props, get(f, 'location')), (r) => fl([{ StorageAccountName: r.name, ResourceGroupName: r.resourceGroup, PrimaryLocation: r.location, SkuName: prop(r, 'sku'), Kind: prop(r, 'kind'), ProvisioningState: 'Succeeded' }]), sh)
    }
    case 'get-azstorageaccount':
      return { output: fl(byType(state, 'Microsoft.Storage/storageAccounts').filter((s) => !get(f, 'name') || s.name === get(f, 'name')).map((s) => ({ StorageAccountName: s.name, ResourceGroupName: s.resourceGroup, PrimaryLocation: s.location, SkuName: prop(s, 'sku'), PublicNetworkAccess: prop(s, 'publicNetworkAccess') }))), error: false, state }
    case 'get-azvirtualnetwork':
      return { output: fl(byType(state, 'Microsoft.Network/virtualNetworks').filter((v) => !get(f, 'name') || v.name === get(f, 'name')).map((v) => ({ Name: v.name, ResourceGroupName: v.resourceGroup, Location: v.location, AddressSpace: prop(v, 'addressSpace'), Subnets: listProp(prop(v, 'subnets')).map((s) => s.name) }))), error: false, state }
    case 'get-aznetworksecuritygroup':
      return { output: fl(byType(state, 'Microsoft.Network/networkSecurityGroups').filter((v) => !get(f, 'name') || v.name === get(f, 'name')).map((v) => ({ Name: v.name, ResourceGroupName: v.resourceGroup, SecurityRules: listProp(prop(v, 'rules')).map((r) => `${r.priority} ${r.access} ${r.name}`) }))), error: false, state }
  }
  return { output: `${words[0]}: this cmdlet is not supported in the sandbox. Supported cmdlets: ${PWSH_COMMANDS.join(', ')}.\nThis is a simulation: nothing runs in real Azure.`, error: true, state }
}

/** Runs one command line against the sandbox state. */
export function run(state: SandboxState, line: string, shell: Shell): TermResult {
  const tokens = tokenize(line)
  if (!tokens.length) return { output: '', error: false, state }
  if (shell === 'az') {
    if (tokens[0] !== 'az') return { output: `'${tokens[0]}' is not recognised. This terminal only simulates Azure CLI commands that start with az (no operating system commands run here).`, error: true, state }
    if (tokens[1] === 'login') return { output: 'You are already signed in to the sandbox. The sandbox never asks for real Azure credentials.', error: false, state }
    const { words, flags } = parse(tokens.slice(1), 'az')
    if (flags.help === true || flags.h === true) return { output: `Supported in the sandbox: az ${AZ_COMMANDS.filter((c) => c.startsWith(words.join(' '))).join('\n  az ') || '(none for this group)'}`, error: false, state }
    try { return az(state, words, flags) } catch (e) { if (e instanceof Usage) return { output: `az ${words.join(' ')}: error: ${e.message}`, error: true, state }; throw e }
  }
  if (/^connect-azaccount$/i.test(tokens[0]!)) return { output: 'You are already signed in to the sandbox. The sandbox never asks for real Azure credentials.', error: false, state }
  const { words, flags } = parse(tokens, 'pwsh')
  try { return pwsh(state, words, flags) } catch (e) { if (e instanceof Usage) return { output: `${words[0]}: ${e.message.replace('--', '-')}`, error: true, state }; throw e }
}
