import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { findObjective, labs } from '../../services/curriculum'
import type { Domain } from '../labs/schema'
import { savedLabIds } from '../engine/store'

export const DOMAIN_LABEL: Record<Domain, string> = {
  'identity-governance': 'Identity and governance',
  storage: 'Storage',
  compute: 'Compute',
  networking: 'Virtual networking',
  'monitoring-recovery': 'Monitoring and recovery',
}

export function SimulationBanner() {
  return (
    <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
      <strong>Educational simulation.</strong> Everything here runs in your browser. Resources are not real Azure resources, nothing is billed, and no Azure sign-in is used. Behaviour follows Microsoft's documented rules; what isn't simulated says so.
    </p>
  )
}

export default function SandboxHome() {
  const [saved, setSaved] = useState<string[]>([])
  useEffect(() => { void savedLabIds().then(setSaved) }, [])
  const domains = Object.keys(DOMAIN_LABEL) as Domain[]
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Azure sandbox labs</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">Practise AZ-104 tasks without a subscription. Build and fix configurations in a simulated portal or terminal, send test requests to see what happens, and get your work checked.</p>
        <SimulationBanner />
        <ul className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <li className="card p-2"><strong>Guided:</strong> step-by-step, check each task as you go.</li>
          <li className="card p-2"><strong>Challenge:</strong> only the requirements; hints if you ask.</li>
          <li className="card p-2"><strong>Troubleshoot:</strong> something is broken; find and fix it.</li>
          <li className="card p-2"><strong>Exam:</strong> timed, no hints, results at the end.</li>
        </ul>
      </header>
      {domains.map((d) => {
        const list = labs.filter((l) => l.domain === d)
        if (!list.length) return null
        return (
          <section key={d} aria-labelledby={`d-${d}`}>
            <h2 id={`d-${d}`} className="mb-2 font-semibold">{DOMAIN_LABEL[d]}</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {list.map((l) => (
                <Link key={l.id} to={`/sandbox/lab/${l.id}`} className="card block p-4 hover:border-sky-400">
                  <p className="font-medium">{l.title}</p>
                  <p className="mt-1 text-xs text-slate-500">{l.kind === 'troubleshoot' ? 'Troubleshooting' : 'Build'} · {l.difficulty} · about {l.minutes} min{saved.includes(l.id) ? ' · in progress' : ''}</p>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{l.scenario}</p>
                  <p className="mt-2 text-xs text-slate-500">{l.objectiveIds.map((o) => `${o} ${findObjective(o)?.objective.text ?? ''}`).join(' · ')}</p>
                </Link>
              ))}
            </div>
          </section>
        )
      })}
      <p className="text-xs text-slate-500">These are the first {labs.length} pilot labs. More labs are added once the engine has been proven on these.</p>
    </div>
  )
}
