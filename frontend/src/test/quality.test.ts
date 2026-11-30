import { describe, expect, it } from 'vitest'
import evidence from '../../../docs/az104-upgrade/evidence.json'
import notes from '../../../docs/az104-upgrade/review-notes.json'
import { allLessons, findObjective, mockQuestions, questions, questionsFor } from '../services/curriculum'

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
