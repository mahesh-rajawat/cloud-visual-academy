import { describe, expect, it } from 'vitest'
import { challenges } from './storage-data-sim'

const byId = (id: string) => challenges.find((c) => c.id === id)!

describe('storage-data-sim challenges', () => {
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
    expect(byId('data-lc-day30').answer()).toBe('Hot')
    expect(byId('data-lc-day31').answer()).toBe('Cool')
    expect(byId('data-lc-cheapest').answer()).toBe('deleted')
    expect(byId('data-early-deletion').answer()).toBe('20')
    expect(byId('data-read-archive').answer()).toBe('fail')
    expect(byId('data-rehydrate-12gb').answer()).toBe('slow')
    expect(byId('data-no-protection').answer()).toBe('no')
    expect(byId('data-softdelete-overwrite').answer()).toBe('yes')
    expect(byId('data-container-deleted').answer()).toBe('no')
    expect(byId('data-fix-ors').answer()).toBe('src-feed')
    expect(byId('data-ors-archive').answer()).toBe('no')
    expect(byId('data-share-file-deleted').answer()).toBe('no')
  })
})
