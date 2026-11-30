/**
 * The sandbox portal: an original, simplified management UI over the sandbox engine. Every form is generated from
 * the resource catalogue, so new resource types need catalogue entries, not new screens.
 */
import { useId, useMemo, useState, type ReactNode } from 'react'
import { REGIONS, TYPES, defaults, listProp, prop, type Field } from '../engine/catalog'
import { peeringStatus } from '../engine/evaluate'
import { POLICY_DEFINITIONS, complianceReport } from '../engine/governance'
import {
  createLock, createPolicyAssignment, createResourceGroup, createRoleAssignment, deleteLock, deletePolicyAssignment, deleteResource,
  deleteResourceGroup, deleteRoleAssignment, putResource, resourceAction, subScope,
} from '../engine/operations'
import { ROLES, principalName, scopeChain } from '../engine/rbac'
import type { OperationError, PolicyAssignment, Resource, ResourceType, Result, SandboxState } from '../engine/types'

type Section = 'home' | 'resourceGroups' | ResourceType | 'iam' | 'locks' | 'policy' | 'entra' | 'subscriptions' | 'activity' | `unsupported:${string}`

const UNSUPPORTED = ['Load balancers', 'App Service', 'Container Registry', 'Container Instances', 'Container Apps', 'Alerts and action groups', 'Backup vaults (Microsoft.DataProtection)', 'Bastion']

export interface PortalProps {
  state: SandboxState
  onChange: (s: SandboxState) => void
  /** Portal sections the lab is about; shown first. */
  focus?: string[]
}

export function ErrorBox({ error, onClose }: { error: OperationError; onClose?: () => void }) {
  return (
    <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
      <p className="font-semibold">{error.code}</p>
      <p className="mt-1 font-mono text-xs break-words">{error.message}</p>
      {error.explanation !== error.message && <p className="mt-2"><span className="font-semibold">Why: </span>{error.explanation}</p>}
      <div className="mt-2 flex gap-3 text-xs">
        {error.docs && <a className="underline" href={error.docs} target="_blank" rel="noreferrer">Microsoft Learn</a>}
        {onClose && <button type="button" className="underline" onClick={onClose}>Dismiss</button>}
      </div>
    </div>
  )
}

function useRun(state: SandboxState, onChange: (s: SandboxState) => void) {
  const [error, setError] = useState<OperationError | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const runOp = <T,>(r: Result<T>, ok?: string): boolean => {
    if (!r.ok) { setError(r.error); setNotice(null); return false }
    setError(null)
    setNotice(ok ?? 'Done.')
    onChange(r.state)
    return true
  }
  void state
  return { error, setError, notice, runOp }
}

const SERVICES = ['Networking', 'Storage', 'Compute', 'Security', 'Monitoring', 'Backup']

export function Portal({ state, onChange, focus = [] }: PortalProps) {
  const [section, setSection] = useState<Section>('home')
  const [query, setQuery] = useState('')
  const { error, setError, notice, runOp } = useRun(state, onChange)
  const go = (s: Section) => { setSection(s); setError(null) }

  const nav: Array<{ group: string; items: Array<{ key: Section; label: string; count?: number }> }> = [
    { group: 'General', items: [{ key: 'home', label: 'Home' }, { key: 'subscriptions', label: 'Subscriptions and management groups' }, { key: 'resourceGroups', label: 'Resource groups', count: state.resourceGroups.length }, { key: 'activity', label: 'Activity log' }] },
    { group: 'Identity and governance', items: [{ key: 'entra', label: 'Microsoft Entra ID' }, { key: 'iam', label: 'Access control (IAM)' }, { key: 'policy', label: 'Policy' }, { key: 'locks', label: 'Locks' }] },
    ...SERVICES.map((svc) => ({ group: svc, items: Object.values(TYPES).filter((t) => t.service === svc).map((t) => ({ key: t.type as Section, label: t.plural, count: state.resources.filter((r) => r.type === t.type).length })) })),
    { group: 'Not simulated yet', items: UNSUPPORTED.map((u) => ({ key: `unsupported:${u}` as Section, label: u })) },
  ]
  const hits = query ? state.resources.filter((r) => r.name.toLowerCase().includes(query.toLowerCase())) : []

  return (
    <div className="grid min-h-[480px] gap-3 md:grid-cols-[210px_minmax(0,1fr)]">
      <nav aria-label="Sandbox portal" className="space-y-3 text-sm">
        <input className="input w-full" placeholder="Search resources" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search sandbox resources" />
        {hits.length > 0 && (
          <ul className="card p-2 text-xs">{hits.map((r) => <li key={r.id}><button type="button" className="underline" onClick={() => { go(r.type); setQuery('') }}>{r.name}</button> <span className="text-slate-500">{TYPES[r.type].label}</span></li>)}</ul>
        )}
        {nav.map((g) => (
          <div key={g.group}>
            <p className="mb-1 text-xs font-semibold text-slate-500">{g.group}</p>
            <ul>{g.items.map((it) => (
              <li key={it.key}>
                <button type="button" onClick={() => go(it.key)} aria-current={section === it.key ? 'page' : undefined}
                  className={`flex w-full items-center justify-between rounded px-2 py-1 text-left ${section === it.key ? 'bg-sky-100 font-medium text-sky-900 dark:bg-sky-900/40 dark:text-sky-100' : 'hover:bg-slate-100 dark:hover:bg-slate-800'} ${String(it.key).startsWith('unsupported') ? 'text-slate-400' : ''}`}>
                  <span>{it.label}{focus.some((f) => it.label.toLowerCase().includes(f.toLowerCase()) || g.group === f) ? ' •' : ''}</span>
                  {it.count !== undefined && <span className="text-xs text-slate-500">{it.count}</span>}
                </button>
              </li>
            ))}</ul>
          </div>
        ))}
      </nav>
      <div className="min-w-0 space-y-3">
        {error && <ErrorBox error={error} onClose={() => setError(null)} />}
        {notice && !error && <p role="status" className="rounded bg-emerald-50 px-3 py-1.5 text-sm text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">{notice}</p>}
        {section === 'home' && <Home state={state} go={go} />}
        {section === 'subscriptions' && <Subscriptions state={state} />}
        {section === 'resourceGroups' && <ResourceGroups state={state} runOp={runOp} />}
        {section === 'activity' && <Activity state={state} />}
        {section === 'entra' && <Entra state={state} />}
        {section === 'iam' && <Iam state={state} runOp={runOp} />}
        {section === 'locks' && <Locks state={state} runOp={runOp} />}
        {section === 'policy' && <Policy state={state} runOp={runOp} />}
        {String(section).startsWith('unsupported:') && (
          <div className="card p-4 text-sm"><p className="font-semibold">{String(section).slice(12)}: not simulated yet</p><p className="mt-1 text-slate-600 dark:text-slate-400">The sandbox doesn't model this service yet, so it can't be configured here. Nothing is pretended: use the lesson's real-Azure lab to practise it.</p></div>
        )}
        {String(section).startsWith('Microsoft.') && <ResourceList key={section} type={section as ResourceType} state={state} runOp={runOp} />}
      </div>
    </div>
  )
}

type RunOp = <T>(r: Result<T>, ok?: string) => boolean

function Home({ state, go }: { state: SandboxState; go: (s: Section) => void }) {
  return (
    <div className="space-y-3">
      <div className="card p-4 text-sm">
        <p className="font-semibold">Sandbox subscription</p>
        <p className="text-slate-600 dark:text-slate-400">Signed in as {principalName(state, state.actor)}. This is an educational simulation in your browser: nothing here is a real Azure resource, and nothing costs money.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {state.resources.map((r) => (
          <button key={r.id} type="button" className="card p-3 text-left text-sm hover:border-sky-400" onClick={() => go(r.type)}>
            <p className="font-medium">{r.name}</p>
            <p className="text-xs text-slate-500">{TYPES[r.type].label} · {r.resourceGroup} · {r.location}</p>
          </button>
        ))}
        {!state.resources.length && <p className="text-sm text-slate-500">No resources yet.</p>}
      </div>
    </div>
  )
}

function Subscriptions({ state }: { state: SandboxState }) {
  const tree = (parent: string | null, depth: number): ReactNode[] => state.managementGroups.filter((m) => m.parentId === parent).flatMap((m) => [
    <li key={m.id} style={{ paddingLeft: depth * 16 }}>▸ {m.name} <span className="text-xs text-slate-500">(management group)</span></li>,
    ...state.subscriptions.filter((s) => s.managementGroupId === m.id).map((s) => <li key={s.id} style={{ paddingLeft: depth * 16 + 16 }}>◆ {s.name} <span className="font-mono text-xs text-slate-500">{s.id}</span></li>),
    ...tree(m.id, depth + 1),
  ])
  return <div className="card p-4 text-sm"><p className="mb-2 font-semibold">Hierarchy</p><ul className="space-y-1">{tree(null, 0)}</ul></div>
}

function ResourceGroups({ state, runOp }: { state: SandboxState; runOp: RunOp }) {
  const [name, setName] = useState('')
  const [loc, setLoc] = useState('westeurope')
  return (
    <div className="space-y-3">
      <form className="card flex flex-wrap items-end gap-2 p-3 text-sm" onSubmit={(e) => { e.preventDefault(); if (runOp(createResourceGroup(state, name, loc, 'portal'), `Resource group ${name} created.`)) setName('') }}>
        <label className="flex flex-col">Name<input className="input" value={name} onChange={(e) => setName(e.target.value)} required /></label>
        <label className="flex flex-col">Region<select className="input" value={loc} onChange={(e) => setLoc(e.target.value)}>{REGIONS.map((r) => <option key={r}>{r}</option>)}</select></label>
        <button className="btn-primary" type="submit">Create</button>
      </form>
      <table className="w-full text-left text-sm"><thead><tr className="text-xs text-slate-500"><th>Name</th><th>Region</th><th>Resources</th><th /></tr></thead>
        <tbody>{state.resourceGroups.map((g) => (
          <tr key={g.id} className="border-t border-slate-200 dark:border-slate-800">
            <td className="py-1.5">{g.name}</td><td>{g.location}</td><td>{state.resources.filter((r) => r.resourceGroup === g.name).length}</td>
            <td className="text-right"><button type="button" className="btn-ghost text-xs" onClick={() => runOp(deleteResourceGroup(state, g.name, 'portal'), `Resource group ${g.name} deleted.`)}>Delete</button></td>
          </tr>
        ))}</tbody></table>
    </div>
  )
}

function Activity({ state }: { state: SandboxState }) {
  return (
    <div className="card overflow-x-auto p-3 text-xs">
      {!state.activityLog.length && <p className="text-slate-500">No operations yet. Every change you make in the portal or terminal appears here.</p>}
      <table className="w-full text-left"><tbody>{state.activityLog.map((e, i) => (
        <tr key={i} className="border-t border-slate-100 dark:border-slate-800"><td className="py-1 pr-2 whitespace-nowrap">{new Date(e.at).toLocaleTimeString()}</td><td className="pr-2">{e.via}</td><td className="pr-2 font-mono">{e.operation}</td><td className="break-all">{e.target.split('/').slice(-1)[0]}{e.detail ? ` · ${e.detail}` : ''}</td></tr>
      ))}</tbody></table>
    </div>
  )
}

function Entra({ state }: { state: SandboxState }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <div className="card p-3 text-sm"><p className="mb-1 font-semibold">Users</p><ul>{state.users.map((u) => <li key={u.id}>{u.name} <span className="text-xs text-slate-500">{u.userPrincipalName}{u.department ? ` · ${u.department}` : ''}</span></li>)}</ul></div>
      <div className="card p-3 text-sm"><p className="mb-1 font-semibold">Groups</p><ul>{state.groups.map((g) => <li key={g.id}>{g.name} <span className="text-xs text-slate-500">({g.members.map((m) => principalName(state, m)).join(', ') || 'no members'})</span></li>)}</ul>{!state.groups.length && <p className="text-xs text-slate-500">None</p>}</div>
      <div className="card p-3 text-sm"><p className="mb-1 font-semibold">Managed identities and apps</p><ul>{state.servicePrincipals.map((p) => <li key={p.id}>{p.name}</li>)}</ul>{!state.servicePrincipals.length && <p className="text-xs text-slate-500">None</p>}</div>
      <p className="text-xs text-slate-500 md:col-span-3">Users and groups are set by the lab. Creating directory objects is not simulated in this version.</p>
    </div>
  )
}

/** Every scope the student can pick: subscription, groups, resources. */
function useScopes(state: SandboxState) {
  return useMemo(() => [
    { id: subScope(state), label: `Subscription: ${state.subscriptions[0]!.name}` },
    ...state.resourceGroups.map((g) => ({ id: g.id, label: `Resource group: ${g.name}` })),
    ...state.resources.map((r) => ({ id: r.id, label: `${TYPES[r.type].label}: ${r.name}` })),
  ], [state])
}

const principals = (state: SandboxState) => [...state.users.map((u) => ({ id: u.id, label: `${u.name} (user)` })), ...state.groups.map((g) => ({ id: g.id, label: `${g.name} (group)` })), ...state.servicePrincipals.map((p) => ({ id: p.id, label: `${p.name} (managed identity)` }))]

function Iam({ state, runOp }: { state: SandboxState; runOp: RunOp }) {
  const scopes = useScopes(state)
  const [scope, setScope] = useState(scopes[0]!.id)
  const [who, setWho] = useState(principals(state)[0]?.id ?? '')
  const [role, setRole] = useState('Reader')
  const chain = scopeChain(state, scope).map((s) => s.toLowerCase())
  const here = state.roleAssignments.filter((a) => chain.includes(a.scope.toLowerCase()))
  return (
    <div className="space-y-3 text-sm">
      <label className="flex flex-col">Scope<select className="input" value={scope} onChange={(e) => setScope(e.target.value)}>{scopes.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
      <form className="card flex flex-wrap items-end gap-2 p-3" onSubmit={(e) => { e.preventDefault(); runOp(createRoleAssignment(state, who, role, scope, 'portal'), `${role} given to ${principalName(state, who)}.`) }}>
        <label className="flex flex-col">Role<select className="input" value={role} onChange={(e) => setRole(e.target.value)}>{Object.values(ROLES).map((r) => <option key={r.name} value={r.name} title={r.description}>{r.name}</option>)}</select></label>
        <label className="flex flex-col">Member<select className="input" value={who} onChange={(e) => setWho(e.target.value)}>{principals(state).map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
        <button className="btn-primary" type="submit">Add role assignment</button>
      </form>
      <p className="text-xs text-slate-500">{ROLES[role]?.description}</p>
      <table className="w-full text-left"><thead><tr className="text-xs text-slate-500"><th>Member</th><th>Role</th><th>Scope</th><th /></tr></thead>
        <tbody>{here.map((a) => (
          <tr key={a.id} className="border-t border-slate-200 dark:border-slate-800">
            <td className="py-1.5">{principalName(state, a.principalId)}</td><td>{a.roleName}</td>
            <td className="text-xs">{a.scope.toLowerCase() === scope.toLowerCase() ? 'This resource' : `Inherited from ${a.scope.split('/').slice(-1)[0]}`}</td>
            <td className="text-right"><button type="button" className="btn-ghost text-xs" onClick={() => runOp(deleteRoleAssignment(state, a.id, 'portal'), 'Role assignment removed.')}>Remove</button></td>
          </tr>
        ))}</tbody></table>
      {!here.length && <p className="text-xs text-slate-500">No role assignments apply at this scope.</p>}
    </div>
  )
}

function Locks({ state, runOp }: { state: SandboxState; runOp: RunOp }) {
  const scopes = useScopes(state)
  const [scope, setScope] = useState(scopes[1]?.id ?? scopes[0]!.id)
  const [name, setName] = useState('no-delete')
  const [level, setLevel] = useState<'CanNotDelete' | 'ReadOnly'>('CanNotDelete')
  return (
    <div className="space-y-3 text-sm">
      <form className="card flex flex-wrap items-end gap-2 p-3" onSubmit={(e) => { e.preventDefault(); runOp(createLock(state, name, level, scope, 'portal'), `Lock ${name} added.`) }}>
        <label className="flex flex-col">Scope<select className="input" value={scope} onChange={(e) => setScope(e.target.value)}>{scopes.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        <label className="flex flex-col">Name<input className="input" value={name} onChange={(e) => setName(e.target.value)} required /></label>
        <label className="flex flex-col">Lock type<select className="input" value={level} onChange={(e) => setLevel(e.target.value as 'CanNotDelete' | 'ReadOnly')}><option value="CanNotDelete">Delete (CanNotDelete)</option><option value="ReadOnly">Read-only (ReadOnly)</option></select></label>
        <button className="btn-primary" type="submit">Add lock</button>
      </form>
      <table className="w-full text-left"><thead><tr className="text-xs text-slate-500"><th>Name</th><th>Type</th><th>Scope</th><th /></tr></thead>
        <tbody>{state.locks.map((l) => (
          <tr key={l.id} className="border-t border-slate-200 dark:border-slate-800"><td className="py-1.5">{l.name}</td><td>{l.level}</td><td className="text-xs break-all">{l.scope}</td>
            <td className="text-right"><button type="button" className="btn-ghost text-xs" onClick={() => runOp(deleteLock(state, l.id, 'portal'), 'Lock removed.')}>Delete</button></td></tr>
        ))}</tbody></table>
      {!state.locks.length && <p className="text-xs text-slate-500">No locks.</p>}
    </div>
  )
}

function Policy({ state, runOp }: { state: SandboxState; runOp: RunOp }) {
  const scopes = useScopes(state).filter((s) => !s.id.includes('/providers/'))
  const [def, setDef] = useState<PolicyAssignment['definition']>('allowedLocations')
  const [scope, setScope] = useState(scopes[0]!.id)
  const [name, setName] = useState('')
  const [values, setValues] = useState('westeurope, northeurope')
  const [exclude, setExclude] = useState<string[]>([])
  const [mode, setMode] = useState<PolicyAssignment['enforcementMode']>('Default')
  const report = complianceReport(state)
  const param = POLICY_DEFINITIONS[def].parameters[0]
  const submit = () => {
    const list = values.split(',').map((v) => v.trim()).filter(Boolean)
    const parameters = param ? { [param]: param === 'tagName' ? list[0] : list } : {}
    runOp(createPolicyAssignment(state, { name: name || def, definition: def, scope, parameters, enforcementMode: mode, notScopes: exclude }, 'portal'), 'Policy assigned.')
  }
  return (
    <div className="space-y-3 text-sm">
      <form className="card grid gap-2 p-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <label className="flex flex-col">Policy definition<select className="input" value={def} onChange={(e) => setDef(e.target.value as PolicyAssignment['definition'])}>{Object.entries(POLICY_DEFINITIONS).map(([k, d]) => <option key={k} value={k}>{d.displayName}</option>)}</select></label>
        <label className="flex flex-col">Assignment name<input className="input" value={name} placeholder={def} onChange={(e) => setName(e.target.value)} /></label>
        <label className="flex flex-col">Scope<select className="input" value={scope} onChange={(e) => setScope(e.target.value)}>{scopes.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        {param && <label className="flex flex-col">{param} (comma-separated)<input className="input" value={values} onChange={(e) => setValues(e.target.value)} /></label>}
        <fieldset className="flex flex-col"><legend>Exclusions</legend>{state.resourceGroups.map((g) => (
          <label key={g.id} className="text-xs"><input type="checkbox" checked={exclude.includes(g.id)} onChange={(e) => setExclude(e.target.checked ? [...exclude, g.id] : exclude.filter((x) => x !== g.id))} /> {g.name}</label>
        ))}</fieldset>
        <label className="flex flex-col">Policy enforcement<select className="input" value={mode} onChange={(e) => setMode(e.target.value as PolicyAssignment['enforcementMode'])}><option value="Default">Enabled (Default)</option><option value="DoNotEnforce">Disabled (DoNotEnforce: report only)</option></select></label>
        <p className="text-xs text-slate-500 sm:col-span-2">{POLICY_DEFINITIONS[def].description}</p>
        <button className="btn-primary sm:col-span-2" type="submit">Assign</button>
      </form>
      <div className="card p-3">
        <p className="font-semibold">Assignments</p>
        {state.policyAssignments.map((p) => (
          <div key={p.id} className="flex items-start justify-between border-t border-slate-100 py-1.5 text-xs dark:border-slate-800">
            <span>{p.name}: {POLICY_DEFINITIONS[p.definition].displayName} at {p.scope.split('/').slice(-1)[0]} · {p.enforcementMode}{p.notScopes.length ? ` · excludes ${p.notScopes.map((n) => n.split('/').pop()).join(', ')}` : ''} · {JSON.stringify(p.parameters)}</span>
            <button type="button" className="btn-ghost text-xs" onClick={() => runOp(deletePolicyAssignment(state, p.id, 'portal'), 'Assignment removed.')}>Delete</button>
          </div>
        ))}
        {!state.policyAssignments.length && <p className="text-xs text-slate-500">None.</p>}
      </div>
      <div className="card p-3">
        <p className="font-semibold">Compliance</p>
        <p className="text-xs text-slate-500">Existing resources are only reported. Policy never deletes or changes them.</p>
        <ul className="mt-1 text-xs">{report.map((c, i) => <li key={i}>✗ {c.resource.name}: {c.reason} ({c.assignment.name})</li>)}</ul>
        {!report.length && <p className="text-xs">✓ All resources comply.</p>}
      </div>
    </div>
  )
}

function refOptions(state: SandboxState, f: Field): string[] {
  if (f.refType === 'subnet') return state.resources.filter((r) => r.type === 'Microsoft.Network/virtualNetworks').flatMap((v) => listProp(prop(v, 'subnets')).map((s) => `${v.name}/${s.name}`))
  return state.resources.filter((r) => r.type === f.refType).map((r) => r.name)
}

function FieldInput({ f, value, onChange, state, disabled }: { f: Field; value: unknown; onChange: (v: unknown) => void; state: SandboxState; disabled?: boolean }) {
  const id = useId()
  const label = <span className="text-xs text-slate-600 dark:text-slate-400">{f.label}{f.createOnly ? ' (set at creation)' : ''}</span>
  if (f.kind === 'bool') return <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!value && value !== 'false'} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />{label}</label>
  let input: ReactNode
  if (f.kind === 'select') input = <select id={id} className="input" value={String(value ?? '')} disabled={disabled} onChange={(e) => onChange(e.target.value)}>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
  else if (f.kind === 'ref') input = <select id={id} className="input" value={String(value ?? '')} disabled={disabled} onChange={(e) => onChange(e.target.value)}><option value="">(none)</option>{refOptions(state, f).map((o) => <option key={o}>{o}</option>)}</select>
  else if (f.kind === 'number') input = <input id={id} type="number" className="input" value={String(value ?? '')} disabled={disabled} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />
  else if (f.kind === 'cidrList' || f.kind === 'textList') input = <input id={id} className="input" value={(Array.isArray(value) ? value : []).join(', ')} disabled={disabled} onChange={(e) => onChange(e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} />
  else input = <input id={id} className="input" value={String(value ?? '')} disabled={disabled || f.key === 'privateIp' || f.key === 'ipAddress'} onChange={(e) => onChange(e.target.value)} />
  return <label htmlFor={id} className="flex flex-col gap-0.5">{label}{input}{f.help && <span className="text-[11px] text-slate-500">{f.help}</span>}</label>
}

function ListEditor({ f, value, onChange, state, owner }: { f: Field; value: unknown; onChange: (v: unknown) => void; state: SandboxState; owner: Resource | null }) {
  const items = listProp(value)
  const blank = () => Object.fromEntries(f.itemFields!.map((x) => [x.key, x.default ?? (x.kind === 'textList' ? [] : '')]))
  return (
    <fieldset className="rounded border border-slate-200 p-2 dark:border-slate-700">
      <legend className="px-1 text-xs font-semibold">{f.label}</legend>
      {items.map((it, i) => (
        <div key={i} className="mb-2 grid gap-2 border-b border-slate-100 pb-2 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
          {f.itemFields!.map((x) => <FieldInput key={x.key} f={x} state={state} value={it[x.key]} onChange={(v) => onChange(items.map((o, j) => (j === i ? { ...o, [x.key]: v } : o)))} />)}
          {f.key === 'peerings' && owner && <p className="text-xs">Status: <strong>{peeringStatus(state, owner, it)}</strong></p>}
          <button type="button" className="btn-ghost self-end text-xs" onClick={() => onChange(items.filter((_, j) => j !== i))}>Remove</button>
        </div>
      ))}
      <button type="button" className="btn-ghost text-xs" onClick={() => onChange([...items, blank()])}>+ Add {f.label.toLowerCase().replace(/s$/, '')}</button>
    </fieldset>
  )
}

function ResourceForm({ type, existing, state, runOp, onDone }: { type: ResourceType; existing: Resource | null; state: SandboxState; runOp: RunOp; onDone: () => void }) {
  const def = TYPES[type]
  const [name, setName] = useState(existing?.name ?? '')
  const [rg, setRg] = useState(existing?.resourceGroup ?? state.resourceGroups[0]?.name ?? '')
  const [loc, setLoc] = useState(existing?.location ?? (type === 'Microsoft.Network/privateDnsZones' ? 'global' : state.resourceGroups[0]?.location ?? 'westeurope'))
  const [tags, setTags] = useState(Object.entries(existing?.tags ?? {}).map(([k, v]) => `${k}=${v}`).join(', '))
  const [props, setProps] = useState<Record<string, unknown>>(existing ? structuredClone(existing.properties) : defaults(type))
  const save = () => {
    const t = Object.fromEntries(tags.split(',').map((x) => x.trim()).filter(Boolean).map((kv) => kv.split('=').map((s) => s.trim()) as [string, string]))
    const r = putResource(state, { type, name, resourceGroup: rg, location: existing ? undefined : loc, tags: t, properties: props }, 'portal')
    if (runOp(r, `${def.label} ${name} saved.`)) onDone()
  }
  return (
    <form className="card space-y-3 p-3" onSubmit={(e) => { e.preventDefault(); save() }}>
      <p className="font-semibold">{existing ? `Edit ${existing.name}` : `Create ${def.label.toLowerCase()}`}</p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-0.5"><span className="text-xs text-slate-600 dark:text-slate-400">Name</span><input className="input" value={name} disabled={!!existing} onChange={(e) => setName(e.target.value)} required /></label>
        <label className="flex flex-col gap-0.5"><span className="text-xs text-slate-600 dark:text-slate-400">Resource group</span><select className="input" value={rg} disabled={!!existing} onChange={(e) => setRg(e.target.value)}>{state.resourceGroups.map((g) => <option key={g.id}>{g.name}</option>)}</select></label>
        <label className="flex flex-col gap-0.5"><span className="text-xs text-slate-600 dark:text-slate-400">Region</span><select className="input" value={loc} disabled={!!existing} onChange={(e) => setLoc(e.target.value)}>{[...REGIONS, 'global'].map((r) => <option key={r}>{r}</option>)}</select></label>
        <label className="flex flex-col gap-0.5"><span className="text-xs text-slate-600 dark:text-slate-400">Tags (name=value, …)</span><input className="input" value={tags} onChange={(e) => setTags(e.target.value)} /></label>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {def.fields.filter((f) => f.kind !== 'list').map((f) => <FieldInput key={f.key} f={f} state={state} value={props[f.key]} disabled={!!existing && f.createOnly} onChange={(v) => setProps({ ...props, [f.key]: v })} />)}
      </div>
      {def.fields.filter((f) => f.kind === 'list').map((f) => <ListEditor key={f.key} f={f} state={state} owner={existing} value={props[f.key]} onChange={(v) => setProps({ ...props, [f.key]: v })} />)}
      <div className="flex gap-2"><button className="btn-primary" type="submit">{existing ? 'Save' : 'Create'}</button><button type="button" className="btn-ghost" onClick={onDone}>Cancel</button></div>
    </form>
  )
}

function ResourceList({ type, state, runOp }: { type: ResourceType; state: SandboxState; runOp: RunOp }) {
  const def = TYPES[type]
  const [editing, setEditing] = useState<Resource | 'new' | null>(null)
  const items = state.resources.filter((r) => r.type === type)
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">{def.plural}</h3>
        <div className="flex gap-2"><a className="text-xs underline" href={def.docs} target="_blank" rel="noreferrer">Microsoft Learn</a><button type="button" className="btn-primary" onClick={() => setEditing('new')} disabled={!state.resourceGroups.length}>+ Create</button></div>
      </div>
      {editing && <ResourceForm key={editing === 'new' ? 'new' : editing.id} type={type} existing={editing === 'new' ? null : editing} state={state} runOp={runOp} onDone={() => setEditing(null)} />}
      <div className="grid gap-2">
        {items.map((r) => (
          <div key={r.id} className="card p-3 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><p className="font-medium">{r.name}</p><p className="text-xs text-slate-500">{r.resourceGroup} · {r.location}{Object.keys(r.tags).length ? ` · tags ${Object.entries(r.tags).map(([k, v]) => `${k}=${v}`).join(', ')}` : ''}</p></div>
              <div className="flex flex-wrap gap-1">
                {type === 'Microsoft.Compute/virtualMachines' && (['start', 'restart', 'deallocate'] as const).map((a) => <button key={a} type="button" className="btn-ghost text-xs" onClick={() => runOp(resourceAction(state, r.id, a, 'portal'), `${r.name}: ${a} done.`)}>{a === 'deallocate' ? 'Stop (deallocate)' : a.charAt(0).toUpperCase() + a.slice(1)}</button>)}
                {type === 'Microsoft.Storage/storageAccounts' && <button type="button" className="btn-ghost text-xs" onClick={() => runOp(resourceAction(state, r.id, 'listKeys', 'portal'), 'Access keys listed (simulated keys, not real secrets).')}>Access keys</button>}
                <button type="button" className="btn-ghost text-xs" onClick={() => setEditing(r)}>Edit</button>
                <button type="button" className="btn-ghost text-xs" onClick={() => runOp(deleteResource(state, r.id, 'portal'), `${r.name} deleted.`)}>Delete</button>
              </div>
            </div>
            <dl className="mt-2 grid gap-x-4 gap-y-0.5 text-xs sm:grid-cols-2">
              {def.fields.map((f) => {
                const v = r.properties[f.key]
                const shown = f.kind === 'list' ? `${listProp(v).length} item(s)` : Array.isArray(v) ? v.join(', ') || '—' : v === '' || v === undefined ? '—' : String(v)
                return <div key={f.key} className="flex gap-1"><dt className="text-slate-500">{f.label}:</dt><dd className="break-all">{shown}</dd></div>
              })}
            </dl>
          </div>
        ))}
        {!items.length && !editing && <p className="text-sm text-slate-500">No {def.plural.toLowerCase()} yet.</p>}
      </div>
    </div>
  )
}
