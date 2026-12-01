import { canCreateManagementGroup, moveSubscription, planResourceMove, type AzResource, type MgNode, type MovePermissions, type MovePlan } from '../hierarchy'
import type { SimChallenge } from './types'

/**
 * Challenge rounds for the hierarchy simulator (management groups, subscription moves, resource moves).
 * Every answer and explanation comes from canCreateManagementGroup(), moveSubscription() or planResourceMove().
 */

const mg = (id: string, name: string, parent: string | null, assigned: string[] = []): MgNode => ({ id, name, kind: 'managementGroup', parent, assigned })
const sub = (id: string, name: string, parent: string, assigned: string[] = []): MgNode => ({ id, name, kind: 'subscription', parent, assigned })

const TREE: MgNode[] = [
  mg('root', 'Tenant Root Group', null),
  mg('mg-corp', 'Corp', 'root', ['Policy: Allowed locations = UAE North']),
  mg('mg-sandbox', 'Sandbox', 'root', ['Policy: Deny public IP addresses']),
  sub('sub-a', 'Sub A', 'mg-corp'),
  sub('sub-b', 'Sub B', 'root'),
  // A deep chain: L1 … L6 below the root.
  mg('l1', 'Level 1', 'root'),
  mg('l2', 'Level 2', 'l1'),
  mg('l3', 'Level 3', 'l2'),
  mg('l4', 'Level 4', 'l3'),
  mg('l5', 'Level 5', 'l4'),
  mg('l6', 'Level 6', 'l5'),
]

const ALL: MovePermissions = { ownerOnSubscription: true, writeOnTargetMg: true, writeOnCurrentParentMg: true }

const res = (over: Partial<AzResource> & { id: string; name: string; type: string }): AzResource => ({
  resourceGroup: 'rg-old', subscription: 'sub-a', location: 'uaenorth', dependsOn: [], movable: true, directRoleAssignments: 0, ...over,
})

const RESOURCES: AzResource[] = [
  res({ id: 'vm', name: 'vm-web', type: 'Microsoft.Compute/virtualMachines', dependsOn: ['nic', 'disk'], directRoleAssignments: 2 }),
  res({ id: 'nic', name: 'nic-web', type: 'Microsoft.Network/networkInterfaces' }),
  res({ id: 'disk', name: 'disk-web', type: 'Microsoft.Compute/disks' }),
  res({ id: 'legacy', name: 'legacy-app', type: 'Microsoft.ClassicCompute/domainNames', movable: false }),
  res({ id: 'st', name: 'stlogs', type: 'Microsoft.Storage/storageAccounts', resourceGroup: 'rg-other' }),
]
const TARGET = { resourceGroup: 'rg-new', subscription: 'sub-a' }

const yesNo = [
  { id: 'yes', label: 'It works' },
  { id: 'no', label: 'It is refused' },
]

function createRound(id: string, setup: string[], parentId: string): SimChallenge {
  const r = () => canCreateManagementGroup(TREE, parentId)
  return { id, kind: 'predict', setup, question: 'Can you create the new management group?', options: yesNo, answer: () => (r().ok ? 'yes' : 'no'), explain: () => r().reason }
}

function moveRound(id: string, setup: string[], subId: string, target: string, perms: MovePermissions): SimChallenge {
  const r = () => moveSubscription(TREE, subId, target, perms)
  const explain = () => {
    const result = r()
    if (!result.ok) return result.errors.join(' ')
    const parent = TREE.find((n) => n.id === TREE.find((n2) => n2.id === subId)?.parent)
    const rootNote = parent && parent.parent === null && !perms.writeOnCurrentParentMg ? ` The current parent is the root management group ("${parent.name}"), so no permission on it is checked.` : ''
    return `The move is accepted.${rootNote} Inherited assignments after the move: ${result.after.map((a) => `${a.item} (from ${a.from})`).join(', ') || 'none'}.`
  }
  return { id, kind: 'predict', setup, question: 'Does the subscription move succeed?', options: yesNo, answer: () => (r().ok ? 'yes' : 'no'), explain }
}

function planCategory(p: MovePlan): string {
  if (p.ok) return 'ok'
  if (p.errors.some((e) => e.includes('depends on'))) return 'dependency'
  if (p.errors.some((e) => e.includes('does not support'))) return 'unsupported'
  if (p.errors.some((e) => e.includes('same source'))) return 'source'
  return 'other'
}

const PLAN_OPTIONS = [
  { id: 'ok', label: 'The move is valid' },
  { id: 'dependency', label: 'Refused: a dependent resource is missing from the move' },
  { id: 'unsupported', label: 'Refused: a resource type cannot be moved' },
  { id: 'source', label: 'Refused: resources come from different source resource groups' },
]

function planRound(id: string, setup: string[], selected: string[]): SimChallenge {
  const p = () => planResourceMove(RESOURCES, selected, TARGET)
  return { id, kind: 'predict', setup, question: 'What is the result of the move validation?', options: PLAN_OPTIONS, answer: () => planCategory(p()), explain: () => (p().ok ? p().warnings.join(' ') : p().errors.join(' ')) }
}

interface PermFix { id: string; label: string; perms: MovePermissions }

function moveFix(id: string, setup: string[], subId: string, target: string, opts: PermFix[]): SimChallenge {
  const results = () => opts.map((o) => ({ o, r: moveSubscription(TREE, subId, target, o.perms) }))
  return {
    id,
    kind: 'fix',
    setup,
    question: 'Which single change lets the move succeed?',
    options: opts.map(({ id: oid, label }) => ({ id: oid, label })),
    answer: () => results().find((x) => x.r.ok)?.o.id ?? opts[0]!.id,
    explain: () => {
      const all = results()
      const win = all.find((x) => x.r.ok)
      return [win ? `"${win.o.label}" fills the only missing permission.` : 'No option works.', ...all.filter((x) => !x.r.ok).map((x) => `Not "${x.o.label}": ${x.r.errors.join(' ')}`)].join(' ')
    },
  }
}

const moveAToSandbox = () => moveSubscription(TREE, 'sub-a', 'mg-sandbox', ALL)

export const challenges: SimChallenge[] = [
  createRound('hier-create-level6', ['The chain below the Tenant Root Group is: Level 1 → Level 2 → … → Level 5.', 'You create a new management group under "Level 5".'], 'l5'),
  createRound('hier-create-level7', ['The chain below the Tenant Root Group is: Level 1 → Level 2 → … → Level 6.', 'You create a new management group under "Level 6".'], 'l6'),
  createRound('hier-create-under-sub', ['Subscription "Sub A" sits in management group "Corp".', 'You try to create a management group under "Sub A".'], 'sub-a'),
  moveRound(
    'hier-move-from-root',
    ['Subscription "Sub B" sits directly under the Tenant Root Group.', 'You are Owner of Sub B and have Management Group Contributor on "Corp".', 'You have no role on the root management group.', 'You move Sub B into "Corp".'],
    'sub-b', 'mg-corp', { ownerOnSubscription: true, writeOnTargetMg: true, writeOnCurrentParentMg: false },
  ),
  moveRound(
    'hier-move-missing-parent',
    ['Subscription "Sub A" sits in management group "Corp".', 'You are Owner of Sub A and have Management Group Contributor on "Sandbox".', 'You have no role on "Corp".', 'You move Sub A into "Sandbox".'],
    'sub-a', 'mg-sandbox', { ownerOnSubscription: true, writeOnTargetMg: true, writeOnCurrentParentMg: false },
  ),
  moveFix(
    'hier-fix-parent-write',
    ['Subscription "Sub A" sits in "Corp". You must move it to "Sandbox".', 'You are Owner of Sub A and Management Group Contributor on "Sandbox".', 'You have no role on "Corp".'],
    'sub-a', 'mg-sandbox',
    [
      { id: 'reader-sandbox', label: 'Get Reader on "Sandbox"', perms: { ownerOnSubscription: true, writeOnTargetMg: true, writeOnCurrentParentMg: false } },
      { id: 'mgc-corp', label: 'Get Management Group Contributor on "Corp"', perms: { ownerOnSubscription: true, writeOnTargetMg: true, writeOnCurrentParentMg: true } },
      { id: 'contrib-sub', label: 'Get Contributor on Sub A as well', perms: { ownerOnSubscription: true, writeOnTargetMg: true, writeOnCurrentParentMg: false } },
    ],
  ),
  moveFix(
    'hier-fix-sub-owner',
    ['Subscription "Sub B" sits under the Tenant Root Group. You must move it to "Corp".', 'You are Contributor (not Owner) on Sub B.', 'You have Management Group Contributor on "Corp".'],
    'sub-b', 'mg-corp',
    [
      { id: 'owner-sub', label: 'Get Owner on Sub B', perms: { ownerOnSubscription: true, writeOnTargetMg: true, writeOnCurrentParentMg: false } },
      { id: 'mgc-root', label: 'Get Management Group Contributor on the root', perms: { ownerOnSubscription: false, writeOnTargetMg: true, writeOnCurrentParentMg: true } },
      { id: 'owner-corp-only', label: 'Get Owner on "Corp" only', perms: { ownerOnSubscription: false, writeOnTargetMg: true, writeOnCurrentParentMg: false } },
    ],
  ),
  {
    id: 'hier-inherit-after-move',
    kind: 'predict',
    setup: ['"Corp" has the policy "Allowed locations = UAE North".', '"Sandbox" has the policy "Deny public IP addresses".', 'Subscription "Sub A" moves from "Corp" to "Sandbox". All permissions are in place.'],
    question: 'Which management group policy does Sub A inherit after the move?',
    options: [
      { id: 'corp', label: 'Only "Allowed locations = UAE North"' },
      { id: 'sandbox', label: 'Only "Deny public IP addresses"' },
      { id: 'both', label: 'Both' },
      { id: 'none', label: 'None until you re-assign them' },
    ],
    answer: () => {
      const items = moveAToSandbox().after.map((a) => a.item)
      const c = items.some((i) => i.includes('Allowed locations'))
      const s = items.some((i) => i.includes('Deny public IP'))
      return c && s ? 'both' : c ? 'corp' : s ? 'sandbox' : 'none'
    },
    explain: () => {
      const r = moveAToSandbox()
      const fmt = (xs: Array<{ from: string; item: string }>) => xs.map((x) => `${x.item} (from ${x.from})`).join(', ') || 'nothing'
      return `Before: ${fmt(r.before)}. After: ${fmt(r.after)}. Inheritance follows the new parent right away.`
    },
  },
  planRound('hier-plan-missing-dep', ['vm-web depends on nic-web and disk-web. All three are in rg-old.', 'You move only vm-web to rg-new.'], ['vm']),
  planRound('hier-plan-unsupported', ['legacy-app is a classic resource that does not support move.', 'You move legacy-app from rg-old to rg-new.'], ['legacy']),
  planRound('hier-plan-two-sources', ['nic-web is in rg-old. stlogs is in rg-other.', 'You move both to rg-new in one operation.'], ['nic', 'st']),
  {
    id: 'hier-plan-role-assignments',
    kind: 'predict',
    setup: ['vm-web depends on nic-web and disk-web. All three are in rg-old.', 'vm-web has 2 role assignments made directly on it.', 'You move all three to rg-new.'],
    question: 'What happens to the role assignments made directly on vm-web?',
    options: [
      { id: 'move', label: 'They move with the VM' },
      { id: 'recreate', label: 'They are not moved; you must re-create them' },
      { id: 'blocked', label: 'The move is refused until you remove them' },
    ],
    answer: () => {
      const p = planResourceMove(RESOURCES, ['vm', 'nic', 'disk'], TARGET)
      if (!p.ok) return 'blocked'
      return p.warnings.some((w) => w.includes('not moved')) ? 'recreate' : 'move'
    },
    explain: () => {
      const p = planResourceMove(RESOURCES, ['vm', 'nic', 'disk'], TARGET)
      return p.ok ? p.warnings.join(' ') : p.errors.join(' ')
    },
  },
]
