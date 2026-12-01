import { useState } from 'react'
import { Badge } from '../animations/primitives'
import type { HandsOnDetails } from '../services/types'
import { Rich } from './RichText'

const List = ({ title, items }: { title: string; items: string[] }) =>
  items.length ? <div><h4 className="font-semibold">{title}</h4><ul className="ml-5 list-disc">{items.map((x) => <li key={x}><Rich text={x} /></li>)}</ul></div> : null

/** Shows that a lab has not been run end to end in real Azure. Never claims a pass from instructions alone. */
export function ExecutionBadge({ verified }: { verified: boolean }) {
  return verified ? <Badge tone="allow">Run in real Azure</Badge> : <Badge tone="muted">Not yet run in real Azure</Badge>
}

/** Planning facts for the real-Azure lab: objective, permissions, licences, tiers, region limits. */
export function LabPlanning({ d }: { d: HandsOnDetails }) {
  return (
    <details className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
      <summary className="cursor-pointer font-semibold">Plan this lab: permissions, licences, tiers and limits</summary>
      <div className="mt-2 grid gap-3 md:grid-cols-2">
        <p className="md:col-span-2"><span className="font-semibold">You will be able to:</span> <Rich text={d.learningObjective} /></p>
        <List title="Permissions you need" items={d.permissions} />
        <List title="Subscription and licences" items={d.prerequisites} />
        <List title="Tiers used" items={d.tiers} />
        <List title="Region and quota" items={d.regionQuota} />
      </div>
    </details>
  )
}

/** What success looks like, plus common failures and fixes. */
export function LabResults({ d }: { d: HandsOnDetails }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <List title="Expected results" items={d.expected} />
      {d.failures.length > 0 && (
        <div><h4 className="font-semibold">If it fails</h4>
          <ul className="ml-5 list-disc">{d.failures.map((f) => <li key={f.problem}><Rich text={f.problem} /> <span className="text-slate-600 dark:text-slate-300">→ <Rich text={f.fix} /></span></li>)}</ul>
        </div>
      )}
    </div>
  )
}

/** Independent and troubleshooting challenges: outcome only, then hints and the answer on request. */
export function LabChallenges({ d }: { d: HandsOnDetails }) {
  const [hints, setHints] = useState(0)
  const [showFix, setShowFix] = useState(false)
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 dark:border-indigo-800 dark:bg-indigo-950/30">
        <h3 className="font-semibold">Independent challenge <span className="text-xs font-normal text-slate-500">(no steps: build it yourself)</span></h3>
        <p className="mt-1"><Rich text={d.challenge.goal} /></p>
        <List title="Requirements" items={d.challenge.requirements} />
        <List title="Prove it works" items={d.challenge.successCriteria} />
      </div>
      {d.troubleshoot && (
        <div className="rounded-lg border border-orange-200 bg-orange-50 p-3 dark:border-orange-800 dark:bg-orange-950/30">
          <h3 className="font-semibold">Troubleshooting challenge</h3>
          <p className="mt-1"><Rich text={d.troubleshoot.scenario} /></p>
          <List title="Break it on purpose (in your lab only)" items={d.troubleshoot.breakIt} />
          {d.troubleshoot.hints.slice(0, hints).map((h, i) => <p key={h} className="mt-1 text-xs">Hint {i + 1}: <Rich text={h} /></p>)}
          <div className="mt-2 flex flex-wrap gap-2">
            {hints < d.troubleshoot.hints.length && <button type="button" className="btn-ghost text-xs" onClick={() => setHints(hints + 1)}>Show a hint</button>}
            <button type="button" className="btn-ghost text-xs" onClick={() => setShowFix(!showFix)}>{showFix ? 'Hide the answer' : 'Show the answer'}</button>
          </div>
          {showFix && <List title="What was wrong" items={d.troubleshoot.solution} />}
        </div>
      )}
    </div>
  )
}
