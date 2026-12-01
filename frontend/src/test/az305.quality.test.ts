import { describe, expect, it } from 'vitest'
import objectives from '@curriculum/az-305/objectives.json'
import questionsJson from '@curriculum/az-305/questions.json'
import type { CaseStudy, HandsOnDetails, Lesson, Question, Registry } from '../services/types'

// AZ-305 is hidden by default (VITE_EXAMS), so these checks read the content files directly.
const reg = objectives as Registry
const qs = questionsJson as Question[]
const lessons = Object.values(import.meta.glob<Lesson>('../../../curriculum/az-305/lessons/*.json', { eager: true, import: 'default' }))
const cases = Object.values(import.meta.glob<Omit<CaseStudy, 'exam'>[]>('../../../curriculum/az-305/case-studies.json', { eager: true, import: 'default' })).flat()
const handsOn = new Map(Object.values(import.meta.glob<HandsOnDetails>('../../../curriculum/az-305/hands-on/*.json', { eager: true, import: 'default' })).map((h) => [h.lessonId, h]))
const objIds = reg.domains.flatMap((d) => d.skills.flatMap((s) => s.objectives.map((o) => o.id)))
const practice = qs.filter((q) => q.pool !== 'mock')
const mock = qs.filter((q) => q.pool === 'mock')

describe('AZ-305 upgrade: questions', () => {
  it('every objective has at least 6 practice questions', () => {
    expect(objIds.filter((id) => practice.filter((q) => q.objectiveId === id).length < 6)).toEqual([])
  })
  it('every option is explained; wrong answers say why they fail', () => {
    for (const q of qs) {
      expect(q.explanation.length, q.id).toBeGreaterThanOrEqual(60)
      if (q.answerMode === 'single' || q.answerMode === 'multiple')
        for (const o of q.options) if (!q.correct.includes(o.id)) expect(o.explanation.length, `${q.id} ${o.id}`).toBeGreaterThanOrEqual(20)
    }
  })
  it('has 20+ case studies, each with 4+ questions', () => {
    expect(cases.length).toBeGreaterThanOrEqual(20)
    for (const c of cases) expect(practice.filter((q) => q.caseStudy === c.id).length, c.id).toBeGreaterThanOrEqual(4)
  })
  it('has five mock exams of 40–60 questions, weighted like the official outline, covering every objective', () => {
    for (const n of [1, 2, 3, 4, 5]) {
      const m = mock.filter((q) => q.mockExam === n)
      expect(m.length).toBeGreaterThanOrEqual(40)
      expect(m.length).toBeLessThanOrEqual(60)
      for (const d of reg.domains) {
        const [lo, hi] = d.weight.split(/[–-]/).map((x) => parseInt(x, 10))
        const share = (100 * m.filter((q) => q.objectiveId.startsWith(d.id + '.')).length) / m.length
        expect(share, `mock ${n} ${d.id}`).toBeGreaterThanOrEqual(lo! - 2)
        expect(share, `mock ${n} ${d.id}`).toBeLessThanOrEqual(hi! + 2)
      }
    }
    const covered = new Set(mock.map((q) => q.objectiveId))
    expect(objIds.filter((id) => !covered.has(id))).toEqual([])
  })
})

describe('AZ-305 upgrade: lessons and labs', () => {
  it('every lesson has 3+ traps, 2+ worked examples and 2+ comparisons', () => {
    for (const l of lessons) {
      expect(l.misconceptions.length, l.id).toBeGreaterThanOrEqual(3)
      expect(l.example.body.length, l.id).toBeGreaterThanOrEqual(2)
      expect(l.comparisons.length, l.id).toBeGreaterThanOrEqual(2)
    }
  })
  it('every real-Azure lab has planning details and an independent challenge, and is not marked as run', () => {
    for (const l of lessons.filter((x) => x.handsOn)) {
      const d = handsOn.get(l.id)
      expect(d, l.id).toBeTruthy()
      expect(d!.permissions.length && d!.prerequisites.length && d!.expected.length && d!.failures.length, l.id).toBeTruthy()
      expect(d!.challenge.goal, l.id).toBeTruthy()
      expect(d!.executionVerified, l.id).toBe(false)
    }
  })
})
