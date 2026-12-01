import { evaluateFlow, validateRule, type Flow, type Nsg, type NsgRule } from '../nsg'
import type { SimChallenge } from './types'

/** Challenge rounds for the NSG packet simulator. Every answer comes from evaluateFlow() / validateRule(). */

const VM_IP = '10.0.1.4'
const inbound = (o: Partial<Flow> = {}): Flow => ({ direction: 'Inbound', protocol: 'TCP', sourceIp: '203.0.113.10', sourcePort: 50000, destinationIp: VM_IP, destinationPort: 443, vmAsgs: ['web'], viaStandardPublicIp: true, vnetPrefixes: ['10.0.0.0/16'], ...o })
const outbound = (o: Partial<Flow> = {}): Flow => ({ direction: 'Outbound', protocol: 'TCP', sourceIp: VM_IP, sourcePort: 50000, destinationIp: '8.8.8.8', destinationPort: 443, vmAsgs: ['web'], vnetPrefixes: ['10.0.0.0/16'], ...o })
const r = (o: Partial<NsgRule>): NsgRule => ({ name: 'rule', priority: 200, direction: 'Inbound', access: 'Allow', protocol: 'TCP', source: 'Internet', sourcePorts: '*', destination: '*', destinationPorts: '443', ...o })
const nsg = (name: string, ...rules: NsgRule[]): Nsg => ({ name, rules })

const OPTIONS = [
  { id: 'allowed', label: 'Allowed' },
  { id: 'subnet', label: 'Denied by the subnet NSG' },
  { id: 'nic', label: 'Denied by the NIC NSG' },
  { id: 'no-nsg', label: 'Blocked: no NSG allows it (secure by default)' },
]
function result(flow: Flow, subnet: Nsg | null, nic: Nsg | null): string {
  const res = evaluateFlow(flow, subnet, nic)
  if (res.allowed) return 'allowed'
  return res.levels.find((l) => l.access === 'Deny')?.level ?? 'no-nsg'
}

function predict(id: string, setup: string[], question: string, flow: Flow, subnet: Nsg | null, nic: Nsg | null): SimChallenge {
  return { id, kind: 'predict', setup, question, options: OPTIONS, answer: () => result(flow, subnet, nic), explain: () => evaluateFlow(flow, subnet, nic).explanation }
}

const HTTPS_IN = 'An internet client (203.0.113.10) connects to the VM on TCP 443 through its Standard public IP.'
const allow443 = r({ name: 'Allow-HTTPS', priority: 200 })

const NIC_FIXES: Array<{ id: string; label: string; subnet: Nsg; nic: Nsg }> = [
  { id: 'subnet-100', label: 'Add Allow 443 from Internet at priority 100 on the subnet NSG', subnet: nsg('nsg-subnet', allow443, r({ name: 'Allow-HTTPS-100', priority: 100 })), nic: nsg('nsg-nic', r({ name: 'Deny-HTTPS', priority: 200, access: 'Deny' })) },
  { id: 'nic-250', label: 'Add Allow 443 from Internet at priority 250 on the NIC NSG', subnet: nsg('nsg-subnet', allow443), nic: nsg('nsg-nic', r({ name: 'Deny-HTTPS', priority: 200, access: 'Deny' }), r({ name: 'Allow-HTTPS', priority: 250 })) },
  { id: 'nic-150', label: 'Add Allow 443 from Internet at priority 150 on the NIC NSG', subnet: nsg('nsg-subnet', allow443), nic: nsg('nsg-nic', r({ name: 'Deny-HTTPS', priority: 200, access: 'Deny' }), r({ name: 'Allow-HTTPS', priority: 150 })) },
]

export const challenges: SimChallenge[] = [
  predict('nsg-subnet-allow',
    ['Subnet NSG: Allow TCP 443 from Internet, priority 200.', 'No NSG on the network interface (NIC).', HTTPS_IN],
    'What happens to the connection?', inbound(), nsg('nsg-subnet', allow443), null),
  predict('nsg-nic-defaults',
    ['Subnet NSG: Allow TCP 443 from Internet, priority 200.', 'NIC NSG: only the default rules.', HTTPS_IN],
    'What happens to the connection?', inbound(), nsg('nsg-subnet', allow443), nsg('nsg-nic')),
  predict('nsg-priority-order',
    ['Subnet NSG rule 1: Deny TCP 443 from Internet, priority 300.', 'Subnet NSG rule 2: Allow TCP 443 from Internet, priority 310.', 'No NIC NSG.', HTTPS_IN],
    'What happens to the connection?', inbound(), nsg('nsg-subnet', r({ name: 'Deny-HTTPS', priority: 300, access: 'Deny' }), r({ name: 'Allow-HTTPS', priority: 310 })), null),
  predict('nsg-priority-limits',
    ['Subnet NSG rule 1: Allow TCP 443 from Internet, priority 100 (the lowest number allowed).', 'Subnet NSG rule 2: Deny all traffic, priority 4096 (the highest number allowed).', 'No NIC NSG.', HTTPS_IN],
    'What happens to the connection?', inbound(), nsg('nsg-subnet', r({ name: 'Allow-HTTPS', priority: 100 }), r({ name: 'Deny-All', priority: 4096, access: 'Deny', protocol: '*', source: '*', destinationPorts: '*' })), null),
  predict('nsg-no-nsg-standard-ip',
    ['No NSG on the subnet.', 'No NSG on the NIC.', HTTPS_IN],
    'What happens to the connection?', inbound(), null, null),
  predict('nsg-outbound-nic-first',
    ['NIC NSG: Deny TCP 443 outbound to Internet, priority 100.', 'Subnet NSG: Allow TCP 443 outbound to Internet, priority 100.', 'The VM opens an HTTPS connection to 8.8.8.8 on TCP 443.'],
    'What happens to the connection?', outbound(),
    nsg('nsg-subnet', r({ name: 'Allow-Web-Out', priority: 100, direction: 'Outbound', source: '*', destination: 'Internet' })),
    nsg('nsg-nic', r({ name: 'Deny-Web-Out', priority: 100, direction: 'Outbound', access: 'Deny', source: '*', destination: 'Internet' }))),
  {
    id: 'nsg-stateful-reply',
    kind: 'predict',
    setup: ['Subnet NSG and NIC NSG: only the default rules.', 'Default inbound rule DenyAllInBound blocks new connections from the internet.', 'The VM opens an HTTPS connection to 8.8.8.8 on TCP 443.'],
    question: 'Does the reply from 8.8.8.8 reach the VM?',
    options: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No, an inbound allow rule is needed' }],
    answer: () => (evaluateFlow(outbound(), nsg('nsg-subnet'), nsg('nsg-nic')).allowed ? 'yes' : 'no'),
    explain: () => evaluateFlow(outbound(), nsg('nsg-subnet'), nsg('nsg-nic')).explanation,
  },
  predict('nsg-probe-blocked',
    ['Subnet NSG: Allow TCP 80 from 203.0.113.0/24 (the office), priority 200.', 'Subnet NSG: Deny all inbound from any source, priority 4000.', 'No NIC NSG.', 'The Azure Load Balancer health probe (168.63.129.16) checks the VM on TCP 80.'],
    'What happens to the probe?',
    inbound({ sourceIp: '168.63.129.16', destinationPort: 80, viaStandardPublicIp: false }),
    nsg('nsg-subnet', r({ name: 'Allow-HTTP-Office', priority: 200, source: '203.0.113.0/24', destinationPorts: '80' }), r({ name: 'Deny-All-In', priority: 4000, access: 'Deny', protocol: '*', source: '*', destinationPorts: '*' })), null),
  {
    id: 'nsg-fix-nic-deny',
    kind: 'fix',
    setup: ['Subnet NSG: Allow TCP 443 from Internet, priority 200.', 'NIC NSG: Deny TCP 443 from Internet, priority 200.', HTTPS_IN, 'The connection is denied.'],
    question: 'Which single change lets the connection in?',
    options: NIC_FIXES.map(({ id, label }) => ({ id, label })),
    answer: () => NIC_FIXES.find((f) => evaluateFlow(inbound(), f.subnet, f.nic).allowed)?.id ?? NIC_FIXES[0]!.id,
    explain: () => NIC_FIXES.map((f) => `${f.label}: ${evaluateFlow(inbound(), f.subnet, f.nic).explanation}`).join(' '),
  },
  predict('nsg-asg-mismatch',
    ['Subnet NSG: Allow TCP 443 from Internet to application security group (ASG) "web", priority 200.', 'No NIC NSG.', 'The VM NIC is a member of ASG "api" only.', HTTPS_IN],
    'What happens to the connection?',
    inbound({ vmAsgs: ['api'] }), nsg('nsg-subnet', r({ name: 'Allow-HTTPS-web', destination: 'asg:web' })), null),
  {
    id: 'nsg-priority-50',
    kind: 'predict',
    setup: ['You add a custom inbound rule "Allow-SSH" with priority 50.'],
    question: 'Does Azure accept the rule?',
    options: [{ id: 'valid', label: 'Yes' }, { id: 'invalid', label: 'No, the priority is out of range' }],
    answer: () => (validateRule(r({ name: 'Allow-SSH', priority: 50, destinationPorts: '22' })).length ? 'invalid' : 'valid'),
    explain: () => validateRule(r({ name: 'Allow-SSH', priority: 50, destinationPorts: '22' })).join(' ') || 'The rule is valid.',
  },
]
