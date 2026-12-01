import { describe, expect, it } from 'vitest'
import evidence from '../../../docs/az104-upgrade/evidence.json'
import notes from '../../../docs/az104-upgrade/review-notes.json'
import { allLessons, allObjectives, handsOnDetails, labs, caseStudiesFor, caseStudyQuestions, findCaseStudy, findObjective, mockExam, mockExamNumbers, mockQuestions, questions, questionsFor, registries } from '../services/curriculum'

// Structural checks on the upgrade records. They prove the records are consistent, not that the content is accurate.
describe('AZ-104 upgrade records', () => {
  it('every evidence claim points to a real lesson, objective and Microsoft source, with a known status', () => {
    for (const c of evidence.claims) {
      expect(allLessons.some((l) => l.id === c.lessonId), c.lessonId).toBe(true)
      expect(findObjective(c.objectiveId), c.objectiveId).toBeTruthy()
      expect(c.source).toMatch(/^https:\/\/learn\.microsoft\.com\//)
      expect(['verified-docs', 'needs-human-review']).toContain(c.status)
      expect(c.verifiedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('review notes cover real lessons, score 0–10, never claim human verification', () => {
    for (const [id, n] of Object.entries(notes as Record<string, { technicalAccuracy: number; reviewer: string; classification: string }>)) {
      expect(allLessons.some((l) => l.id === id), id).toBe(true)
      expect(n.technicalAccuracy).toBeGreaterThanOrEqual(0)
      expect(n.technicalAccuracy).toBeLessThanOrEqual(10)
      expect(n.reviewer).toMatch(/^AI/)
      expect(['KEEP', 'IMPROVE', 'REGENERATE']).toContain(n.classification)
    }
  })
})

describe('reserved mock-exam pool', () => {
  it('never leaks into practice, lessons or review', () => {
    const reserved = new Set(mockQuestions.map((q) => q.id))
    expect(questions.some((q) => reserved.has(q.id))).toBe(false)
    expect(questionsFor('az-104').some((q) => reserved.has(q.id))).toBe(false)
    expect(mockQuestions.every((q) => q.pool === 'mock')).toBe(true)
  })
})

describe('AZ-104 stage 7: question bank, case studies, mock exams', () => {
  it('every objective has at least 6 practice questions', () => {
    const short = allObjectives('az-104').filter((o) => questionsFor('az-104', [o.id]).length < 6).map((o) => o.id)
    expect(short).toEqual([])
  })

  it('has 20+ case studies, each with at least 4 questions that point back to it', () => {
    const cases = caseStudiesFor('az-104')
    expect(cases.length).toBeGreaterThanOrEqual(20)
    for (const c of cases) {
      expect(caseStudyQuestions(c.id).length, c.id).toBeGreaterThanOrEqual(4)
      for (const o of c.objectiveIds) expect(findObjective(o), o).toBeTruthy()
    }
    for (const q of [...questions, ...mockQuestions]) if (q.caseStudy) expect(findCaseStudy(q.caseStudy), q.id).toBeTruthy()
  })

  it('has five full mock exams of 40–60 questions, weighted like the official outline', () => {
    expect(mockExamNumbers('az-104')).toEqual([1, 2, 3, 4, 5])
    const domains = registries['az-104'].domains
    for (const n of [1, 2, 3, 4, 5]) {
      const qs = mockExam('az-104', n)
      expect(qs.length).toBeGreaterThanOrEqual(40)
      expect(qs.length).toBeLessThanOrEqual(60)
      for (const d of domains) {
        const [lo, hi] = d.weight.split(/[–-]/).map((x) => parseInt(x, 10))
        const share = (100 * qs.filter((q) => q.objectiveId.startsWith(d.id + '.')).length) / qs.length
        expect(share, `mock ${n} ${d.id}`).toBeGreaterThanOrEqual(lo! - 2)
        expect(share, `mock ${n} ${d.id}`).toBeLessThanOrEqual(hi! + 2)
      }
    }
  })

  it('every objective appears in at least one mock exam', () => {
    const covered = new Set(mockQuestions.filter((q) => q.exam === 'az-104').map((q) => q.objectiveId))
    expect(allObjectives('az-104').filter((o) => !covered.has(o.id)).map((o) => o.id)).toEqual([])
  })
})

describe('AZ-104 stage 8: lab details', () => {
  it('every real-Azure lab lists permissions, licences, tiers, limits, results, failures and an independent challenge', () => {
    for (const l of allLessons.filter((x) => x.exam === 'az-104' && x.handsOn)) {
      const d = handsOnDetails(l.id)
      expect(d, l.id).toBeTruthy()
      for (const k of ['permissions', 'prerequisites', 'tiers', 'regionQuota', 'expected'] as const) expect(d![k].length, `${l.id} ${k}`).toBeGreaterThan(0)
      expect(d!.failures.length, l.id).toBeGreaterThan(0)
      expect(d!.challenge.goal && d!.challenge.successCriteria.length, l.id).toBeTruthy()
      expect(d!.executionVerified, `${l.id}: only true after a real run`).toBe(false)
    }
  })

  it('has troubleshooting challenges in real Azure as well as in the sandbox', () => {
    const n = allLessons.filter((x) => x.exam === 'az-104' && handsOnDetails(x.id)?.troubleshoot).length
    expect(n).toBeGreaterThanOrEqual(10)
  })

  it('sandbox labs describe real-Azure prerequisites and are not marked as executed', () => {
    for (const l of labs.filter((x) => x.exam === 'az-104')) {
      expect(l.realAzure.prerequisites?.length, l.id).toBeGreaterThan(0)
      expect(l.realAzure.tiers?.length, l.id).toBeGreaterThan(0)
      expect(l.realAzure.expected?.length, l.id).toBeGreaterThan(0)
      expect(l.realAzure.executionVerified, l.id).toBe(false)
    }
  })
})
