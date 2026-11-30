import { motion, useReducedMotion } from 'motion/react'
import type { Trace } from '../engine/evaluate'

const ICON: Record<string, string> = {
  source: '◉', dns: '⌕', route: '↦', peering: '⇄', 'nsg-out': '⛨', 'nsg-in': '⛨', firewall: '▦', identity: '⚿', destination: '◎', autoscale: '⇅', unsupported: '?',
}

/** Shows a simulated request hop by hop: what was checked, what decided it, and why. */
export function TraceView({ trace }: { trace: Trace }) {
  const reduced = useReducedMotion()
  return (
    <div className="space-y-2" aria-live="polite">
      <p className={`rounded-md px-3 py-2 text-sm font-medium ${trace.allowed ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200' : trace.unsupported ? 'bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200' : 'bg-red-50 text-red-900 dark:bg-red-950/50 dark:text-red-200'}`}>
        {trace.allowed ? '✓ ' : trace.unsupported ? '? ' : '✗ '}{trace.summary}
      </p>
      <ol className="relative ml-3 border-l border-slate-200 dark:border-slate-700">
        {trace.hops.map((h, i) => (
          <motion.li key={i} className="mb-2 ml-4" initial={reduced ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reduced ? 0 : i * 0.15 }}>
            <span aria-hidden className={`absolute -left-2.5 flex h-5 w-5 items-center justify-center rounded-full text-[11px] text-white ${h.ok ? 'bg-emerald-600' : h.stage === 'unsupported' ? 'bg-amber-500' : 'bg-red-600'}`}>{ICON[h.stage] ?? '•'}</span>
            <p className="text-sm font-medium">{h.title} <span className="sr-only">{h.ok ? '(passed)' : '(stopped here)'}</span></p>
            <p className="text-xs text-slate-600 dark:text-slate-400">{h.detail}</p>
          </motion.li>
        ))}
      </ol>
    </div>
  )
}
