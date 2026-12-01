import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Rich } from '../../components/RichText'
import { api } from '../../services/api'
import { useApp } from '../../services/AppContext'
import { findLab, findLesson, findObjective, type Lab } from '../../services/curriculum'
import { buildState } from '../engine/seed'
import { deleteLab, loadLab, saveLab, type LabSession } from '../engine/store'
import type { SandboxState } from '../engine/types'
import type { Mode } from '../labs/schema'
import { gradeLab, gradeTask, type LabResult, type TaskResult } from '../labs/validate'
import { Portal } from './Portal'
import { DOMAIN_LABEL, SimulationBanner } from './SandboxHome'
import { Terminal } from './Terminal'
import { Tools } from './Tools'
import { TraceView } from './TraceView'

const MODE_LABEL: Record<Mode, string> = { guided: 'Guided', challenge: 'Challenge', troubleshoot: 'Troubleshoot', exam: 'Exam' }

export function modesFor(lab: Lab): Mode[] {
  return lab.kind === 'troubleshoot' ? ['troubleshoot', 'guided', 'exam'] : ['guided', 'challenge', 'exam']
}

const freshSession = (lab: Lab, mode: Mode): LabSession => ({ mode, startedAt: Date.now(), hintsShown: {}, ...(mode === 'exam' ? { examEndsAt: Date.now() + lab.examMinutes * 60_000 } : {}) })

/** Skill ID (for the practice page) from an objective ID: AZ104-4.2.1 → AZ104-4.2. */
const skillOf = (objectiveId: string) => objectiveId.split('.').slice(0, 2).join('.')

export default function SandboxLab() {
  const { labId = '' } = useParams()
  const lab = findLab(labId)
  if (!lab) return <p>Lab not found. <Link className="underline" to="/sandbox">All sandbox labs</Link></p>
  return <LabWorkspace key={lab.id} lab={lab} />
}

function LabWorkspace({ lab }: { lab: Lab }) {
  const [params, setParams] = useSearchParams()
  const modes = modesFor(lab)
  const mode = (modes.includes(params.get('mode') as Mode) ? params.get('mode') : modes[0]) as Mode
  const { online } = useApp()
  const [state, setState] = useState<SandboxState | null>(null)
  const [session, setSession] = useState<LabSession | null>(null)
  const [tab, setTab] = useState<'portal' | 'terminal' | 'tools'>('portal')
  const [taskResults, setTaskResults] = useState<Record<string, TaskResult>>({})
  const [result, setResult] = useState<LabResult | null>(null)
  const [now, setNow] = useState(Date.now())
  const recorded = useRef(false)

  // Load the saved environment for this lab and mode, or build it from the lab file.
  useEffect(() => {
    let live = true
    void loadLab(lab.id).then((saved) => {
      if (!live) return
      if (saved && saved.session.mode === mode && !saved.session.submitted) { setState(saved.state); setSession(saved.session) }
      else { setState(buildState(lab.seed)); setSession(freshSession(lab, mode)) }
      setTaskResults({}); setResult(null); recorded.current = false
    })
    return () => { live = false }
  }, [lab, mode])

  const persist = useCallback((s: SandboxState, sess: LabSession) => { void saveLab({ labId: lab.id, state: s, session: sess }) }, [lab.id])
  const change = (s: SandboxState) => { setState(s); if (session) persist(s, session) }

  const submit = useCallback((final: SandboxState, sess: LabSession) => {
    const r = gradeLab(final, lab)
    setResult(r)
    const done = { ...sess, submitted: true }
    setSession(done)
    persist(final, done)
    // Results go to the app's single progress system: one attempt per objective, like a question.
    if (online && sess.mode !== 'guided' && !recorded.current) {
      recorded.current = true
      const seconds = Math.round((Date.now() - sess.startedAt) / 1000)
      for (const objective of lab.objectiveIds) void api.attempt({ exam: lab.exam, question_id: `lab:${lab.id}`, objective_id: objective, correct: r.percent === 100, confidence: 2, seconds, mode: 'lab' }).catch(() => undefined)
    }
  }, [lab, online, persist])

  const exam = mode === 'exam' && !session?.submitted
  useEffect(() => {
    if (!exam) return
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [exam])
  useEffect(() => { if (exam && session?.examEndsAt && now >= session.examEndsAt && state) submit(state, session) }, [exam, now, session, state, submit])

  if (!state || !session) return <p>Loading the lab…</p>

  const reset = () => {
    if (!window.confirm('Reset this lab? Your changes to the simulated environment are lost.')) return
    void deleteLab(lab.id)
    const s = buildState(lab.seed), sess = freshSession(lab, mode)
    setState(s); setSession(sess); setTaskResults({}); setResult(null); recorded.current = false
    persist(s, sess)
  }
  const showHint = (taskId: string) => {
    const sess = { ...session, hintsShown: { ...session.hintsShown, [taskId]: (session.hintsShown[taskId] ?? 0) + 1 } }
    setSession(sess); persist(state, sess)
  }
  const submitted = !!session.submitted
  const left = session.examEndsAt ? Math.max(0, Math.round((session.examEndsAt - now) / 1000)) : 0

  return (
    <div className="space-y-4">
      <header className="space-y-2">
        <p className="text-xs text-slate-500"><Link className="underline" to="/sandbox">Sandbox labs</Link> · {DOMAIN_LABEL[lab.domain]}</p>
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-[min(100%,28rem)] flex-1">
            <h1 className="text-2xl font-semibold">{lab.title}</h1>
            <p className="text-xs text-slate-500">{lab.kind === 'troubleshoot' ? 'Troubleshooting lab' : 'Build lab'} · {lab.difficulty} · about {lab.minutes} min · {lab.objectiveIds.map((o) => `${o}: ${findObjective(o)?.objective.text ?? ''}`).join(' · ')}</p>
          </div>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Lab mode">
            {modes.map((m) => <button key={m} type="button" aria-pressed={mode === m} className={mode === m ? 'btn-primary' : 'btn-ghost'} onClick={() => setParams({ mode: m })}>{MODE_LABEL[m]}</button>)}
          </div>
          <button type="button" className="btn-ghost" onClick={reset}>Reset lab</button>
        </div>
        <SimulationBanner />
        {exam && <p role="timer" className="rounded bg-sky-50 px-3 py-1.5 text-sm font-medium text-sky-900 dark:bg-sky-950/50 dark:text-sky-200">Exam mode: {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} left. Hints, solutions and task checks unlock after you submit.</p>}
      </header>

      <div className="grid gap-4 xl:grid-cols-[400px_minmax(0,1fr)]">
        <aside className="space-y-3 text-sm" aria-label="Lab brief">
          <section className="card space-y-2 p-4">
            <h2 className="font-semibold">Scenario</h2>
            <p>{lab.scenario}</p>
            <details><summary className="cursor-pointer text-xs font-semibold">What already exists</summary><ul className="ml-5 mt-1 list-disc text-xs">{lab.environment.map((e) => <li key={e}>{e}</li>)}</ul></details>
            <details><summary className="cursor-pointer text-xs font-semibold">You should already know</summary><ul className="ml-5 mt-1 list-disc text-xs">{lab.prerequisites.map((e) => <li key={e}>{e}</li>)}</ul></details>
            {mode !== 'guided' && <div><p className="text-xs font-semibold">Requirements</p><ul className="ml-5 list-disc text-xs">{lab.requirements.map((r) => <li key={r}>{r}</li>)}</ul></div>}
          </section>
          <TaskList lab={lab} mode={mode} state={state} session={session} submitted={submitted} results={taskResults} onCheck={(id) => setTaskResults({ ...taskResults, [id]: gradeTask(state, lab.tasks.find((t) => t.id === id)!) })} onHint={showHint} />
          <button type="button" className="btn-primary w-full" disabled={submitted} onClick={() => submit(state, session)}>{submitted ? 'Submitted' : mode === 'exam' ? 'Submit exam' : 'Check my work and finish'}</button>
        </aside>

        <section className="min-w-0 space-y-3" aria-label="Lab workspace">
          <div className="flex flex-wrap gap-1" role="tablist">
            {([['portal', 'Portal'], ['terminal', 'Cloud Shell (simulated)'], ['tools', 'Test tools']] as const).map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'btn-primary' : 'btn-ghost'} onClick={() => setTab(k)}>{l}</button>)}
          </div>
          <div className={tab === 'portal' ? '' : 'hidden'}><Portal state={state} onChange={change} focus={lab.services} /></div>
          <div className={tab === 'terminal' ? '' : 'hidden'}><Terminal state={state} onChange={change} /></div>
          {tab === 'tools' && <Tools state={state} />}
        </section>
      </div>

      {result && <Results lab={lab} result={result} />}
      <Related lab={lab} />
    </div>
  )
}

function TaskList({ lab, mode, state, session, submitted, results, onCheck, onHint }: {
  lab: Lab; mode: Mode; state: SandboxState; session: LabSession; submitted: boolean; results: Record<string, TaskResult>; onCheck: (id: string) => void; onHint: (id: string) => void
}) {
  void state
  const canCheck = mode !== 'exam' || submitted
  return (
    <section className="card space-y-3 p-4" aria-labelledby="tasks-h">
      <div className="flex items-center justify-between">
        <h2 id="tasks-h" className="font-semibold">Tasks</h2>
        <p className="text-xs text-slate-500">{Object.values(results).filter((r) => r.passed).length} of {lab.tasks.length} checked OK</p>
      </div>
      <div className="h-1.5 rounded bg-slate-200 dark:bg-slate-800" aria-hidden><div className="h-1.5 rounded bg-emerald-500" style={{ width: `${(100 * Object.values(results).filter((r) => r.passed).length) / lab.tasks.length}%` }} /></div>
      <ol className="space-y-3">
        {lab.tasks.map((t, i) => {
          const r = results[t.id]
          const hints = session.hintsShown[t.id] ?? 0
          return (
            <li key={t.id} className="border-t border-slate-100 pt-2 dark:border-slate-800">
              <p className="font-medium">{i + 1}. {t.title} <span className="text-xs text-slate-500">({t.points} points)</span></p>
              {mode === 'guided' && <ol className="ml-5 mt-1 list-decimal text-xs">{t.steps.map((s) => <li key={s}><Rich text={s} /></li>)}</ol>}
              {(mode !== 'exam' || submitted) && hints > 0 && <ul className="mt-1 space-y-1 text-xs">{t.hints.slice(0, hints).map((h) => <li key={h} className="rounded bg-amber-50 px-2 py-1 dark:bg-amber-950/40">Hint: <Rich text={h} /></li>)}</ul>}
              <div className="mt-1 flex flex-wrap gap-2 text-xs">
                {canCheck && <button type="button" className="btn-ghost text-xs" onClick={() => onCheck(t.id)}>Check this task</button>}
                {mode !== 'exam' && hints < t.hints.length && <button type="button" className="btn-ghost text-xs" onClick={() => onHint(t.id)}>{hints ? 'Another hint' : 'Show a hint'}</button>}
              </div>
              {r && (
                <ul className="mt-1 space-y-1 text-xs">
                  {r.checks.map((c) => <li key={c.label} className={c.passed ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}>{c.passed ? '✓' : '✗'} {c.passed ? c.label : c.detail}</li>)}
                </ul>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function Results({ lab, result }: { lab: Lab; result: LabResult }) {
  return (
    <section className="card space-y-3 p-4" aria-labelledby="results-h">
      <h2 id="results-h" className="text-lg font-semibold">Result: {result.score} / {result.max} ({result.percent}%)</h2>
      <p className="text-sm">{result.percent === 100 ? 'Every requirement is met.' : 'Some requirements are not met yet. Read why below, fix the configuration and check again (Reset starts over).'}</p>
      {result.tasks.map((t) => {
        const task = lab.tasks.find((x) => x.id === t.taskId)!
        return (
          <div key={t.taskId} className="border-t border-slate-100 pt-2 text-sm dark:border-slate-800">
            <p className="font-medium">{t.passed ? '✓' : '✗'} {t.title}: {t.earned}/{t.points}</p>
            <ul className="text-xs">{t.checks.map((c) => <li key={c.label}>{c.passed ? '✓' : '✗'} {c.passed ? c.label : c.detail}</li>)}</ul>
            {t.checks.filter((c) => c.trace && !c.passed).slice(0, 1).map((c) => <div key={c.label} className="mt-2"><TraceView trace={c.trace!} /></div>)}
            <p className="mt-1 text-xs"><strong>Why:</strong> <Rich text={task.explanation} /></p>
            <details className="mt-1 text-xs"><summary className="cursor-pointer">Show a solution</summary>
              <p className="mt-1 font-semibold">Portal</p><ul className="ml-5 list-disc">{task.solution.portal.map((s) => <li key={s}>{s}</li>)}</ul>
              <p className="mt-1 font-semibold">Azure CLI</p>{task.solution.cli.map((s) => <pre key={s} className="mt-1 overflow-x-auto rounded bg-slate-900 p-2 text-slate-100">{s}</pre>)}
            </details>
          </div>
        )
      })}
      <div className="text-sm"><p className="font-semibold">Remember</p><p>{lab.wrapUp}</p></div>
      <div className="text-xs"><p className="font-semibold">Common mistakes this lab catches</p><ul className="ml-5 list-disc">{lab.failureScenarios.map((f) => <li key={f}>{f}</li>)}</ul></div>
    </section>
  )
}

function Related({ lab }: { lab: Lab }) {
  const lessons = lab.lessonIds.map((id) => findLesson(id)).filter(Boolean)
  const skills = [...new Set(lab.objectiveIds.map(skillOf))]
  return (
    <section className="grid gap-3 md:grid-cols-3" aria-label="Related learning">
      <div className="card p-4 text-sm">
        <p className="font-semibold">Study first</p>
        <ul className="mt-1 space-y-1">{lessons.map((l) => <li key={l!.id}><Link className="underline" to={`/lesson/${l!.id}`}>{l!.title}</Link><span className="text-xs text-slate-500"> (lesson and its animation)</span></li>)}</ul>
        <p className="mt-2 font-semibold">Practise questions</p>
        <ul className="mt-1">{skills.map((s) => <li key={s}><Link className="underline" to={`/practice?exam=${lab.exam}&mode=topic&scope=${s}`}>Questions for {s}</Link></li>)}</ul>
      </div>
      <div className="card p-4 text-sm">
        <p className="font-semibold">Microsoft Learn</p>
        <ul className="mt-1 space-y-1">{lab.docs.map((d) => <li key={d.url}><a className="underline" href={d.url} target="_blank" rel="noreferrer">{d.title}</a></li>)}</ul>
      </div>
      <details className="card p-4 text-sm">
        <summary className="cursor-pointer font-semibold">Do it in real Azure (optional)</summary>
        <p className="mt-2 text-xs text-slate-500">Separate from the simulation. Nothing here runs automatically, and the sandbox never asks for your Azure sign-in.</p>
        <p className="mt-2 font-semibold">Permissions</p><ul className="ml-5 list-disc text-xs">{lab.realAzure.permissions.map((p) => <li key={p}>{p}</li>)}</ul>
        <p className="mt-2 font-semibold">Steps</p><ol className="ml-5 list-decimal text-xs">{lab.realAzure.steps.map((p) => <li key={p}>{p}</li>)}</ol>
        <p className="mt-2 font-semibold">Check it</p>{lab.realAzure.verify.map((v) => <div key={v.command} className="text-xs"><pre className="mt-1 overflow-x-auto rounded bg-slate-900 p-2 text-slate-100">{v.command}</pre><p>Expect: {v.expect}</p></div>)}
        <p className="mt-2 text-xs"><strong>Cost:</strong> {lab.realAzure.cost}</p>
        {([['Subscription and licences', lab.realAzure.prerequisites], ['Tiers used', lab.realAzure.tiers], ['Region and quota', lab.realAzure.regionQuota], ['Expected results', lab.realAzure.expected]] as const).map(([t, items]) => items?.length ? <div key={t}><p className="mt-2 font-semibold">{t}</p><ul className="ml-5 list-disc text-xs">{items.map((x) => <li key={x}>{x}</li>)}</ul></div> : null)}
        {lab.realAzure.failures?.length ? <><p className="mt-2 font-semibold">If it fails</p><ul className="ml-5 list-disc text-xs">{lab.realAzure.failures.map((f) => <li key={f.problem}>{f.problem} → {f.fix}</li>)}</ul></> : null}
        <p className="mt-2 text-xs text-slate-500">{lab.realAzure.executionVerified ? 'These steps have been run end to end in a real subscription.' : 'Not yet run end to end in a real subscription: written from Microsoft documentation.'}</p>
        <p className="mt-2 font-semibold">Clean up</p>{lab.realAzure.cleanup.map((c) => <pre key={c} className="mt-1 overflow-x-auto rounded bg-slate-900 p-2 text-xs text-slate-100">{c}</pre>)}
      </details>
    </section>
  )
}
