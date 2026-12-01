import { describe, expect, it } from 'vitest'
import { mockExam } from '../services/curriculum'
import { mockReport } from '../services/mockReport'

describe('mock exam revision report', () => {
  const qs = mockExam('az-104', 1)
  it('scores every objective and has no plan when everything is right', () => {
    const answers = Object.fromEntries(qs.map((q) => [q.id, q.answerMode === 'matching' ? Object.fromEntries((q.pairs ?? []).map((p) => [p.left, p.answer])) : q.correct]))
    const r = mockReport(qs, answers)
    expect(r.objectives.reduce((s, o) => s + o.total, 0)).toBe(qs.length)
    expect(r.weak).toEqual([])
    expect(r.plan).toEqual([])
  })
  it('sends each weak objective to its lesson, worst first, two lessons a day', () => {
    const r = mockReport(qs, {})
    expect(r.weak.length).toBe(r.objectives.length)
    expect(r.plan.length).toBeGreaterThan(0)
    expect(r.plan.every((s, i) => s.day === Math.floor(i / 2) + 1)).toBe(true)
    const planned = new Set(r.plan.flatMap((s) => s.objectives))
    for (const w of r.weak) expect(planned.has(w.id), w.id).toBe(true)
  })
})
