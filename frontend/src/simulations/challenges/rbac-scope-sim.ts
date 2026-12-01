import { checkAccess, type AccessCheck, type DenyAssignment, type Principal, type RoleAssignment, type Scope } from '../rbac'
import type { SimChallenge } from './types'

/**
 * Challenge rounds for the RBAC scope simulator. Every answer and explanation comes from checkAccess().
 */

const SCOPES: Scope[] = [
  { id: 'mg', name: 'MG Contoso', kind: 'managementGroup', parent: null },
  { id: 'sub', name: 'Sub Prod', kind: 'subscription', parent: 'mg' },
  { id: 'rg-app', name: 'rg-app', kind: 'resourceGroup', parent: 'sub' },
  { id: 'rg-data', name: 'rg-data', kind: 'resourceGroup', parent: 'sub' },
  { id: 'vm1', name: 'vm1', kind: 'resource', parent: 'rg-app' },
]

const PRINCIPALS: Principal[] = [
  { id: 'alice', name: 'Alice', kind: 'user', memberOf: ['ops'] },
  { id: 'bob', name: 'Bob', kind: 'user', memberOf: [] },
  { id: 'ops', name: 'Ops team', kind: 'group', memberOf: [] },
]

const OP = {
  start: 'Microsoft.Compute/virtualMachines/start/action',
  vmWrite: 'Microsoft.Compute/virtualMachines/write',
  vmDelete: 'Microsoft.Compute/virtualMachines/delete',
  roleWrite: 'Microsoft.Authorization/roleAssignments/write',
  rgRead: 'Microsoft.Resources/subscriptions/resourceGroups/read',
  vnetWrite: 'Microsoft.Network/virtualNetworks/write',
}

interface Setup {
  principalId: string
  scopeId: string
  operation: string
  assignments: RoleAssignment[]
  deny?: DenyAssignment[]
}

const ra = (id: string, principalId: string, role: string, scopeId: string): RoleAssignment => ({ id, principalId, role, scopeId })

function run(s: Setup): AccessCheck {
  return checkAccess({ scopes: SCOPES, principals: PRINCIPALS, assignments: s.assignments, denyAssignments: s.deny, principalId: s.principalId, scopeId: s.scopeId, operation: s.operation })
}

/** Turns the engine result into one of the predict options. */
function outcome(r: AccessCheck): string {
  if (r.allowed) return 'allowed'
  if (r.deniedBy) return 'deny'
  if (r.matchingAssignments.length === 0) return 'none'
  return r.reason.includes('NotActions') ? 'notactions' : 'role-lacks'
}

const PREDICT_OPTIONS = [
  { id: 'allowed', label: 'Allowed' },
  { id: 'role-lacks', label: 'Blocked: the role does not include this operation' },
  { id: 'notactions', label: 'Blocked: the role excludes it with NotActions' },
  { id: 'none', label: 'Blocked: no role assignment applies at this scope' },
  { id: 'deny', label: 'Blocked: a deny assignment wins' },
]

function predict(id: string, setup: string[], question: string, s: Setup): SimChallenge {
  return { id, kind: 'predict', setup, question, options: PREDICT_OPTIONS, answer: () => outcome(run(s)), explain: () => run(s).reason }
}

interface FixOption { id: string; label: string; change: (s: Setup) => Setup }

/** Fix rounds: the answer is the single option whose changed setup the engine allows. */
function fix(id: string, setup: string[], question: string, base: Setup, opts: FixOption[]): SimChallenge {
  const results = () => opts.map((o) => ({ o, r: run(o.change(base)) }))
  return {
    id,
    kind: 'fix',
    setup,
    question,
    options: opts.map(({ id: oid, label }) => ({ id: oid, label })),
    answer: () => results().find((x) => x.r.allowed)?.o.id ?? opts[0]!.id,
    explain: () => {
      const all = results()
      const win = all.find((x) => x.r.allowed)
      const lose = all.filter((x) => !x.r.allowed).map((x) => `"${x.o.label}": ${x.r.reason}`)
      return [win ? `With "${win.o.label}": ${win.r.reason}` : 'No option works.', ...lose.map((l) => `Not this: ${l}`)].join(' ')
    },
  }
}

const add = (...extra: RoleAssignment[]) => (s: Setup): Setup => ({ ...s, assignments: [...s.assignments, ...extra] })

export const challenges: SimChallenge[] = [
  predict(
    'rbac-reader-start',
    ['Alice has the Reader role at subscription "Sub Prod".', 'vm1 is in resource group rg-app, inside Sub Prod.', 'Alice tries to start vm1.'],
    'What happens?',
    { principalId: 'alice', scopeId: 'vm1', operation: OP.start, assignments: [ra('r1', 'alice', 'Reader', 'sub')] },
  ),
  predict(
    'rbac-group-inherit',
    ['The group "Ops team" has Contributor on resource group rg-app.', 'Alice is a member of Ops team. She has no direct roles.', 'Alice tries to change the size of vm1 (a write on vm1).'],
    'What happens?',
    { principalId: 'alice', scopeId: 'vm1', operation: OP.vmWrite, assignments: [ra('r1', 'ops', 'Contributor', 'rg-app')] },
  ),
  predict(
    'rbac-contributor-roles',
    ['Alice has Contributor at subscription "Sub Prod".', 'She tries to create a role assignment (give Bob a role) on rg-app.'],
    'What happens?',
    { principalId: 'alice', scopeId: 'rg-app', operation: OP.roleWrite, assignments: [ra('r1', 'alice', 'Contributor', 'sub')] },
  ),
  predict(
    'rbac-notactions-not-deny',
    ['Alice has Contributor at subscription "Sub Prod".', 'Alice also has User Access Administrator at management group "MG Contoso".', 'She tries to create a role assignment on rg-app.'],
    'What happens?',
    { principalId: 'alice', scopeId: 'rg-app', operation: OP.roleWrite, assignments: [ra('r1', 'alice', 'Contributor', 'sub'), ra('r2', 'alice', 'User Access Administrator', 'mg')] },
  ),
  predict(
    'rbac-sibling-rg',
    ['Bob has Contributor on resource group rg-data.', 'vm1 is in a different resource group, rg-app.', 'Bob tries to start vm1.'],
    'What happens?',
    { principalId: 'bob', scopeId: 'vm1', operation: OP.start, assignments: [ra('r1', 'bob', 'Contributor', 'rg-data')] },
  ),
  predict(
    'rbac-no-upward',
    ['Bob has Owner on the resource vm1 only.', 'Bob tries to read the resource group rg-app that contains vm1.'],
    'What happens?',
    { principalId: 'bob', scopeId: 'rg-app', operation: OP.rgRead, assignments: [ra('r1', 'bob', 'Owner', 'vm1')] },
  ),
  predict(
    'rbac-vmc-vnet',
    ['Bob has Virtual Machine Contributor on rg-app.', 'He tries to create a new virtual network in rg-app.'],
    'What happens?',
    { principalId: 'bob', scopeId: 'rg-app', operation: OP.vnetWrite, assignments: [ra('r1', 'bob', 'Virtual Machine Contributor', 'rg-app')] },
  ),
  predict(
    'rbac-deny-owner',
    ['Alice has Owner at subscription "Sub Prod".', 'A deployment stack created a deny assignment on rg-app that blocks virtual machine delete for everyone.', 'Alice tries to delete vm1.'],
    'What happens?',
    {
      principalId: 'alice', scopeId: 'vm1', operation: OP.vmDelete, assignments: [ra('r1', 'alice', 'Owner', 'sub')],
      deny: [{ id: 'd1', actions: [OP.vmDelete], scopeId: 'rg-app', excludedPrincipalIds: [], source: 'deployment stack' }],
    },
  ),
  predict(
    'rbac-deny-excluded',
    ['Alice has Owner at subscription "Sub Prod".', 'A deployment stack deny assignment on rg-app blocks virtual machine delete.', 'The group "Ops team" is in the deny assignment\'s excluded principals. Alice is in Ops team.', 'Alice tries to delete vm1.'],
    'What happens?',
    {
      principalId: 'alice', scopeId: 'vm1', operation: OP.vmDelete, assignments: [ra('r1', 'alice', 'Owner', 'sub')],
      deny: [{ id: 'd1', actions: [OP.vmDelete], scopeId: 'rg-app', excludedPrincipalIds: ['ops'], source: 'deployment stack' }],
    },
  ),
  fix(
    'rbac-fix-start',
    ['Bob has Reader at subscription "Sub Prod".', 'Bob must be able to start vm1 (in rg-app).', 'Give him as little extra access as possible.'],
    'Which single change lets Bob start vm1?',
    { principalId: 'bob', scopeId: 'vm1', operation: OP.start, assignments: [ra('r1', 'bob', 'Reader', 'sub')] },
    [
      { id: 'vmc-rg-data', label: 'Virtual Machine Contributor on rg-data', change: add(ra('x', 'bob', 'Virtual Machine Contributor', 'rg-data')) },
      { id: 'vmc-rg-app', label: 'Virtual Machine Contributor on rg-app', change: add(ra('x', 'bob', 'Virtual Machine Contributor', 'rg-app')) },
      { id: 'reader-mg', label: 'Reader on management group "MG Contoso"', change: add(ra('x', 'bob', 'Reader', 'mg')) },
      { id: 'uaa-sub', label: 'User Access Administrator on Sub Prod', change: add(ra('x', 'bob', 'User Access Administrator', 'sub')) },
    ],
  ),
  fix(
    'rbac-fix-role-assign',
    ['Alice has Contributor at subscription "Sub Prod".', 'She must create role assignments on rg-app.'],
    'Which single change makes it work?',
    { principalId: 'alice', scopeId: 'rg-app', operation: OP.roleWrite, assignments: [ra('r1', 'alice', 'Contributor', 'sub')] },
    [
      { id: 'contrib-mg', label: 'Contributor on management group "MG Contoso"', change: add(ra('x', 'alice', 'Contributor', 'mg')) },
      { id: 'uaa-rg', label: 'User Access Administrator on rg-app', change: add(ra('x', 'alice', 'User Access Administrator', 'rg-app')) },
      { id: 'vmc-sub', label: 'Virtual Machine Contributor on Sub Prod', change: add(ra('x', 'alice', 'Virtual Machine Contributor', 'sub')) },
      { id: 'uaa-data', label: 'User Access Administrator on rg-data', change: add(ra('x', 'alice', 'User Access Administrator', 'rg-data')) },
    ],
  ),
  fix(
    'rbac-fix-deny',
    ['Alice has Owner at subscription "Sub Prod".', 'A deployment stack deny assignment on rg-app blocks virtual machine delete. No one is excluded.', 'Alice must delete vm1.'],
    'Which single change makes it work?',
    {
      principalId: 'alice', scopeId: 'vm1', operation: OP.vmDelete, assignments: [ra('r1', 'alice', 'Owner', 'sub')],
      deny: [{ id: 'd1', actions: [OP.vmDelete], scopeId: 'rg-app', excludedPrincipalIds: [], source: 'deployment stack' }],
    },
    [
      { id: 'owner-mg', label: 'Also give Alice Owner on "MG Contoso"', change: add(ra('x', 'alice', 'Owner', 'mg')) },
      { id: 'owner-vm', label: 'Also give Alice Owner directly on vm1', change: add(ra('x', 'alice', 'Owner', 'vm1')) },
      {
        id: 'exclude',
        label: 'Add Alice to the stack\'s excluded principals',
        change: (s) => ({ ...s, deny: (s.deny ?? []).map((d) => ({ ...d, excludedPrincipalIds: [...d.excludedPrincipalIds, 'alice'] })) }),
      },
      { id: 'uaa-rg', label: 'Also give Alice User Access Administrator on rg-app', change: add(ra('x', 'alice', 'User Access Administrator', 'rg-app')) },
    ],
  ),
]
