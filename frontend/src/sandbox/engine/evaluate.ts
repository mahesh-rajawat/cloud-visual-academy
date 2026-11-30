/**
 * Evaluators that show the consequence of a configuration: send a request and see each hop and rule that decided
 * it. Labs grade with these, so any configuration that works is accepted, not just one set of clicks.
 *
 * Network (https://learn.microsoft.com/azure/virtual-network/virtual-networks-udr-overview,
 * https://learn.microsoft.com/azure/virtual-network/virtual-network-peering-overview):
 *  - Routing picks the longest matching prefix; user routes beat system routes for equal prefixes.
 *  - Peering is not transitive. A hub NVA needs IP forwarding, a route to it, and "allow forwarded traffic" on the
 *    receiving side's peering.
 *  - NSGs: outbound at the source (NIC, then subnet), inbound at the destination (subnet, then NIC), reusing
 *    src/simulations/nsg.ts.
 * Storage (https://learn.microsoft.com/azure/storage/common/storage-private-endpoints,
 * https://learn.microsoft.com/azure/storage/common/storage-network-security):
 *  - Clients reach a private endpoint only when DNS for <account>.blob.core.windows.net returns its private IP,
 *    which needs a privatelink zone linked to the client's VNet.
 *  - Traffic through a private endpoint skips the storage firewall; public traffic must pass it.
 *  - Entra ID requests need a data role (DataActions); key requests need shared key access allowed.
 * Autoscale (https://learn.microsoft.com/azure/azure-monitor/autoscale/autoscale-understanding-settings):
 *  - Scale out when any scale-out rule is met (to the highest new count); scale in only when all scale-in rules are
 *    met, removing the fewest instances; stay within min/max.
 */
import { evaluateFlow, type Flow, type Nsg, type NsgRule } from '../../simulations/nsg'
import { ipInCidr, parseCidr } from '../../simulations/subnet'
import { byType, findByName, listProp, prop, resolveSubnet, stringList } from './catalog'
import { checkPermission, principalName } from './rbac'
import type { Resource, SandboxState } from './types'

export interface Hop {
  stage: 'source' | 'dns' | 'route' | 'peering' | 'nsg-out' | 'nsg-in' | 'firewall' | 'identity' | 'destination' | 'autoscale' | 'unsupported'
  ok: boolean
  title: string
  detail: string
}

export interface Trace {
  allowed: boolean
  summary: string
  hops: Hop[]
  /** True when the trace reached a behaviour the sandbox doesn't simulate. */
  unsupported?: boolean
}

const INTERNET_IP = '203.0.113.10'

function asNsg(state: SandboxState, name: unknown): Nsg | null {
  const r = typeof name === 'string' && name ? findByName(state, 'Microsoft.Network/networkSecurityGroups', name) : undefined
  if (!r) return null
  return { name: r.name, rules: listProp(prop(r, 'rules')).map((x) => ({ ...x, priority: Number(x.priority) }) as unknown as NsgRule) }
}

const vnetOf = (state: SandboxState, vm: Resource) => resolveSubnet(state, prop(vm, 'subnet'))

function peering(from: Resource, to: Resource) {
  return listProp(prop(from, 'peerings')).find((p) => String(p.remoteVnet).toLowerCase() === to.name.toLowerCase())
}

/** Both sides exist and allow access: the peering is Connected. */
export function peered(a: Resource, b: Resource): boolean {
  const ab = peering(a, b), ba = peering(b, a)
  return !!ab && !!ba && ab.allowVnetAccess !== false && ba.allowVnetAccess !== false
}

export function peeringStatus(state: SandboxState, vnet: Resource, p: Record<string, unknown>): 'Connected' | 'Initiated' | 'Disconnected' {
  const remote = findByName(state, 'Microsoft.Network/virtualNetworks', String(p.remoteVnet))
  if (!remote) return 'Disconnected'
  return peering(remote, vnet) ? 'Connected' : 'Initiated'
}

function vnetTagPrefixes(state: SandboxState, vnet: Resource): string[] {
  const peers = byType(state, 'Microsoft.Network/virtualNetworks').filter((v) => v.id !== vnet.id && peered(vnet, v))
  return [vnet, ...peers].flatMap((v) => stringList(prop(v, 'addressSpace')))
}

function bestRoute(state: SandboxState, subnet: Record<string, unknown>, ip: string) {
  const rt = subnet.routeTable ? findByName(state, 'Microsoft.Network/routeTables', String(subnet.routeTable)) : undefined
  if (!rt) return null
  const matches = listProp(prop(rt, 'routes')).filter((r) => ipInCidr(ip, String(r.addressPrefix)))
  matches.sort((a, b) => parseCidr(String(b.addressPrefix)).prefix - parseCidr(String(a.addressPrefix)).prefix)
  return matches[0] ? { table: rt.name, route: matches[0] } : null
}

export interface FlowInput {
  from: { vm: string } | { internet: true }
  to: string
  port: number
  protocol?: 'TCP' | 'UDP'
}

/** Sends a simulated request and records each decision. */
export function traceFlow(state: SandboxState, input: FlowInput): Trace {
  const hops: Hop[] = []
  const stop = (summary: string, extra?: Partial<Trace>): Trace => ({ allowed: false, summary, hops, ...extra })
  const dest = findByName(state, 'Microsoft.Compute/virtualMachines', input.to)
  if (!dest) return stop(`Destination VM "${input.to}" doesn't exist.`)
  const dnet = vnetOf(state, dest)
  if (!dnet) return stop(`${dest.name} isn't connected to a subnet.`)
  const destIp = String(prop(dest, 'privateIp'))
  const protocol = input.protocol ?? 'TCP'

  let sourceIp = INTERNET_IP
  let viaPublicIp = false
  if ('internet' in input.from) {
    hops.push({ stage: 'source', ok: true, title: 'Source: the internet', detail: `A client at ${INTERNET_IP} connects to ${dest.name} on ${protocol} ${input.port}.` })
    const pip = prop<string>(dest, 'publicIp')
    if (!pip) {
      hops.push({ stage: 'destination', ok: false, title: 'No public IP', detail: `${dest.name} has no public IP address, so nothing on the internet can reach it directly. Use Bastion for admin access, or a load balancer for apps.` })
      return stop(`${dest.name} has no public IP, so it can't be reached from the internet.`)
    }
    viaPublicIp = true
    hops.push({ stage: 'route', ok: true, title: `Public IP ${pip}`, detail: 'The Standard public IP forwards the request to the VM\'s private IP. Standard public IPs are closed to incoming traffic until an NSG allows it.' })
  } else {
    const src = findByName(state, 'Microsoft.Compute/virtualMachines', input.from.vm)
    if (!src) return stop(`Source VM "${input.from.vm}" doesn't exist.`)
    const snet = vnetOf(state, src)
    if (!snet) return stop(`${src.name} isn't connected to a subnet.`)
    if (prop(src, 'powerState') !== 'running') { hops.push({ stage: 'source', ok: false, title: 'Source VM is stopped', detail: `${src.name} is deallocated.` }); return stop(`${src.name} is not running.`) }
    sourceIp = String(prop(src, 'privateIp'))
    hops.push({ stage: 'source', ok: true, title: `Source: ${src.name} (${sourceIp})`, detail: `In ${snet.vnet.name}/${snet.subnet.name}, connecting to ${dest.name} (${destIp}) on ${protocol} ${input.port}.` })

    // Outbound NSG at the source.
    const outFlow: Flow = { direction: 'Outbound', protocol, sourceIp, sourcePort: 50000, destinationIp: destIp, destinationPort: input.port, vmAsgs: stringList(prop(src, 'asgs')), vnetPrefixes: vnetTagPrefixes(state, snet.vnet) }
    const out = evaluateFlow(outFlow, asNsg(state, snet.subnet.nsg), asNsg(state, prop(src, 'nicNsg')))
    hops.push({ stage: 'nsg-out', ok: out.allowed, title: 'Outbound security rules (source)', detail: out.explanation })
    if (!out.allowed) return stop('Blocked by an outbound security rule at the source.')

    // Routing.
    const best = bestRoute(state, snet.subnet, destIp)
    let deliverFrom = snet.vnet
    if (best) {
      const t = String(best.route.nextHopType)
      const label = `Route ${best.route.name} (${best.route.addressPrefix}) in route table ${best.table}`
      if (t === 'None') { hops.push({ stage: 'route', ok: false, title: label, detail: 'The next hop is None, so the traffic is dropped.' }); return stop('Dropped by a route with next hop None.') }
      if (t === 'VirtualAppliance') {
        const nva = state.resources.find((r) => r.type === 'Microsoft.Compute/virtualMachines' && r.properties.privateIp === best.route.nextHopIp)
        if (!nva) { hops.push({ stage: 'route', ok: false, title: label, detail: `The next hop ${best.route.nextHopIp} isn't a VM in the sandbox, so traffic goes nowhere.` }); return stop('The route points to an appliance IP that doesn\'t exist.') }
        const nnet = vnetOf(state, nva)!
        if (nnet.vnet.id !== snet.vnet.id && !peered(snet.vnet, nnet.vnet)) { hops.push({ stage: 'route', ok: false, title: label, detail: `The appliance ${nva.name} is in ${nnet.vnet.name}, which ${snet.vnet.name} can't reach (no Connected peering).` }); return stop('The appliance can\'t be reached.') }
        if (!prop(nva, 'ipForwarding')) { hops.push({ stage: 'route', ok: false, title: label, detail: `Traffic reaches ${nva.name}, but IP forwarding is off on its network card, so it drops traffic meant for other addresses.` }); return stop(`${nva.name} doesn't forward traffic (IP forwarding is off).`) }
        hops.push({ stage: 'route', ok: true, title: label, detail: `Traffic goes to the appliance ${nva.name} (${best.route.nextHopIp}), which forwards it. The sandbox treats the appliance as allowing the traffic; its own firewall rules are not modelled.` })
        deliverFrom = nnet.vnet
        if (deliverFrom.id !== dnet.vnet.id) {
          const back = peering(dnet.vnet, deliverFrom)
          if (!peered(deliverFrom, dnet.vnet)) { hops.push({ stage: 'peering', ok: false, title: 'Appliance to destination', detail: `${deliverFrom.name} and ${dnet.vnet.name} are not peered (Connected).` }); return stop('The appliance can\'t reach the destination network.') }
          if (!back?.allowForwardedTraffic) { hops.push({ stage: 'peering', ok: false, title: `Peering ${dnet.vnet.name} → ${deliverFrom.name}`, detail: `The traffic was forwarded by an appliance, so it didn't start in ${deliverFrom.name}. ${dnet.vnet.name}'s peering must have "Allow forwarded traffic" on to accept it.` }); return stop('Forwarded traffic isn\'t allowed on the destination\'s peering.') }
          hops.push({ stage: 'peering', ok: true, title: `Peering ${deliverFrom.name} ↔ ${dnet.vnet.name}`, detail: 'Connected, and forwarded traffic is allowed.' })
        }
      } else if (t !== 'VnetLocal') {
        hops.push({ stage: 'unsupported', ok: false, title: label, detail: `Next hop ${t} for traffic between VMs is not simulated in the sandbox.` })
        return stop(`The sandbox doesn't simulate next hop ${t} for this path.`, { unsupported: true })
      } else hops.push({ stage: 'route', ok: true, title: label, detail: 'Next hop VnetLocal: delivered inside the virtual network.' })
    }
    if (deliverFrom.id === snet.vnet.id && !best) {
      if (snet.vnet.id === dnet.vnet.id) hops.push({ stage: 'route', ok: true, title: 'System route: virtual network', detail: `Both VMs are in ${snet.vnet.name}. Azure routes between its subnets automatically.` })
      else if (peered(snet.vnet, dnet.vnet)) hops.push({ stage: 'peering', ok: true, title: `Peering ${snet.vnet.name} ↔ ${dnet.vnet.name}`, detail: 'Both sides of the peering exist (Connected), so a system route sends the traffic across.' })
      else {
        const one = peering(snet.vnet, dnet.vnet) || peering(dnet.vnet, snet.vnet)
        const hub = byType(state, 'Microsoft.Network/virtualNetworks').find((h) => h.id !== snet.vnet.id && h.id !== dnet.vnet.id && peered(snet.vnet, h) && peered(h, dnet.vnet))
        const why = one ? 'Only one side of the peering exists, so its status is Initiated, not Connected. Create the peering from the other virtual network too.'
          : hub ? `Both networks peer with ${hub.name}, but peering is not transitive: traffic doesn't pass through ${hub.name} on its own. Peer them directly, or route through an appliance in ${hub.name}.`
          : `${snet.vnet.name} and ${dnet.vnet.name} are not peered, and no route connects them.`
        hops.push({ stage: 'peering', ok: false, title: 'No path between the networks', detail: why })
        return stop(why)
      }
    }
  }

  // Inbound NSG at the destination.
  if (prop(dest, 'powerState') !== 'running') { hops.push({ stage: 'destination', ok: false, title: 'Destination VM is stopped', detail: `${dest.name} is deallocated.` }); return stop(`${dest.name} is not running.`) }
  const inFlow: Flow = { direction: 'Inbound', protocol, sourceIp, sourcePort: 50000, destinationIp: destIp, destinationPort: input.port, vmAsgs: stringList(prop(dest, 'asgs')), vnetPrefixes: vnetTagPrefixes(state, dnet.vnet), viaStandardPublicIp: viaPublicIp }
  const res = evaluateFlow(inFlow, asNsg(state, dnet.subnet.nsg), asNsg(state, prop(dest, 'nicNsg')))
  hops.push({ stage: 'nsg-in', ok: res.allowed, title: 'Inbound security rules (destination)', detail: res.explanation })
  if (!res.allowed) return stop('Blocked by an inbound security rule at the destination.')
  hops.push({ stage: 'destination', ok: true, title: `Delivered to ${dest.name}`, detail: `The request reaches ${destIp}:${input.port}. (Whether an app listens on that port is outside the sandbox.)` })
  return { allowed: true, summary: `Allowed: the request reaches ${dest.name} on port ${input.port}.`, hops }
}

export type StorageOp = 'read' | 'write' | 'list'

export interface StorageAccessInput {
  from: { vm: string } | { internet: true; ip?: string }
  account: string
  operation: StorageOp
  auth: 'entra' | 'key'
  /** Caller for Entra ID requests (user, group member or managed identity ID). */
  principal?: string
}

const DATA_OPS: Record<StorageOp, string> = {
  read: 'Microsoft.Storage/storageAccounts/blobServices/containers/blobs/read',
  write: 'Microsoft.Storage/storageAccounts/blobServices/containers/blobs/write',
  list: 'Microsoft.Storage/storageAccounts/blobServices/containers/blobs/read',
}

/** Resolves <account>.blob.core.windows.net as a client in this VNet would. */
export function resolveBlobName(state: SandboxState, account: string, vnet: Resource | null): { ip: string; private: boolean; detail: string } {
  const host = `${account}.blob.core.windows.net`
  const hasPe = byType(state, 'Microsoft.Network/privateEndpoints').some((p) => p.properties.target === account && p.properties.groupId === 'blob')
  if (vnet) {
    const zone = byType(state, 'Microsoft.Network/privateDnsZones').find((z) => z.name.toLowerCase() === 'privatelink.blob.core.windows.net' && listProp(prop(z, 'vnetLinks')).some((l) => String(l.vnet).toLowerCase() === vnet.name.toLowerCase()))
    const rec = zone && listProp(prop(zone, 'records')).find((r) => String(r.name).toLowerCase() === account.toLowerCase())
    if (rec) return { ip: String(rec.ip), private: true, detail: `${host} → CNAME ${account}.privatelink.blob.core.windows.net → A ${rec.ip} from the private zone linked to ${vnet.name}.` }
    if (hasPe) {
      const why = zone ? `The zone privatelink.blob.core.windows.net is linked to ${vnet.name}, but it has no A record named ${account}.` : `No privatelink.blob.core.windows.net zone is linked to ${vnet.name}.`
      return { ip: '52.239.0.10', private: false, detail: `${host} resolves to the public IP. ${why} So the client goes to the public endpoint, not the private endpoint.` }
    }
  }
  return { ip: '52.239.0.10', private: false, detail: `${host} resolves to the account's public IP.` }
}

export function traceStorageAccess(state: SandboxState, input: StorageAccessInput): Trace {
  const hops: Hop[] = []
  const stop = (summary: string): Trace => ({ allowed: false, summary, hops })
  const acct = findByName(state, 'Microsoft.Storage/storageAccounts', input.account)
  if (!acct) return stop(`Storage account "${input.account}" doesn't exist.`)
  let vnet: Resource | null = null
  let subnetRef = ''
  if ('vm' in input.from) {
    const vm = findByName(state, 'Microsoft.Compute/virtualMachines', input.from.vm)
    const net = vm && vnetOf(state, vm)
    if (!vm || !net) return stop(`VM "${input.from.vm}" doesn't exist or has no subnet.`)
    vnet = net.vnet
    subnetRef = `${net.vnet.name}/${net.subnet.name}`
    hops.push({ stage: 'source', ok: true, title: `Source: ${vm.name}`, detail: `In ${subnetRef}, ${input.operation === 'write' ? 'uploading a blob' : input.operation === 'list' ? 'listing blobs' : 'reading a blob'} with ${input.auth === 'entra' ? 'Microsoft Entra ID' : 'the account key'}.` })
  } else hops.push({ stage: 'source', ok: true, title: `Source: the internet (${input.from.ip ?? INTERNET_IP})`, detail: `${input.operation} request with ${input.auth === 'entra' ? 'Microsoft Entra ID' : 'the account key'}.` })

  const dns = resolveBlobName(state, acct.name, vnet)
  hops.push({ stage: 'dns', ok: true, title: 'DNS lookup', detail: dns.detail })

  if (dns.private) {
    const pe = byType(state, 'Microsoft.Network/privateEndpoints').find((p) => p.properties.privateIp === dns.ip && p.properties.target === acct.name)
    if (!pe) { hops.push({ stage: 'firewall', ok: false, title: 'Private endpoint', detail: `The DNS record points to ${dns.ip}, but no private endpoint for ${acct.name} has that IP. The record is out of date.` }); return stop('DNS points to an IP with no private endpoint behind it.') }
    const penet = resolveSubnet(state, prop(pe, 'subnet'))!.vnet
    if (penet.id !== vnet!.id && !peered(vnet!, penet)) { hops.push({ stage: 'peering', ok: false, title: 'Path to the private endpoint', detail: `${pe.name} is in ${penet.name}, which ${vnet!.name} can't reach (no Connected peering).` }); return stop('The private endpoint\'s network can\'t be reached.') }
    hops.push({ stage: 'firewall', ok: true, title: `Private endpoint ${pe.name} (${dns.ip})`, detail: 'Traffic arrives through the private endpoint. The storage firewall doesn\'t filter private endpoint traffic, even when public access is Disabled.' })
  } else {
    if (prop(acct, 'publicNetworkAccess') === 'Disabled') { hops.push({ stage: 'firewall', ok: false, title: 'Public network access: Disabled', detail: 'The request came to the public endpoint, but public network access is Disabled, so only private endpoints work.' }); return stop('Public network access is disabled.') }
    if (prop(acct, 'defaultAction') === 'Deny') {
      const vnetOk = !!subnetRef && stringList(prop(acct, 'vnetRules')).map((s) => s.toLowerCase()).includes(subnetRef.toLowerCase())
      const ip = 'internet' in input.from ? (input.from.ip ?? INTERNET_IP) : ''
      const ipOk = !!ip && stringList(prop(acct, 'ipRules')).some((r) => (r.includes('/') ? ipInCidr(ip, r) : r === ip))
      if (!vnetOk && !ipOk) {
        hops.push({ stage: 'firewall', ok: false, title: 'Storage firewall', detail: subnetRef ? `The firewall allows only selected networks, and ${subnetRef} isn't one of them. (IP rules don't apply to Azure traffic from the same region.)` : `The firewall allows only selected networks, and ${ip} isn't in the IP rules.` })
        return stop('Blocked by the storage firewall.')
      }
      hops.push({ stage: 'firewall', ok: true, title: 'Storage firewall', detail: vnetOk ? `Allowed by the virtual network rule for ${subnetRef} (service endpoint).` : `Allowed by an IP rule for ${ip}.` })
    } else hops.push({ stage: 'firewall', ok: true, title: 'Storage firewall', detail: 'Public access is enabled from all networks.' })
  }

  if (input.auth === 'key') {
    if (prop(acct, 'allowSharedKeyAccess') === false) { hops.push({ stage: 'identity', ok: false, title: 'Shared key', detail: 'Storage account key access is turned off, so key-signed requests (and key-signed SAS) are refused. Use Microsoft Entra ID.' }); return stop('Shared key access is disabled.') }
    hops.push({ stage: 'identity', ok: true, title: 'Shared key', detail: 'The account key gives full access to the data. (That\'s why Entra ID is preferred.)' })
  } else {
    if (!input.principal) return stop('An Entra ID request needs a caller.')
    const d = checkPermission(state, input.principal, acct.id, DATA_OPS[input.operation], true)
    hops.push({ stage: 'identity', ok: d.allowed, title: `Data access for ${principalName(state, input.principal)}`, detail: d.reason })
    if (!d.allowed) return stop('403: the caller has no data role that allows this.')
  }
  return { allowed: true, summary: `Allowed: ${input.operation} on ${acct.name} succeeds${dns.private ? ' through the private endpoint' : ''}.`, hops }
}

/** One autoscale evaluation with CPU steady at `cpu` for `minutes`. */
export function evaluateAutoscale(state: SandboxState, vmssName: string, cpu: number, minutes: number): { before: number; after: number; trace: Trace } {
  const s = findByName(state, 'Microsoft.Compute/virtualMachineScaleSets', vmssName)
  const hops: Hop[] = []
  if (!s) return { before: 0, after: 0, trace: { allowed: false, summary: `Scale set "${vmssName}" doesn't exist.`, hops } }
  const before = Number(prop(s, 'capacity'))
  if (!prop(s, 'autoscaleEnabled')) {
    hops.push({ stage: 'autoscale', ok: false, title: 'Manual scale', detail: 'Custom autoscale is off, so the instance count stays where you set it.' })
    return { before, after: before, trace: { allowed: false, summary: 'No autoscale: the count doesn\'t change.', hops } }
  }
  const min = Number(prop(s, 'minimum')), max = Number(prop(s, 'maximum'))
  const rules = listProp(prop(s, 'rules'))
  const met = (r: Record<string, unknown>) => minutes >= Number(r.durationMinutes) && (r.operator === 'GreaterThan' ? cpu > Number(r.threshold) : cpu < Number(r.threshold))
  const outs = rules.filter((r) => r.direction === 'Increase')
  const ins = rules.filter((r) => r.direction === 'Decrease')
  for (const r of rules) hops.push({ stage: 'autoscale', ok: met(r), title: `${r.direction} by ${r.count} when CPU ${r.operator === 'GreaterThan' ? '>' : '<'} ${r.threshold}% for ${r.durationMinutes} min`, detail: met(r) ? 'Condition met.' : minutes < Number(r.durationMinutes) ? `Not met yet: the CPU has been at ${cpu}% for only ${minutes} minutes.` : `Not met: CPU is ${cpu}%.` })
  let after = before
  const firedOut = outs.filter(met)
  if (firedOut.length) {
    after = Math.min(max, before + Math.max(...firedOut.map((r) => Number(r.count))))
    hops.push({ stage: 'autoscale', ok: true, title: 'Scale out', detail: after === before ? `Already at the maximum (${max}).` : `A scale-out rule is met, so the count goes from ${before} to ${after} (maximum ${max}).` })
  } else if (ins.length && ins.every(met)) {
    // Scale in conservatively: the rule that removes the fewest instances wins.
    const target = Math.max(min, before - Math.min(...ins.map((r) => Number(r.count))))
    const projected = target ? (cpu * before) / target : cpu
    if (outs.some((r) => (r.operator === 'GreaterThan' ? projected > Number(r.threshold) : projected < Number(r.threshold)))) {
      hops.push({ stage: 'autoscale', ok: false, title: 'Scale in skipped (flapping protection)', detail: `With ${target} instances the CPU would be about ${Math.round(projected)}%, which would trigger a scale-out straight away. Autoscale skips the scale-in. Widen the gap between thresholds.` })
    } else {
      after = target
      hops.push({ stage: 'autoscale', ok: true, title: 'Scale in', detail: after === before ? `Already at the minimum (${min}).` : `All scale-in rules are met, so the count goes from ${before} to ${after} (minimum ${min}).` })
    }
  } else hops.push({ stage: 'autoscale', ok: true, title: 'No change', detail: ins.length && ins.some(met) ? 'Scale-in needs all scale-in rules to be met.' : 'No rule is met.' })
  return { before, after, trace: { allowed: after !== before, summary: `${before} → ${after} instances.`, hops } }
}

/** Where a resource's logs are sent by its diagnostic settings. */
export function logDestinations(state: SandboxState, resourceName: string): string[] {
  const r = state.resources.find((x) => x.name.toLowerCase() === resourceName.toLowerCase())
  return r ? listProp(prop(r, 'diagnosticSettings')).map((d) => String(d.workspace)).filter(Boolean) : []
}

