import { useState } from 'react'
import type { SimChallenge } from '../simulations/challenges/types'
import { Badge } from './primitives'

/** Exam-style rounds under a hand-built simulator: predict the result, then see the engine's answer and reason. */
export function SimChallengePanel({ challenges }: { challenges: SimChallenge[] }) {
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [score, setScore] = useState({ right: 0, total: 0 })
  const c = challenges[i % challenges.length]!
  const answer = c.answer()
  const pick = (id: string) => {
    if (picked) return
    setPicked(id)
    setScore((s) => ({ right: s.right + (id === answer ? 1 : 0), total: s.total + 1 }))
  }
  const next = () => { setI(i + 1); setPicked(null) }
  return (
    <section className="card mt-3 space-y-2 p-3 text-sm" aria-label="Challenge mode">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold">Challenge mode</h3>
        <Badge tone="info">{c.kind === 'fix' ? 'Fix it' : 'Predict'}</Badge>
        <span className="ml-auto text-xs text-slate-500">Round {(i % challenges.length) + 1} of {challenges.length} · Score {score.right}/{score.total}</span>
      </div>
      <ul className="ml-5 list-disc text-xs text-slate-600 dark:text-slate-300">{c.setup.map((s) => <li key={s}>{s}</li>)}</ul>
      <p className="font-medium">{c.question}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {c.options.map((o) => {
          const tone = !picked ? '' : o.id === answer ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40' : o.id === picked ? 'border-red-500 bg-red-50 dark:bg-red-950/40' : 'opacity-70'
          return <button key={o.id} type="button" aria-pressed={o.id === picked} disabled={!!picked} className={`rounded-lg border border-slate-200 px-3 py-2 text-left dark:border-slate-700 ${tone}`} onClick={() => pick(o.id)}>{o.label}</button>
        })}
      </div>
      {picked && (
        <div role="status" className={`rounded-lg border p-2 ${picked === answer ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30' : 'border-red-300 bg-red-50 dark:bg-red-950/30'}`}>
          <p className="font-semibold">{picked === answer ? '✓ Correct' : '✗ Not quite'}</p>
          <p className="mt-1">{c.explain()}</p>
          <button type="button" className="btn-primary mt-2" onClick={next}>Next round →</button>
        </div>
      )}
    </section>
  )
}
