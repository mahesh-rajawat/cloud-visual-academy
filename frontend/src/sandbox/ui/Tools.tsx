/** Test tools: send a request and watch what decides it. Same evaluators the lab checks use. */
import { useState } from 'react'
import { byType } from '../engine/catalog'
import { evaluateAutoscale, traceFlow, traceStorageAccess, type Trace } from '../engine/evaluate'
import { checkPermission } from '../engine/rbac'
import { subScope } from '../engine/operations'
import type { SandboxState } from '../engine/types'
import { TraceView } from './TraceView'

type Tool = 'network' | 'storage' | 'access' | 'autoscale'

export function Tools({ state }: { state: SandboxState }) {
  const [tool, setTool] = useState<Tool>('network')
  const tabs: Array<[Tool, string]> = [['network', 'Test a network request'], ['storage', 'Test storage access'], ['access', 'Check access (RBAC)'], ['autoscale', 'Autoscale tester']]
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1" role="tablist">{tabs.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tool === k} className={tool === k ? 'btn-primary' : 'btn-ghost'} onClick={() => setTool(k)}>{l}</button>)}</div>
      {tool === 'network' && <NetworkTool state={state} />}
      {tool === 'storage' && <StorageTool state={state} />}
      {tool === 'access' && <AccessTool state={state} />}
      {tool === 'autoscale' && <AutoscaleTool state={state} />}
    </div>
  )
}

const vms = (s: SandboxState) => byType(s, 'Microsoft.Compute/virtualMachines').map((v) => v.name)

function NetworkTool({ state }: { state: SandboxState }) {
  const names = vms(state)
  const [from, setFrom] = useState('internet')
  const [to, setTo] = useState(names[0] ?? '')
  const [port, setPort] = useState(443)
  const [trace, setTrace] = useState<Trace | null>(null)
  if (!names.length) return <p className="text-sm text-slate-500">This lab has no VMs to test.</p>
  return (
    <div className="space-y-3 text-sm">
      <form className="card flex flex-wrap items-end gap-2 p-3" onSubmit={(e) => { e.preventDefault(); setTrace(traceFlow(state, { from: from === 'internet' ? { internet: true } : { vm: from }, to, port })) }}>
        <label className="flex flex-col">From<select className="input" value={from} onChange={(e) => setFrom(e.target.value)}><option value="internet">The internet</option>{names.map((n) => <option key={n}>{n}</option>)}</select></label>
        <label className="flex flex-col">To<select className="input" value={to} onChange={(e) => setTo(e.target.value)}>{names.map((n) => <option key={n}>{n}</option>)}</select></label>
        <label className="flex flex-col">TCP port<input className="input w-24" type="number" value={port} onChange={(e) => setPort(Number(e.target.value))} /></label>
        <button className="btn-primary" type="submit">Send request</button>
      </form>
      <p className="text-xs text-slate-500">Like Network Watcher's connection troubleshoot: it shows the route, peering and security rules that decide the request. Change the configuration and send it again.</p>
      {trace && <TraceView trace={trace} />}
    </div>
  )
}

const callers = (s: SandboxState) => [...s.users.map((u) => ({ id: u.id, label: u.name })), ...s.servicePrincipals.map((p) => ({ id: p.id, label: p.name }))]

function StorageTool({ state }: { state: SandboxState }) {
  const accounts = byType(state, 'Microsoft.Storage/storageAccounts').map((a) => a.name)
  const [from, setFrom] = useState(vms(state)[0] ?? 'internet')
  const [account, setAccount] = useState(accounts[0] ?? '')
  const [op, setOp] = useState<'read' | 'write' | 'list'>('read')
  const [auth, setAuth] = useState<'entra' | 'key'>('entra')
  const [who, setWho] = useState(callers(state).find((c) => state.servicePrincipals.some((p) => p.id === c.id))?.id ?? callers(state)[0]?.id ?? '')
  const [trace, setTrace] = useState<Trace | null>(null)
  if (!accounts.length) return <p className="text-sm text-slate-500">This lab has no storage accounts.</p>
  return (
    <div className="space-y-3 text-sm">
      <form className="card flex flex-wrap items-end gap-2 p-3" onSubmit={(e) => { e.preventDefault(); setTrace(traceStorageAccess(state, { from: from === 'internet' ? { internet: true } : { vm: from }, account, operation: op, auth, principal: who })) }}>
        <label className="flex flex-col">From<select className="input" value={from} onChange={(e) => setFrom(e.target.value)}><option value="internet">The internet</option>{vms(state).map((n) => <option key={n}>{n}</option>)}</select></label>
        <label className="flex flex-col">Account<select className="input" value={account} onChange={(e) => setAccount(e.target.value)}>{accounts.map((n) => <option key={n}>{n}</option>)}</select></label>
        <label className="flex flex-col">Action<select className="input" value={op} onChange={(e) => setOp(e.target.value as 'read')}><option value="read">Read a blob</option><option value="list">List blobs</option><option value="write">Upload a blob</option></select></label>
        <label className="flex flex-col">Sign-in<select className="input" value={auth} onChange={(e) => setAuth(e.target.value as 'entra')}><option value="entra">Microsoft Entra ID</option><option value="key">Account key</option></select></label>
        {auth === 'entra' && <label className="flex flex-col">As<select className="input" value={who} onChange={(e) => setWho(e.target.value)}>{callers(state).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>}
        <button className="btn-primary" type="submit">Send request</button>
      </form>
      {trace && <TraceView trace={trace} />}
    </div>
  )
}

function AccessTool({ state }: { state: SandboxState }) {
  const scopes = [{ id: subScope(state), label: 'Subscription' }, ...state.resourceGroups.map((g) => ({ id: g.id, label: `Resource group ${g.name}` })), ...state.resources.map((r) => ({ id: r.id, label: r.name }))]
  const [who, setWho] = useState(callers(state)[0]?.id ?? '')
  const [scope, setScope] = useState(scopes[0]!.id)
  const [op, setOp] = useState('Microsoft.Compute/virtualMachines/restart/action')
  const [result, setResult] = useState<ReturnType<typeof checkPermission> | null>(null)
  const dataPlane = op.includes('/blobs/')
  const ops = ['Microsoft.Compute/virtualMachines/restart/action', 'Microsoft.Compute/virtualMachines/write', 'Microsoft.Network/virtualNetworks/write', 'Microsoft.Storage/storageAccounts/write', 'Microsoft.Storage/storageAccounts/listKeys/action', 'Microsoft.Storage/storageAccounts/blobServices/containers/blobs/read', 'Microsoft.Authorization/roleAssignments/write', 'Microsoft.Authorization/policyAssignments/write', 'Microsoft.Resources/subscriptions/resourceGroups/delete']
  return (
    <div className="space-y-3 text-sm">
      <form className="card flex flex-wrap items-end gap-2 p-3" onSubmit={(e) => { e.preventDefault(); setResult(checkPermission(state, who, scope, op, dataPlane)) }}>
        <label className="flex flex-col">Who<select className="input" value={who} onChange={(e) => setWho(e.target.value)}>{callers(state).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        <label className="flex flex-col">Where<select className="input" value={scope} onChange={(e) => setScope(e.target.value)}>{scopes.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        <label className="flex flex-col">Operation<select className="input" value={op} onChange={(e) => setOp(e.target.value)}>{ops.map((o) => <option key={o}>{o}</option>)}</select></label>
        <button className="btn-primary" type="submit">Check</button>
      </form>
      {result && (
        <div className={`rounded-md p-3 ${result.allowed ? 'bg-emerald-50 dark:bg-emerald-950/40' : 'bg-red-50 dark:bg-red-950/40'}`}>
          <p className="font-medium">{result.allowed ? '✓ Allowed' : '✗ Not allowed'}{dataPlane ? ' (data plane: DataActions)' : ' (management plane: Actions)'}</p>
          <p className="text-xs">{result.reason}</p>
          {result.applying.length > 0 && <ul className="mt-1 text-xs">{result.applying.map((a, i) => <li key={i}>{a.grants ? '✓' : '·'} {a.roleName} {a.via} at {a.scope.split('/').slice(-1)[0]}{a.inherited ? ' (inherited)' : ''}</li>)}</ul>}
          <p className="mt-1 text-[11px] text-slate-500">Check access looks at roles only. Locks and Policy can still block a request that roles allow.</p>
        </div>
      )}
    </div>
  )
}

function AutoscaleTool({ state }: { state: SandboxState }) {
  const sets = byType(state, 'Microsoft.Compute/virtualMachineScaleSets').map((v) => v.name)
  const [name, setName] = useState(sets[0] ?? '')
  const [cpu, setCpu] = useState(85)
  const [minutes, setMinutes] = useState(15)
  const [trace, setTrace] = useState<Trace | null>(null)
  if (!sets.length) return <p className="text-sm text-slate-500">This lab has no scale sets.</p>
  return (
    <div className="space-y-3 text-sm">
      <form className="card flex flex-wrap items-end gap-2 p-3" onSubmit={(e) => { e.preventDefault(); setTrace(evaluateAutoscale(state, name, cpu, minutes).trace) }}>
        <label className="flex flex-col">Scale set<select className="input" value={name} onChange={(e) => setName(e.target.value)}>{sets.map((n) => <option key={n}>{n}</option>)}</select></label>
        <label className="flex flex-col">Average CPU: {cpu}%<input type="range" min={0} max={100} value={cpu} onChange={(e) => setCpu(Number(e.target.value))} /></label>
        <label className="flex flex-col">For (minutes)<input className="input w-24" type="number" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} /></label>
        <button className="btn-primary" type="submit">Run autoscale check</button>
      </form>
      {trace && <TraceView trace={trace} />}
    </div>
  )
}
