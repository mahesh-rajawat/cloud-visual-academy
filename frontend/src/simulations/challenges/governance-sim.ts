import {
  complianceScan, evaluateLocks, evaluatePolicy,
  type GovScope, type LockResult, type Method, type PolicyAssignment, type PolicyExemption, type PolicyResult, type ResourceLock, type ResourceState,
} from '../governance'
import type { SimChallenge } from './types'

/**
 * Challenge rounds for the governance simulator (Azure Policy and resource locks).
 * Every answer and explanation comes from evaluatePolicy(), evaluateLocks() or complianceScan().
 */

const SCOPES: GovScope[] = [
  { id: 'mg', name: 'MG Contoso', kind: 'managementGroup', parent: null },
  { id: 'sub', name: 'Sub Prod', kind: 'subscription', parent: 'mg' },
  { id: 'rg-prod', name: 'rg-prod', kind: 'resourceGroup', parent: 'sub', tags: { costCenter: 'CC-100' } },
  { id: 'rg-sandbox', name: 'rg-sandbox', kind: 'resourceGroup', parent: 'sub', tags: {} },
  { id: 'vm1', name: 'vm1', kind: 'resource', parent: 'rg-prod' },
  { id: 'st1', name: 'st1', kind: 'resource', parent: 'rg-prod' },
]

const vm = (over: Partial<ResourceState> = {}): ResourceState => ({ type: 'Microsoft.Compute/virtualMachines', name: 'vm2', location: 'westeurope', tags: {}, vmSize: 'Standard_B2s', ...over })
const assign = (over: Partial<PolicyAssignment> & { id: string; definitionId: string; scopeId: string }): PolicyAssignment => ({ notScopes: [], params: [], enforcement: 'Default', ...over })
const allowedLoc = (over: Partial<PolicyAssignment> = {}) => assign({ id: 'loc', definitionId: 'allowed-locations', scopeId: 'mg', params: ['westeurope'], ...over })

interface Op {
  method: Method
  /** Scope the request targets (for locks). */
  target: string
  /** Resource group the resource lives in (for policy). */
  rg: string
  resource: ResourceState
  assignments?: PolicyAssignment[]
  exemptions?: PolicyExemption[]
  locks?: ResourceLock[]
}

interface Outcome { lock: LockResult; policy: PolicyResult }

function run(o: Op): Outcome {
  return {
    lock: evaluateLocks(SCOPES, o.target, o.method, o.locks ?? []),
    policy: evaluatePolicy({ scopes: SCOPES, method: o.method, resourceGroupId: o.rg, resource: o.resource, assignments: o.assignments ?? [], exemptions: o.exemptions ?? [] }),
  }
}

/** Locks are checked as well as policy; either can stop the request. */
function category(r: Outcome): string {
  if (r.lock.blocked) return 'lock'
  if (!r.policy.allowed) return 'denied'
  if (r.policy.events.some((e) => e.outcome === 'modified')) return 'modified'
  if (r.policy.events.some((e) => e.outcome === 'audited' || e.outcome === 'not-enforced')) return 'flagged'
  return 'ok'
}

function explainOutcome(r: Outcome): string {
  if (r.lock.blocked) return r.lock.reason
  const events = r.policy.events.map((e) => `${e.definition.name}: ${e.detail}`)
  return [r.policy.reason, ...events].join(' ')
}

const OPTIONS = [
  { id: 'ok', label: 'It succeeds with no policy finding' },
  { id: 'modified', label: 'It succeeds, and policy changes the request first' },
  { id: 'flagged', label: 'It succeeds, but the resource is reported non-compliant' },
  { id: 'denied', label: 'Policy denies it (RequestDisallowedByPolicy)' },
  { id: 'lock', label: 'A resource lock blocks it' },
]

function predict(id: string, setup: string[], question: string, op: Op): SimChallenge {
  return { id, kind: 'predict', setup, question, options: OPTIONS, answer: () => category(run(op)), explain: () => explainOutcome(run(op)) }
}

interface FixOption { id: string; label: string; change: (o: Op) => Op }

function fix(id: string, setup: string[], question: string, base: Op, opts: FixOption[]): SimChallenge {
  const works = (r: Outcome) => !r.lock.blocked && r.policy.allowed
  const results = () => opts.map((o) => ({ o, r: run(o.change(base)) }))
  return {
    id,
    kind: 'fix',
    setup,
    question,
    options: opts.map(({ id: oid, label }) => ({ id: oid, label })),
    answer: () => results().find((x) => works(x.r))?.o.id ?? opts[0]!.id,
    explain: () => {
      const all = results()
      const win = all.find((x) => works(x.r))
      const lose = all.filter((x) => !works(x.r)).map((x) => `Not "${x.o.label}": ${x.r.lock.blocked ? x.r.lock.reason : x.r.policy.reason}`)
      return [win ? `"${win.o.label}" works. ${win.r.policy.reason}` : 'No option works.', ...lose].join(' ')
    },
  }
}

// Remediation round: an existing resource and a new Modify assignment.
const existing = [{ resourceGroupId: 'rg-prod', resource: { type: 'Microsoft.Compute/virtualMachines', name: 'vm1', location: 'westeurope', tags: {} } as ResourceState }]
const inheritTag = assign({ id: 'inh', definitionId: 'inherit-tag', scopeId: 'sub', params: ['costCenter'] })
const scanExisting = () => complianceScan({ scopes: SCOPES, resources: existing, assignments: [inheritTag], exemptions: [] })[0]!.results[0]!

export const challenges: SimChallenge[] = [
  predict(
    'gov-location-deny',
    ['Policy "Allowed locations" (effect Deny) is assigned at management group "MG Contoso". Allowed: westeurope.', 'You create a VM in eastus in resource group rg-prod (in Sub Prod, under MG Contoso).'],
    'What happens?',
    { method: 'PUT', target: 'rg-prod', rg: 'rg-prod', resource: vm({ location: 'eastus' }), assignments: [allowedLoc()] },
  ),
  predict(
    'gov-location-notscope',
    ['Policy "Allowed locations" (Deny) is assigned at "MG Contoso". Allowed: westeurope.', 'rg-sandbox is in the assignment\'s excluded scopes (notScopes).', 'You create a VM in eastus in rg-sandbox.'],
    'What happens?',
    { method: 'PUT', target: 'rg-sandbox', rg: 'rg-sandbox', resource: vm({ location: 'eastus' }), assignments: [allowedLoc({ notScopes: ['rg-sandbox'] })] },
  ),
  predict(
    'gov-donotenforce',
    ['Policy "Allowed locations" (Deny) is assigned at "MG Contoso". Allowed: westeurope.', 'The assignment\'s enforcement mode is DoNotEnforce.', 'You create a VM in eastus in rg-prod.'],
    'What happens?',
    { method: 'PUT', target: 'rg-prod', rg: 'rg-prod', resource: vm({ location: 'eastus' }), assignments: [allowedLoc({ enforcement: 'DoNotEnforce' })] },
  ),
  predict(
    'gov-modify-before-deny',
    ['Policy A, "Require a tag" (Deny), needs tag costCenter. Assigned at Sub Prod.', 'Policy B, "Inherit a tag from the resource group" (Modify), copies costCenter. Assigned at Sub Prod.', 'rg-prod has the tag costCenter = CC-100.', 'You create a VM with no tags in rg-prod.'],
    'What happens?',
    {
      method: 'PUT', target: 'rg-prod', rg: 'rg-prod', resource: vm(),
      assignments: [assign({ id: 'req', definitionId: 'require-tag', scopeId: 'sub', params: ['costCenter'] }), assign({ id: 'inh', definitionId: 'inherit-tag', scopeId: 'sub', params: ['costCenter'] })],
    },
  ),
  predict(
    'gov-modify-no-source-tag',
    ['Policy A, "Require a tag" (Deny), needs tag costCenter. Assigned at Sub Prod.', 'Policy B, "Inherit a tag from the resource group" (Modify), copies costCenter. Assigned at Sub Prod.', 'rg-sandbox has NO tags.', 'You create a VM with no tags in rg-sandbox.'],
    'What happens?',
    {
      method: 'PUT', target: 'rg-sandbox', rg: 'rg-sandbox', resource: vm(),
      assignments: [assign({ id: 'req', definitionId: 'require-tag', scopeId: 'sub', params: ['costCenter'] }), assign({ id: 'inh', definitionId: 'inherit-tag', scopeId: 'sub', params: ['costCenter'] })],
    },
  ),
  predict(
    'gov-delete-not-evaluated',
    ['Policy "Allowed locations" (Deny) is assigned at "MG Contoso". Allowed: westeurope.', 'An old VM in eastus already exists in rg-prod.', 'No locks exist.', 'You delete that VM.'],
    'What happens?',
    { method: 'DELETE', target: 'vm1', rg: 'rg-prod', resource: vm({ name: 'vm1', location: 'eastus' }), assignments: [allowedLoc()] },
  ),
  {
    id: 'gov-remediation',
    kind: 'predict',
    setup: ['vm1 already exists in rg-prod with no tags.', 'rg-prod has the tag costCenter = CC-100.', 'You now assign "Inherit a tag from the resource group" (Modify) for costCenter at Sub Prod.'],
    question: 'What happens to vm1?',
    options: [
      { id: 'auto', label: 'The tag is added to vm1 at once' },
      { id: 'remediate', label: 'vm1 is reported non-compliant; a remediation task can add the tag' },
      { id: 'deleted', label: 'vm1 is deleted' },
      { id: 'nothing', label: 'Nothing; existing resources are not checked' },
    ],
    answer: () => {
      const r = scanExisting()
      return r.state === 'non-compliant' && r.remediable ? 'remediate' : 'nothing'
    },
    explain: () => {
      const r = scanExisting()
      return `The compliance scan reports vm1 as ${r.state} for "${r.definition}" (effect ${r.effect}). A new assignment never changes existing resources by itself.${r.remediable ? ' Because the effect is Modify, a remediation task can fix it.' : ''}`
    },
  },
  predict(
    'gov-cannotdelete-start',
    ['A CanNotDelete lock is on resource group rg-prod.', 'vm1 is in rg-prod.', 'You start vm1 (a POST action).'],
    'What happens?',
    { method: 'POST', target: 'vm1', rg: 'rg-prod', resource: vm({ name: 'vm1' }), locks: [{ id: 'l1', scopeId: 'rg-prod', level: 'CanNotDelete' }] },
  ),
  predict(
    'gov-readonly-listkeys',
    ['A ReadOnly lock is on resource group rg-prod.', 'Storage account st1 is in rg-prod.', 'You list the storage account keys of st1 (a POST action).'],
    'What happens?',
    { method: 'POST', target: 'st1', rg: 'rg-prod', resource: { type: 'Microsoft.Storage/storageAccounts', name: 'st1', location: 'westeurope', tags: {} }, locks: [{ id: 'l1', scopeId: 'rg-prod', level: 'ReadOnly' }] },
  ),
  predict(
    'gov-child-lock-rg-delete',
    ['A CanNotDelete lock is on vm1 only.', 'vm1 is in rg-prod. You are Owner of the subscription.', 'You delete the whole resource group rg-prod.'],
    'What happens?',
    { method: 'DELETE', target: 'rg-prod', rg: 'rg-prod', resource: vm({ name: 'vm1' }), locks: [{ id: 'l1', scopeId: 'vm1', level: 'CanNotDelete' }] },
  ),
  fix(
    'gov-fix-eastus',
    ['Policy "Allowed locations" (Deny) is assigned at "MG Contoso". Allowed: westeurope.', 'A team must create one VM in eastus in rg-prod.', 'Other resource groups must stay restricted.'],
    'Which single change lets the VM deploy?',
    { method: 'PUT', target: 'rg-prod', rg: 'rg-prod', resource: vm({ location: 'eastus' }), assignments: [allowedLoc()] },
    [
      { id: 'ex-sandbox', label: 'Add an exemption for the assignment on rg-sandbox', change: (o) => ({ ...o, exemptions: [{ id: 'e', assignmentId: 'loc', scopeId: 'rg-sandbox', category: 'Waiver' }] }) },
      { id: 'ex-prod', label: 'Add an exemption for the assignment on rg-prod', change: (o) => ({ ...o, exemptions: [{ id: 'e', assignmentId: 'loc', scopeId: 'rg-prod', category: 'Waiver' }] }) },
      { id: 'audit', label: 'Also assign the Audit tag policy on rg-prod', change: (o) => ({ ...o, assignments: [...(o.assignments ?? []), assign({ id: 'aud', definitionId: 'audit-tag', scopeId: 'rg-prod', params: ['environment'] })] }) },
      { id: 'lock', label: 'Put a CanNotDelete lock on rg-prod', change: (o) => ({ ...o, locks: [{ id: 'l', scopeId: 'rg-prod', level: 'CanNotDelete' }] }) },
    ],
  ),
  fix(
    'gov-fix-readonly-tag',
    ['A ReadOnly lock is on resource group rg-prod. Policy "Require a tag" (Deny) for costCenter is assigned at Sub Prod.', 'You are Owner. You must update vm1 to add the tag costCenter (a PUT).', 'The team still wants protection against deletion.'],
    'Which single change lets the update succeed?',
    {
      method: 'PUT', target: 'vm1', rg: 'rg-prod', resource: vm({ name: 'vm1', tags: { costCenter: 'CC-100' } }),
      assignments: [assign({ id: 'req', definitionId: 'require-tag', scopeId: 'sub', params: ['costCenter'] })],
      locks: [{ id: 'l1', scopeId: 'rg-prod', level: 'ReadOnly' }],
    },
    [
      { id: 'exempt', label: 'Add a policy exemption on rg-prod', change: (o) => ({ ...o, exemptions: [{ id: 'e', assignmentId: 'req', scopeId: 'rg-prod', category: 'Mitigated' }] }) },
      { id: 'donotenforce', label: 'Set the policy to DoNotEnforce', change: (o) => ({ ...o, assignments: (o.assignments ?? []).map((a) => ({ ...a, enforcement: 'DoNotEnforce' as const })) }) },
      { id: 'cannotdelete', label: 'Change the lock to CanNotDelete', change: (o) => ({ ...o, locks: (o.locks ?? []).map((l) => ({ ...l, level: 'CanNotDelete' as const })) }) },
      { id: 'second-lock', label: 'Add a CanNotDelete lock on vm1 too', change: (o) => ({ ...o, locks: [...(o.locks ?? []), { id: 'l2', scopeId: 'vm1', level: 'CanNotDelete' as const }] }) },
    ],
  ),
]
