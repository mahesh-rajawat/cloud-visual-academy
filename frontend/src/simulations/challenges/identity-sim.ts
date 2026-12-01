import {
  addMember, canResetPassword, computeLicenses, inviteGuest, matchesRule, parseRule, resolveMembers,
  type CollaborationSettings, type EntraGroup, type EntraUser, type SsprPolicy,
} from '../identity'
import type { SimChallenge } from './types'

/**
 * Challenge rounds for the Microsoft Entra ID simulator (dynamic groups, licences, B2B guests, SSPR).
 * Every answer and explanation comes from the engine in ../identity.
 */

const user = (over: Partial<EntraUser> & { id: string }): EntraUser => ({
  upn: `${over.id}@contoso.com`, displayName: over.id, department: 'Sales', country: 'AE', userType: 'Member', usageLocation: 'AE',
  source: 'cloud', isAdmin: false, methods: [], directLicenses: [], ...over,
})
const group = (over: Partial<EntraGroup> & { id: string; name: string }): EntraGroup => ({ type: 'Security', membership: 'Assigned', members: [], licenses: [], ...over })

// ------------------------------------------------------------ dynamic groups
function ruleRound(id: string, setup: string[], rule: string, u: EntraUser): SimChallenge {
  const check = () => {
    const p = parseRule(rule)
    return p.ok ? { ok: true as const, member: matchesRule(p, u) } : { ok: false as const, error: p.error }
  }
  return {
    id,
    kind: 'predict',
    setup: [...setup, `Rule: ${rule}`],
    question: `Is ${u.displayName} a member of the dynamic group?`,
    options: [
      { id: 'yes', label: 'Yes' },
      { id: 'no', label: 'No' },
      { id: 'invalid', label: 'The rule is invalid' },
    ],
    answer: () => { const c = check(); return !c.ok ? 'invalid' : c.member ? 'yes' : 'no' },
    explain: () => {
      const c = check()
      if (!c.ok) return c.error
      return `${u.displayName} (department "${u.department}", country "${u.country}") ${c.member ? 'matches' : 'does not match'} the rule. -and is evaluated before -or, and text comparisons ignore upper and lower case.`
    },
  }
}

// ------------------------------------------------------------ licences
const licenceOf = (users: EntraUser[], groups: EntraGroup[], available: Record<string, number>, uid: string) =>
  computeLicenses(users, groups, available, 'AE').filter((l) => l.userId === uid)

function licenceCategory(states: ReturnType<typeof licenceOf>): string {
  if (states.some((s) => s.state === 'active')) return 'active'
  if (states.some((s) => s.error === 'MissingUsageLocation')) return 'usage'
  if (states.some((s) => s.error === 'CountViolation')) return 'count'
  return 'none'
}

function describeLicences(states: ReturnType<typeof licenceOf>, name: string): string {
  if (!states.length) return `${name} gets no licence: licences flow only to direct members of the licensed group, not to members of nested groups.`
  return states.map((s) => `${name}: ${s.sku} from ${s.source} is ${s.state}${s.error ? ` (${s.error})` : ''}, usage location ${s.effectiveUsageLocation ?? 'not set'}.`).join(' ')
}

const LICENCE_OPTIONS = [
  { id: 'active', label: 'The licence is active' },
  { id: 'usage', label: 'Error: usage location missing' },
  { id: 'count', label: 'Error: not enough licences (CountViolation)' },
  { id: 'none', label: 'No licence is assigned at all' },
]

function licenceRound(id: string, setup: string[], users: EntraUser[], groups: EntraGroup[], available: Record<string, number>, uid: string): SimChallenge {
  const states = () => licenceOf(users, groups, available, uid)
  const name = users.find((u) => u.id === uid)!.displayName
  return { id, kind: 'predict', setup, question: `What is ${name}'s licence state?`, options: LICENCE_OPTIONS, answer: () => licenceCategory(states()), explain: () => describeLicences(states(), name) }
}

// ------------------------------------------------------------ B2B
const MEMBER_INVITER = { isAdmin: false, isGuestInviter: false, userType: 'Member' as const }

// ------------------------------------------------------------ SSPR
const POLICY: SsprPolicy = { enabledFor: 'All', selectedGroupId: null, methodsRequired: 2, allowedMethods: ['Authenticator app', 'Mobile phone', 'Email', 'Security questions'], writeback: false }

function ssprRound(id: string, setup: string[], u: EntraUser, p: SsprPolicy, groups: EntraGroup[] = []): SimChallenge {
  const r = () => canResetPassword(u, p, resolveMembers(groups, [u]))
  return {
    id,
    kind: 'predict',
    setup,
    question: `Can ${u.displayName} reset their own password?`,
    options: [
      { id: 'yes', label: 'Yes' },
      { id: 'no', label: 'No' },
    ],
    answer: () => (r().ok ? 'yes' : 'no'),
    explain: () => (r().ok ? `Yes. ${u.isAdmin ? 'The administrator policy is met.' : 'The user is in scope and has enough allowed methods registered.'}` : r().reasons.join(' ')),
  }
}

interface FixOption<T> { id: string; label: string; value: T }

function fixRound<T>(id: string, setup: string[], question: string, opts: FixOption<T>[], works: (v: T) => { ok: boolean; why: string }): SimChallenge {
  return {
    id,
    kind: 'fix',
    setup,
    question,
    options: opts.map(({ id: oid, label }) => ({ id: oid, label })),
    answer: () => opts.find((o) => works(o.value).ok)?.id ?? opts[0]!.id,
    explain: () => opts.map((o) => { const w = works(o.value); return `${w.ok ? 'Works' : 'Fails'}: "${o.label}". ${w.why}` }).join(' '),
  }
}

// Fixtures
const fatima = user({ id: 'fatima', displayName: 'Fatima', usageLocation: null, directLicenses: ['E3'] })
const omar = user({ id: 'omar', displayName: 'Omar', usageLocation: null })
const sara = user({ id: 'sara', displayName: 'Sara', department: 'Sales' })
const team = ['a', 'b', 'c'].map((x) => user({ id: x, displayName: `User ${x.toUpperCase()}` }))
const synced = user({ id: 'lina', displayName: 'Lina', source: 'synced', methods: ['Authenticator app', 'Mobile phone'] })
const admin = user({ id: 'admin', displayName: 'Admin Ali', isAdmin: true, methods: ['Mobile phone', 'Security questions'] })
const salesSspr = group({ id: 'g-sspr', name: 'SSPR users', membership: 'Dynamic', rule: 'user.department -eq "Sales"' })
const sspruser = user({ id: 'noor', displayName: 'Noor', department: 'Sales', methods: ['Email'] })

export const challenges: SimChallenge[] = [
  ruleRound(
    'id-rule-precedence',
    ['Sara works in department "Sales". Her country is "IN".'],
    'user.department -eq "Sales" -or user.department -eq "Marketing" -and user.country -eq "AE"',
    user({ id: 'sara2', displayName: 'Sara', department: 'Sales', country: 'IN' }),
  ),
  ruleRound(
    'id-rule-case',
    ['Ravi works in department "Sales" (capital S).'],
    'user.department -eq "sales"',
    user({ id: 'ravi', displayName: 'Ravi', department: 'Sales' }),
  ),
  {
    id: 'id-dynamic-add',
    kind: 'predict',
    setup: ['Group "All Sales" is a dynamic security group with rule: user.department -eq "Sales".', 'Omar works in Engineering.', 'An admin tries to add Omar to "All Sales" by hand.'],
    question: 'What happens?',
    options: [
      { id: 'added', label: 'Omar is added' },
      { id: 'refused', label: 'Refused: members of a dynamic group come only from the rule' },
    ],
    answer: () => (addMember(group({ id: 'g', name: 'All Sales', membership: 'Dynamic', rule: 'user.department -eq "Sales"' }), 'omar').ok ? 'added' : 'refused'),
    explain: () => addMember(group({ id: 'g', name: 'All Sales', membership: 'Dynamic', rule: 'user.department -eq "Sales"' }), 'omar').error ?? 'Omar was added.',
  },
  licenceRound(
    'id-lic-group-no-location',
    ['Omar has no usage location set. The tenant country is AE (United Arab Emirates).', 'Group "E3 users" (assigned membership) has the E3 licence. Omar is a direct member.', '10 E3 licences are free.'],
    [omar], [group({ id: 'g-e3', name: 'E3 users', members: ['omar'], licenses: ['E3'] })], { E3: 10 }, 'omar',
  ),
  licenceRound(
    'id-lic-nested',
    ['Group "E3 users" has the E3 licence. Its only member is the group "Sales team".', 'Sara is a member of "Sales team" only.', '10 E3 licences are free.'],
    [sara], [group({ id: 'g-e3', name: 'E3 users', members: ['g-sales'], licenses: ['E3'] }), group({ id: 'g-sales', name: 'Sales team', members: ['sara'] })], { E3: 10 }, 'sara',
  ),
  licenceRound(
    'id-lic-count',
    ['Group "E3 users" has the E3 licence. Members: User A, User B, User C (in that order).', 'Only 2 E3 licences are free.'],
    team, [group({ id: 'g-e3', name: 'E3 users', members: ['a', 'b', 'c'], licenses: ['E3'] })], { E3: 2 }, 'c',
  ),
  fixRound(
    'id-fix-usage-location',
    ['Fatima has no usage location. She has a direct E3 licence that shows an error.', '10 E3 licences are free.'],
    'Which single change fixes her licence?',
    [
      { id: 'more', label: 'Buy 10 more E3 licences', value: { users: [fatima], available: { E3: 20 } } },
      { id: 'location', label: 'Set her usage location to AE', value: { users: [{ ...fatima, usageLocation: 'AE' }], available: { E3: 10 } } },
      { id: 'country', label: 'Set her country (office address) to AE', value: { users: [{ ...fatima, country: 'AE' }], available: { E3: 10 } } },
    ],
    (v) => {
      const s = computeLicenses(v.users, [], v.available, 'AE').filter((l) => l.userId === 'fatima')
      return { ok: licenceCategory(s) === 'active', why: describeLicences(s, 'Fatima') }
    },
  ),
  {
    id: 'id-b2b-allowlist',
    kind: 'predict',
    setup: ['Collaboration restrictions: allow invitations only to fabrikam.com.', 'Guest invite setting: member users can invite.', 'Sara (a member) invites ali@contoso.org.'],
    question: 'What happens?',
    options: [
      { id: 'sent', label: 'Invitation sent; Ali becomes a Guest user' },
      { id: 'blocked', label: 'Blocked by the domain list' },
      { id: 'no-right', label: 'Blocked: Sara is not allowed to invite' },
    ],
    answer: () => {
      const r = inviteGuest('ali@contoso.org', MEMBER_INVITER, { whoCanInvite: 'members', restriction: 'allow', domains: ['fabrikam.com'] }, 'contoso.onmicrosoft.com')
      return r.ok ? 'sent' : r.reason.includes('list') ? 'blocked' : 'no-right'
    },
    explain: () => inviteGuest('ali@contoso.org', MEMBER_INVITER, { whoCanInvite: 'members', restriction: 'allow', domains: ['fabrikam.com'] }, 'contoso.onmicrosoft.com').reason,
  },
  fixRound<{ inviter: typeof MEMBER_INVITER | { isAdmin: boolean; isGuestInviter: boolean; userType: 'Member' | 'Guest' }; s: CollaborationSettings }>(
    'id-fix-guest-inviter',
    ['Guest invite setting: only users in specific admin roles can invite.', 'Collaboration restrictions: allow invitations to any domain.', 'Sara is a normal member user. She must invite partner@fabrikam.com.', 'Keep the invite setting as it is.'],
    'Which single change lets Sara send the invitation?',
    [
      { id: 'domain', label: 'Add fabrikam.com to an allow list', value: { inviter: MEMBER_INVITER, s: { whoCanInvite: 'adminsAndGuestInviters', restriction: 'allow', domains: ['fabrikam.com'] } } },
      { id: 'role', label: 'Give Sara the Guest Inviter role', value: { inviter: { ...MEMBER_INVITER, isGuestInviter: true }, s: { whoCanInvite: 'adminsAndGuestInviters', restriction: 'any', domains: [] } } },
      { id: 'guest', label: 'Change Sara\'s user type to Guest', value: { inviter: { ...MEMBER_INVITER, userType: 'Guest' as const }, s: { whoCanInvite: 'adminsAndGuestInviters', restriction: 'any', domains: [] } } },
    ],
    (v) => {
      const r = inviteGuest('partner@fabrikam.com', v.inviter, v.s, 'contoso.onmicrosoft.com')
      return { ok: r.ok, why: r.ok ? `${r.reason} Guest UPN: ${r.upn}.` : r.reason }
    },
  ),
  ssprRound(
    'id-sspr-admin',
    ['Admin Ali is a Global Administrator.', 'User SSPR policy: None (off for users).', 'Ali registered: Mobile phone and Security questions. He is a cloud-only account.'],
    admin, { ...POLICY, enabledFor: 'None' },
  ),
  ssprRound(
    'id-sspr-dynamic-scope',
    ['SSPR is enabled for the Selected group "SSPR users".', '"SSPR users" is a dynamic group with rule: user.department -eq "Sales".', 'Policy: 1 method required. Noor works in Sales and registered Email. Cloud-only account.'],
    sspruser, { ...POLICY, enabledFor: 'Selected', selectedGroupId: 'g-sspr', methodsRequired: 1 }, [salesSspr],
  ),
  fixRound(
    'id-fix-writeback',
    ['SSPR is enabled for All users. 2 methods required.', 'Lina is synced from on-premises Active Directory by Microsoft Entra Connect.', 'Lina registered: Authenticator app and Mobile phone.', 'Password writeback is off. Lina cannot reset her password.'],
    'Which single change lets Lina reset her password?',
    [
      { id: 'one-method', label: 'Require only 1 method', value: { ...POLICY, methodsRequired: 1 as const } },
      { id: 'writeback', label: 'Turn on password writeback', value: { ...POLICY, writeback: true } },
      { id: 'selected', label: 'Change SSPR to Selected with no group', value: { ...POLICY, enabledFor: 'Selected' as const } },
    ],
    (p) => {
      const r = canResetPassword(synced, p, {})
      return { ok: r.ok, why: r.ok ? 'Lina is in scope, has enough methods, and the new password can be written back to on-premises AD.' : r.reasons.join(' ') }
    },
  ),
]
