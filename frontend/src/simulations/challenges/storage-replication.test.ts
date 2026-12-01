import { describe, expect, it } from 'vitest'
import { challenges } from './storage-replication'

const byId = (id: string) => challenges.find((c) => c.id === id)!

describe('storage-replication challenges', () => {
  it('has 8–12 rounds with unique ids and both kinds', () => {
    expect(challenges.length).toBeGreaterThanOrEqual(8)
    expect(challenges.length).toBeLessThanOrEqual(12)
    expect(new Set(challenges.map((c) => c.id)).size).toBe(challenges.length)
    expect(challenges.some((c) => c.kind === 'predict')).toBe(true)
    expect(challenges.some((c) => c.kind === 'fix')).toBe(true)
  })
  it.each(challenges.map((c) => [c.id, c] as const))('%s: answer is an option, explanation is not empty', (_, c) => {
    const ids = c.options.map((o) => o.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain(c.answer())
    expect(c.explain().trim().length).toBeGreaterThan(0)
    expect(c.setup.length).toBeGreaterThan(0)
  })
  it('spot checks: the engine still teaches the documented behaviour', () => {
    expect(byId('rep-lrs-zone').answer()).toBe('unavailable')
    expect(byId('rep-zrs-zone').answer()).toBe('available')
    expect(byId('rep-zrs-region').answer()).toBe('unavailable')
    expect(byId('rep-ragrs-region').answer()).toBe('available-from-secondary')
    expect(byId('rep-grs-region').answer()).toBe('unavailable')
    expect(byId('rep-grs-region-loss').answer()).toBe('possible-recent-writes')
    expect(byId('rep-fix-goal').answer()).toBe('RA-GZRS')
    expect(byId('rep-ragzrs-copies').answer()).toBe('5')
  })
})
