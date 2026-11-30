import { useEffect, useRef, useState } from 'react'
import type { SandboxState } from '../engine/types'
import { AZ_COMMANDS, PWSH_COMMANDS, run } from '../terminal/terminal'

interface Line { kind: 'in' | 'out' | 'err'; text: string }

/** Simulated Azure CLI / PowerShell. Same state as the portal; nothing reaches real Azure or the operating system. */
export function Terminal({ state, onChange }: { state: SandboxState; onChange: (s: SandboxState) => void }) {
  const [shell, setShell] = useState<'az' | 'pwsh'>('az')
  const [lines, setLines] = useState<Line[]>([{ kind: 'out', text: 'Simulated Azure Cloud Shell for this lab. Commands change the sandbox only, never real Azure. Type help to list supported commands.' }])
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [pos, setPos] = useState(-1)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'nearest' }) }, [lines])

  const submit = () => {
    const cmd = input.trim()
    if (!cmd) return
    setHistory([cmd, ...history].slice(0, 50))
    setPos(-1)
    setInput('')
    if (cmd === 'clear' || cmd === 'cls') { setLines([]); return }
    if (cmd === 'help') { setLines([...lines, { kind: 'in', text: cmd }, { kind: 'out', text: shell === 'az' ? AZ_COMMANDS.map((c) => `az ${c}`).join('\n') : PWSH_COMMANDS.join('\n') }]); return }
    const r = run(state, cmd, shell)
    setLines([...lines, { kind: 'in', text: cmd }, ...(r.output ? [{ kind: r.error ? 'err' as const : 'out' as const, text: r.output }] : [])])
    if (r.state !== state) onChange(r.state)
  }

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-950 text-slate-100">
      <div className="flex items-center gap-2 border-b border-slate-800 px-3 py-1.5 text-xs">
        <span className="font-semibold">Simulated shell</span>
        {(['az', 'pwsh'] as const).map((s) => <button key={s} type="button" aria-pressed={shell === s} onClick={() => setShell(s)} className={`rounded px-2 py-0.5 ${shell === s ? 'bg-sky-700' : 'bg-slate-800'}`}>{s === 'az' ? 'Azure CLI (bash)' : 'PowerShell'}</button>)}
        <span className="ml-auto text-slate-400">Educational simulation</span>
      </div>
      <div className="max-h-80 min-h-40 overflow-y-auto p-3 font-mono text-xs" role="log" aria-label="Terminal output">
        {lines.map((l, i) => <pre key={i} className={`whitespace-pre-wrap break-words ${l.kind === 'in' ? 'text-sky-300' : l.kind === 'err' ? 'text-red-300' : 'text-slate-200'}`}>{l.kind === 'in' ? `${shell === 'az' ? '$' : 'PS>'} ${l.text}` : l.text}</pre>)}
        <div ref={end} />
      </div>
      <form className="flex border-t border-slate-800" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <span className="px-3 py-2 font-mono text-xs text-sky-300">{shell === 'az' ? '$' : 'PS>'}</span>
        <input className="flex-1 bg-transparent py-2 pr-3 font-mono text-xs outline-none" value={input} aria-label="Command" autoComplete="off" spellCheck={false}
          placeholder={shell === 'az' ? 'az group list -o table' : 'Get-AzResourceGroup'} onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' && history.length) { e.preventDefault(); const p = Math.min(pos + 1, history.length - 1); setPos(p); setInput(history[p]!) }
            if (e.key === 'ArrowDown') { e.preventDefault(); const p = pos - 1; setPos(Math.max(p, -1)); setInput(p >= 0 ? history[p]! : '') }
          }} />
      </form>
    </div>
  )
}
