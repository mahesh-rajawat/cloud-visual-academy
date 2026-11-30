import { findCaseStudy } from '../services/curriculum'

/** The shared scenario for case-study questions, shown above the question like in the real exam. */
export function CaseStudyPanel({ id, open = true }: { id: string; open?: boolean }) {
  const cs = findCaseStudy(id)
  if (!cs) return null
  const section = (title: string, items: string[]) =>
    items.length > 0 && (
      <div>
        <p className="font-semibold">{title}</p>
        <ul className="ml-5 list-disc space-y-0.5">{items.map((x) => <li key={x}>{x}</li>)}</ul>
      </div>
    )
  return (
    <details className="mb-3 rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm dark:border-indigo-800 dark:bg-indigo-950/30" open={open}>
      <summary className="cursor-pointer font-semibold">Case study: {cs.title}</summary>
      <div className="mt-2 space-y-2">
        <p>{cs.overview}</p>
        {section('Current environment', cs.existing)}
        {section('Requirements', cs.requirements)}
        {section('Constraints', cs.constraints)}
      </div>
    </details>
  )
}
