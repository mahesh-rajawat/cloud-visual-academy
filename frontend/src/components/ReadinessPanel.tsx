import { Link } from 'react-router-dom'
import { Badge } from '../animations/primitives'
import { useAsync } from '../hooks/useAsync'
import { useProgress, weakObjectives } from '../hooks/useProgress'
import { api } from '../services/api'
import { useApp } from '../services/AppContext'
import { findObjective, lessonForObjective, registries } from '../services/curriculum'
import { readiness } from '../services/readiness'
import type { ExamSlug } from '../services/types'

const PRACTICE_ASSESSMENT: Record<string, string> = {
  'az-104': 'https://learn.microsoft.com/credentials/certifications/azure-administrator/',
  'az-305': 'https://learn.microsoft.com/credentials/certifications/azure-solutions-architect/',
}

/** Exam readiness: six recommended criteria, the weakest areas and what to do next. */
export function ReadinessPanel({ exam }: { exam: ExamSlug }) {
  const { online, progressVersion } = useApp()
  const { data } = useProgress()
  const rows = useAsync(() => (online ? api.attemptsSummary(exam) : Promise.resolve([])), [exam, online, progressVersion])
  const { criteria, ready } = readiness(exam, data, rows.data ?? [])
  const weak = weakObjectives(data, exam).sort((a, b) => (a.info.mastery ?? 0) - (b.info.mastery ?? 0)).slice(0, 8)
  const applicable = criteria.filter((c) => c.applies)
  const met = applicable.filter((c) => c.met).length
  return (
    <section className="card space-y-3 p-4" aria-labelledby="readiness-title">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="readiness-title" className="font-semibold">Exam readiness</h2>
        <Badge tone={ready ? 'allow' : 'muted'}>{met} of {applicable.length} criteria met</Badge>
      </div>
      {!online && <p className="text-sm text-amber-700 dark:text-amber-300">Progress is not saved on this read-only site, so readiness can't be measured here. Run the app with its backend to track it.</p>}
      <p className="text-sm">{ready
        ? `You meet all the recommended criteria for ${registries[exam].examCode}. Take Microsoft's free official Practice Assessment as a final, independent check before you book.`
        : 'Readiness is not based on finished lessons alone. Meet all the criteria below. They are study targets, not a promise of passing.'}</p>
      <ol className="space-y-2">
        {criteria.map((c) => (
          <li key={c.id} className={`rounded-lg border p-3 text-sm ${!c.applies ? 'border-dashed border-slate-200 opacity-70 dark:border-slate-700' : c.met ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30' : 'border-slate-200 dark:border-slate-700'}`}>
            <div className="flex flex-wrap items-center gap-2">
              <span aria-hidden="true">{!c.applies ? '–' : c.met ? '✓' : '○'}</span>
              <span className="font-medium">{c.label}</span>
              <span className="sr-only">{!c.applies ? 'not applicable' : c.met ? 'met' : 'not met yet'}</span>
              <span className="ml-auto text-xs text-slate-500">{c.status}</span>
            </div>
            {c.applies && !c.met && c.detail.length > 0 && <ul className="ml-6 mt-1 list-disc text-xs text-slate-600 dark:text-slate-400">{c.detail.map((d) => <li key={d}>{d}</li>)}</ul>}
            {c.applies && !c.met && c.remedies.length > 0 && (
              <p className="ml-6 mt-1 text-xs">Next: {c.remedies.map((r, i) => <span key={r.to}>{i > 0 && ' · '}<Link className="text-sky-700 underline dark:text-sky-400" to={r.to}>{r.label}</Link></span>)}</p>
            )}
          </li>
        ))}
      </ol>
      {weak.length > 0 && (
        <div className="text-sm">
          <h3 className="font-semibold">Weakest objectives</h3>
          <ul className="ml-5 list-disc">
            {weak.map((w) => {
              const l = lessonForObjective(w.id)
              return (
                <li key={w.id}>
                  {findObjective(w.id)?.objective.text} ({w.info.mastery}%{w.info.confidentWrong ? `, ${w.info.confidentWrong} sure-but-wrong` : ''})
                  {l && <> · <Link className="text-sky-700 underline dark:text-sky-400" to={`/lesson/${l.id}`}>re-study</Link></>}
                  {' · '}<Link className="text-sky-700 underline dark:text-sky-400" to={`/practice?exam=${exam}&mode=topic&scope=${w.id.split('.').slice(0, 2).join('.')}`}>practise</Link>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      <p className="text-xs text-slate-500">
        Final check: Microsoft's free <a className="text-sky-700 underline dark:text-sky-400" href={PRACTICE_ASSESSMENT[exam] ?? 'https://learn.microsoft.com/credentials/'} target="_blank" rel="noreferrer">official Practice Assessment</a> (on the certification page, under "Practice for the exam") uses questions written by Microsoft. These criteria only reflect questions and labs on this platform and can't predict the official result.
      </p>
    </section>
  )
}
