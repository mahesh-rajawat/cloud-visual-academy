import { describe, expect, it } from 'vitest'
import type { ProgressData } from '../hooks/useProgress'
import type { AttemptSummary, MasteryInfo } from '../services/api'
import { allObjectives, caseStudiesFor, caseStudyQuestions, labs, mockExam, questionsFor } from '../services/curriculum'
import { isConfigQuestion, readiness } from '../services/readiness'

const EMPTY: ProgressData = { lessons: [], mastery: { 'az-900': {}, 'az-104': {}, 'az-305': {}, 'ai-901': {}, 'aws-clf-c02': {}, 'aws-saa-c03': {} }, sessions: [], due: [], upcoming: [] }
const row = (questionId: string, correct: boolean, mode: string): AttemptSummary => ({ questionId, objectiveId: 'x', attempts: 1, firstCorrect: correct, firstMode: mode, latestCorrect: correct, latestMode: mode, lastAttemptAt: '' })

function fullData(masteryValue: number): ProgressData {
  const objs = allObjectives('az-104')
  const m: MasteryInfo = { attempts: 5, mastery: masteryValue, status: 'proficient', repeatedMistakes: 0, confidentWrong: 0, lastAttemptAt: '' }
  return {
    ...EMPTY,
    lessons: [{ exam: 'az-104', lesson_id: 'all', objective_ids: objs.map((o) => o.id), seconds_spent: 1, completed: true, lab_passed: true, last_studied_at: '' }],
    mastery: { ...EMPTY.mastery, 'az-104': Object.fromEntries(objs.map((o) => [o.id, m])) },
  }
}

function fullRows(mocks: number[]): AttemptSummary[] {
  return [
    ...labs.filter((l) => l.exam === 'az-104').map((l) => row(`lab:${l.id}`, true, 'lab')),
    ...mocks.flatMap((n) => mockExam('az-104', n).map((q) => row(q.id, true, 'mock'))),
    ...caseStudiesFor('az-104').flatMap((c) => caseStudyQuestions(c.id).map((q) => row(q.id, true, 'practice'))),
    ...questionsFor('az-104').filter(isConfigQuestion).map((q) => row(q.id, true, 'practice')),
  ]
}

describe('exam readiness', () => {
  it('meets nothing without evidence (finished lessons alone are not enough)', () => {
    const r = readiness('az-104', { ...fullData(0), mastery: EMPTY.mastery }, [])
    expect(r.ready).toBe(false)
    expect(r.criteria.find((c) => c.id === 'studied')!.met).toBe(true)
    expect(r.criteria.filter((c) => c.met)).toHaveLength(1)
  })

  it('is ready only when all six criteria are met', () => {
    const r = readiness('az-104', fullData(90), fullRows([1, 2, 3]))
    expect(r.criteria.map((c) => [c.id, c.met])).toEqual([['studied', true], ['domains', true], ['labs', true], ['mocks', true], ['cases', true], ['config', true]])
    expect(r.ready).toBe(true)
  })

  it('needs three different mock exams and counts only the first try', () => {
    expect(readiness('az-104', fullData(90), fullRows([1, 2])).ready).toBe(false)
    const retake = fullRows([1, 2, 3]).map((x) => (mockExam('az-104', 3).some((q) => q.id === x.questionId) ? { ...x, firstCorrect: false } : x))
    expect(readiness('az-104', fullData(90), retake).criteria.find((c) => c.id === 'mocks')!.met).toBe(false)
  })

  it('requires 80% mastery in every domain', () => {
    expect(readiness('az-104', fullData(79), fullRows([1, 2, 3])).criteria.find((c) => c.id === 'domains')!.met).toBe(false)
  })
})
