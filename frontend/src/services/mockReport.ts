import { isCorrect, type Answer } from './exam'
import { findObjective, labsForObjective, lessonForObjective } from './curriculum'
import type { Question } from './types'

export interface ObjectiveScore { id: string; text: string; ok: number; total: number; pct: number }
export interface RevisionStep { day: number; lessonId: string; lessonTitle: string; objectives: string[]; labs: Array<{ id: string; title: string }>; practiceScope: string }

/**
 * After a timed exam: score per objective, the weakest objectives, and a short revision plan that sends the learner
 * to the lesson and lab for each weak objective (worst first, two lessons a day).
 */
export function mockReport(questions: Question[], answers: Record<string, Answer>) {
  const by = new Map<string, ObjectiveScore>()
  for (const q of questions) {
    const s = by.get(q.objectiveId) ?? { id: q.objectiveId, text: findObjective(q.objectiveId)?.objective.text ?? q.objectiveId, ok: 0, total: 0, pct: 0 }
    s.total += 1
    if (isCorrect(q, answers[q.id])) s.ok += 1
    by.set(q.objectiveId, s)
  }
  const objectives = [...by.values()].map((s) => ({ ...s, pct: Math.round((100 * s.ok) / s.total) })).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
  const weak = objectives.filter((o) => o.ok < o.total).sort((a, b) => a.pct - b.pct || b.total - a.total)
  const lessons = new Map<string, RevisionStep>()
  for (const o of weak) {
    const l = lessonForObjective(o.id)
    if (!l) continue
    const step = lessons.get(l.id) ?? { day: 0, lessonId: l.id, lessonTitle: l.title, objectives: [], labs: [], practiceScope: o.id.split('.').slice(0, 2).join('.') }
    step.objectives.push(o.id)
    for (const lab of labsForObjective(o.id)) if (!step.labs.some((x) => x.id === lab.id)) step.labs.push({ id: lab.id, title: lab.title })
    lessons.set(l.id, step)
  }
  const plan = [...lessons.values()].map((s, i) => ({ ...s, day: Math.floor(i / 2) + 1 }))
  return { objectives, weak, plan }
}
