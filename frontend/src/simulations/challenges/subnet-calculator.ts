import { azureSubnet, canPeer, validateVnetPlan } from '../subnet'
import type { SimChallenge } from './types'

/** Challenge rounds for the subnet planner. Every answer comes from the subnet engine. */

function pick(id: string, setup: string[], question: string, choices: string[], value: () => string, explain: () => string): SimChallenge {
  return { id, kind: 'predict', setup, question, options: choices.map((c) => ({ id: c, label: c })), answer: value, explain }
}

const PLAN_OPTIONS = [{ id: 'ok', label: 'The plan is valid' }, { id: 'overlap', label: 'Two subnets overlap' }, { id: 'outside', label: 'A subnet is outside the VNet address space' }]
function plan(space: string[], subnets: string[]): string {
  const issues = validateVnetPlan(space, subnets)
  if (issues.some((i) => i.problem.includes('outside'))) return 'outside'
  if (issues.some((i) => i.problem.startsWith('overlaps'))) return 'overlap'
  return 'ok'
}
const planWhy = (space: string[], subnets: string[]) => {
  const issues = validateVnetPlan(space, subnets)
  return issues.length ? issues.map((i) => `${i.subnet} ${i.problem}.`).join(' ') : 'Every subnet is inside the address space and none overlap.'
}

const SIZES = ['/28', '/27', '/26']

export const challenges: SimChallenge[] = [
  pick('sn-usable-24', ['Subnet 10.0.1.0/24 in an Azure virtual network (VNet).'], 'How many addresses can you give to VMs?', ['256', '254', '251', '250'],
    () => String(azureSubnet('10.0.1.0/24').usableByAzure),
    () => { const s = azureSubnet('10.0.1.0/24'); return `${s.totalAddresses} addresses minus 5 reserved by Azure (${s.reserved.join(', ')}) = ${s.usableByAzure}.` }),
  pick('sn-usable-29', ['Subnet 10.0.2.0/29, the smallest IPv4 subnet Azure allows.'], 'How many addresses can you give to VMs?', ['8', '6', '3', '0'],
    () => String(azureSubnet('10.0.2.0/29').usableByAzure),
    () => { const s = azureSubnet('10.0.2.0/29'); return `${s.totalAddresses} addresses minus 5 reserved = ${s.usableByAzure} (${s.firstUsable} to ${s.lastUsable}).` }),
  {
    id: 'sn-30-allowed',
    kind: 'predict',
    setup: ['You try to create subnet 10.0.3.0/30 in Azure.'],
    question: 'Does Azure accept it?',
    options: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }],
    answer: () => (azureSubnet('10.0.3.0/30').errors.length ? 'no' : 'yes'),
    explain: () => azureSubnet('10.0.3.0/30').errors.join(' ') || 'The subnet is valid.',
  },
  pick('sn-first-usable', ['Subnet 10.0.1.0/24.', 'You create the first VM with a dynamic private IP.'], 'Which is the first address Azure can give to a VM?', ['10.0.1.1', '10.0.1.2', '10.0.1.4', '10.0.1.5'],
    () => azureSubnet('10.0.1.0/24').firstUsable,
    () => { const s = azureSubnet('10.0.1.0/24'); return `Azure reserves ${s.reserved.slice(0, 4).join(', ')} (network, default gateway, Azure DNS) and ${s.broadcastAddress} (broadcast). The first usable address is ${s.firstUsable}.` }),
  pick('sn-last-usable-26', ['Subnet 10.0.2.0/26.'], 'Which is the last address Azure can give to a VM?', ['10.0.2.62', '10.0.2.63', '10.0.2.64', '10.0.2.59'],
    () => azureSubnet('10.0.2.0/26').lastUsable,
    () => { const s = azureSubnet('10.0.2.0/26'); return `The range is ${s.networkAddress}–${s.broadcastAddress}. The broadcast address ${s.broadcastAddress} is reserved, so the last usable address is ${s.lastUsable}.` }),
  {
    id: 'sn-overlap', kind: 'predict',
    setup: ['VNet address space: 10.0.0.0/16.', 'Subnet A: 10.0.0.0/24.', 'Subnet B: 10.0.0.128/25.'],
    question: 'Is this plan valid?', options: PLAN_OPTIONS,
    answer: () => plan(['10.0.0.0/16'], ['10.0.0.0/24', '10.0.0.128/25']),
    explain: () => planWhy(['10.0.0.0/16'], ['10.0.0.0/24', '10.0.0.128/25']),
  },
  {
    id: 'sn-outside', kind: 'predict',
    setup: ['VNet address space: 10.0.0.0/16.', 'Subnet A: 10.0.0.0/24.', 'Subnet B: 10.1.0.0/24.'],
    question: 'Is this plan valid?', options: PLAN_OPTIONS,
    answer: () => plan(['10.0.0.0/16'], ['10.0.0.0/24', '10.1.0.0/24']),
    explain: () => planWhy(['10.0.0.0/16'], ['10.0.0.0/24', '10.1.0.0/24']),
  },
  {
    id: 'sn-adjacent', kind: 'predict',
    setup: ['VNet address space: 10.0.0.0/16.', 'Subnet A: 10.0.0.0/25.', 'Subnet B: 10.0.0.128/25.'],
    question: 'Is this plan valid?', options: PLAN_OPTIONS,
    answer: () => plan(['10.0.0.0/16'], ['10.0.0.0/25', '10.0.0.128/25']),
    explain: () => planWhy(['10.0.0.0/16'], ['10.0.0.0/25', '10.0.0.128/25']),
  },
  {
    id: 'sn-peer-overlap', kind: 'predict',
    setup: ['vnet-hub address space: 10.0.0.0/16.', 'vnet-spoke address space: 10.0.128.0/17.'],
    question: 'Can you peer these two VNets?',
    options: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }],
    answer: () => (canPeer(['10.0.0.0/16'], ['10.0.128.0/17']).ok ? 'yes' : 'no'),
    explain: () => { const p = canPeer(['10.0.0.0/16'], ['10.0.128.0/17']); return p.ok ? 'The address spaces do not overlap, so peering is possible.' : `Peering needs address spaces that do not overlap. Conflict: ${p.conflicts.map(([a, b]) => `${a} and ${b}`).join(', ')}.` },
  },
  {
    id: 'sn-fix-size', kind: 'fix',
    setup: ['You need a subnet for 30 VMs, each with one private IP.', 'You want the smallest subnet that fits.'],
    question: 'Which prefix size should you choose?',
    options: SIZES.map((s) => ({ id: s, label: s })),
    answer: () => [...SIZES].reverse().find((s) => azureSubnet(`10.0.4.0${s}`).usableByAzure >= 30) ?? SIZES[0]!,
    explain: () => SIZES.map((s) => `${s}: ${azureSubnet(`10.0.4.0${s}`).totalAddresses} addresses, ${azureSubnet(`10.0.4.0${s}`).usableByAzure} usable.`).join(' ') + ' Remember the 5 addresses Azure reserves in every subnet.',
  },
  pick('sn-misaligned', ['You type the subnet range 10.0.1.5/24.'], 'Which range is the correct /24 network for this address?', ['10.0.1.5/24', '10.0.1.0/24', '10.0.0.0/24', '10.0.1.4/24'],
    () => azureSubnet('10.0.1.5/24').cidr,
    () => `${azureSubnet('10.0.1.5/24').errors.join(' ')} A subnet must start on its prefix boundary, so use ${azureSubnet('10.0.1.5/24').cidr}.`),
]
