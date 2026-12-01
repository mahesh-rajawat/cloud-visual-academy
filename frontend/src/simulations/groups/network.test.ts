import { describe, expect, it } from 'vitest'
import { bastionCheck, cidrContains, cidrsOverlap, dnsRecordCheck, groups, lbHealthy, outboundPath, peeringReach, selectRoute, SYSTEM_ROUTES, type OutboundConfig, type Route } from './network'

const sc = (g: string, s: string) => groups.find((x) => x.id === g)!.scenarios.find((x) => x.id === s)!

describe('network models', () => {
  it('CIDR maths', () => {
    expect(cidrContains('10.1.0.0/16', '10.1.2.4')).toBe(true)
    expect(cidrContains('10.1.2.0/24', '10.1.3.4')).toBe(false)
    expect(cidrsOverlap('10.0.0.0/16', '10.0.128.0/17')).toBe(true)
    expect(cidrsOverlap('10.0.0.0/16', '10.1.0.0/16')).toBe(false)
  })
  it('peering is not transitive', () => {
    const p = [{ from: 'a', to: 'hub' }, { from: 'hub', to: 'a' }, { from: 'b', to: 'hub' }, { from: 'hub', to: 'b' }]
    expect(peeringReach(p, 'a', 'b').ok).toBe(false)
    expect(peeringReach(p, 'a', 'b', true).ok).toBe(true)
    expect(peeringReach(p.slice(0, 1), 'a', 'hub').ok).toBe(false)
  })
  it('longest prefix wins, then User over system', () => {
    const routes: Route[] = [...SYSTEM_ROUTES('10.1.0.0/16'), { prefix: '0.0.0.0/0', nextHop: 'VirtualAppliance', source: 'User' }]
    expect(selectRoute(routes, '8.8.8.8')!.nextHop).toBe('VirtualAppliance')
    expect(selectRoute(routes, '10.1.2.4')!.nextHop).toBe('VnetLocal')
    routes.push({ prefix: '10.1.2.0/24', nextHop: 'None', source: 'User' })
    expect(selectRoute(routes, '10.1.2.4')!.nextHop).toBe('None')
  })
  it('Bastion requirements', () => {
    expect(bastionCheck({ subnetName: 'AzureBastionSubnet', prefixBits: 26, sku: 'Basic', nativeClient: false, shareableLink: false, publicIpSku: 'Standard' })).toEqual([])
    expect(bastionCheck({ subnetName: 'AzureBastionSubnet', prefixBits: 27, sku: 'Basic', nativeClient: false, shareableLink: false, publicIpSku: 'Standard' })).toHaveLength(1)
    expect(bastionCheck({ subnetName: 'AzureBastionSubnet', prefixBits: 26, sku: 'Basic', nativeClient: true, shareableLink: false, publicIpSku: 'Standard' })[0]).toMatch(/Standard or Premium/)
  })
  it('DNS record rules', () => {
    expect(dnsRecordCheck({ name: '@', type: 'CNAME', existingTypesAtName: [] })).toMatch(/apex/)
    expect(dnsRecordCheck({ name: '@', type: 'Alias A', existingTypesAtName: [] })).toBeNull()
  })
  it('LB probe and NSG decide healthy backends', () => {
    const b = [{ name: 'vm1', inPool: true, appUp: true, probePortOpen: true }, { name: 'vm2', inPool: true, appUp: false, probePortOpen: true }]
    expect(lbHealthy(b, true)).toEqual(['vm1'])
    expect(lbHealthy(b, false)).toEqual([])
  })
  it('scenarios: private endpoint needs DNS; service endpoint needs a VNet rule', () => {
    const e = sc('network-access-sim', 'endpoints')
    expect(e.evaluate({ ...e.initial, method: 'Private endpoint', publicOff: true }).outcome.ok).toBe(false)
    expect(e.evaluate({ ...e.initial, method: 'Private endpoint', publicOff: true, dnsZone: true }).outcome.ok).toBe(true)
    expect(e.evaluate({ ...e.initial, seSubnet: true }).outcome.ok).toBe(false)
    expect(e.evaluate({ ...e.initial, seSubnet: true, vnetRule: true }).outcome.ok).toBe(true)
  })
  it('UDR through NVA needs IP forwarding', () => {
    const u = sc('network-routing-sim', 'udr')
    expect(u.evaluate(u.initial).outcome.ok).toBe(false)
    expect(u.evaluate({ ...u.initial, ipfwd: true }).checks).toContain('udr-via-nva')
  })
  it('outbound precedence: firewall route > NAT gateway > instance public IP > LB outbound rules > default outbound', () => {
    const base: OutboundConfig = { subnet: 'private', udrFirewall: false, natGateway: false, instancePip: false, lbOutboundRules: false, dest: 'internet' }
    expect(outboundPath({ ...base, natGateway: true, instancePip: true, lbOutboundRules: true })).toEqual({ method: 'nat', overridden: ['pip', 'lb'] })
    expect(outboundPath({ ...base, instancePip: true, lbOutboundRules: true }).method).toBe('pip')
    expect(outboundPath({ ...base, lbOutboundRules: true }).method).toBe('lb')
    expect(outboundPath({ ...base, udrFirewall: true, natGateway: true }).method).toBe('firewall')
    // An explicit method wins over default outbound access in a non-private subnet.
    expect(outboundPath({ ...base, subnet: 'non-private', lbOutboundRules: true }).method).toBe('lb')
  })
  it('outbound: private subnets have no default outbound access', () => {
    const base: OutboundConfig = { subnet: 'private', udrFirewall: false, natGateway: false, instancePip: false, lbOutboundRules: false, dest: 'internet' }
    expect(outboundPath(base).method).toBe('none')
    expect(outboundPath({ ...base, subnet: 'non-private' }).method).toBe('default')
    // Boundary: a subnet changed to private only affects a VM after stop (deallocate).
    expect(outboundPath({ ...base, subnet: 'changed-running' }).method).toBe('default')
    expect(outboundPath({ ...base, subnet: 'changed-deallocated' }).method).toBe('none')
    // Same-region Azure Storage stays reachable from a private subnet.
    expect(outboundPath({ ...base, dest: 'storage-same-region' }).method).toBe('storage-platform')
  })
  it('outbound scenario: fails by default in a new VNet, works once an explicit method is added', () => {
    const o = sc('network-routing-sim', 'outbound')
    const start = o.evaluate(o.initial)
    expect(start.outcome.ok).toBe(false)
    expect(start.stages.find((x) => x.ok === false)!.id).toBe('method')
    expect(start.checks).toContain('outbound-none')
    expect(o.evaluate({ ...o.initial, nat: true }).checks).toContain('outbound-nat')
    expect(o.evaluate({ ...o.initial, nat: true, pip: true }).checks).toContain('outbound-nat')
    expect(o.evaluate({ ...o.initial, pip: true, lb: true }).checks).toContain('outbound-pip')
    expect(o.evaluate({ ...o.initial, lb: true }).outcome.ok).toBe(true)
    expect(o.evaluate({ ...o.initial, udr: true, nat: true }).checks).toContain('outbound-firewall')
    const older = o.evaluate({ ...o.initial, subnet: 'Non-private subnet (existing VNet or older API version)' })
    expect(older.outcome.ok).toBe(true)
    expect(older.checks).toContain('outbound-default')
    expect(o.evaluate({ ...o.initial, subnet: 'Changed to private, VM still running' }).outcome.ok).toBe(true)
    expect(o.evaluate({ ...o.initial, subnet: 'Changed to private, VM stopped (deallocated) and started again' }).outcome.ok).toBe(false)
    expect(o.evaluate({ ...o.initial, dest: 'Storage account in the same region' }).outcome.ok).toBe(true)
  })
})
