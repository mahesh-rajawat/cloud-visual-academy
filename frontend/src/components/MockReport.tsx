import { Link } from 'react-router-dom'
import type { Answer } from '../services/exam'
import { mockReport } from '../services/mockReport'
import type { Question } from '../services/types'

/** Score per objective, weakest objectives and a day-by-day revision plan, shown after a timed exam. */
export function MockReport({ questions, answers }: { questions: Question[]; answers: Record<string, Answer> }) {
  const { objectives, weak, plan } = mockReport(questions, answers)
  const exam = questions[0]?.exam ?? 'az-104'
  return (
    <div className="mt-3 space-y-3 text-sm">
      <p className="text-xs text-slate-500">This is a raw percentage. Microsoft reports a scaled score from 1 to 1,000 (pass 700), which is not the same thing.</p>
      {plan.length > 0 && (
        <section aria-labelledby="plan-h">
          <h4 id="plan-h" className="font-semibold">Your revision plan</h4>
          <ol className="ml-5 list-decimal space-y-1">
            {plan.map((s) => (
              <li key={s.lessonId}>
                <span className="text-xs text-slate-500">Day {s.day}: </span>
                Re-study <Link className="text-sky-700 underline dark:text-sky-400" to={`/lesson/${s.lessonId}`}>{s.lessonTitle}</Link> ({s.objectives.join(', ')}), then{' '}
                <Link className="text-sky-700 underline dark:text-sky-400" to={`/practice?exam=${exam}&mode=topic&scope=${s.practiceScope}`}>practise this skill</Link>
                {s.labs.length > 0 && <> and do the lab {s.labs.map((l, i) => <span key={l.id}>{i > 0 && ', '}<Link className="text-sky-700 underline dark:text-sky-400" to={`/sandbox/lab/${l.id}`}>{l.title}</Link></span>)}</>}.
              </li>
            ))}
          </ol>
          <p className="mt-1 text-xs text-slate-500">After the plan, take a different mock exam. Retaking the same one isn't a fair test, because you've seen the questions.</p>
        </section>
      )}
      {weak.length > 0 && (
        <section aria-labelledby="weak-h">
          <h4 id="weak-h" className="font-semibold">Weakest concepts</h4>
          <ul className="ml-5 list-disc">{weak.slice(0, 8).map((o) => <li key={o.id}>{o.text} <span className="text-xs text-slate-500">({o.id}: {o.ok}/{o.total})</span></li>)}</ul>
        </section>
      )}
      <details>
        <summary className="cursor-pointer font-semibold">Score per objective ({objectives.length})</summary>
        <table className="mt-1 w-full text-xs">
          <thead><tr className="text-left text-slate-500"><th>Objective</th><th className="text-right">Score</th></tr></thead>
          <tbody>{objectives.map((o) => <tr key={o.id}><td>{o.id} {o.text}</td><td className={`text-right font-mono ${o.pct < 70 ? 'text-red-600' : ''}`}>{o.ok}/{o.total}</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  )
}
