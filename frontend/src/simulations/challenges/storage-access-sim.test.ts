import { describe, expect, it } from 'vitest'
import { challenges } from './storage-access-sim'

const byId = (id: string) => challenges.find((c) => c.id === id)!

describe('storage-access-sim challenges', () => {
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
    expect(byId('sa-ip-not-listed').answer()).toBe('network')
    expect(byId('sa-private-endpoint').answer()).toBe('allowed')
    expect(byId('sa-owner-no-data-role').answer()).toBe('authorization')
    expect(byId('sa-rotated-key').answer()).toBe('authorization')
    expect(byId('sa-fix-after-rotation').answer()).toBe('new-sas')
    expect(byId('sa-expiry-now').answer()).toBe('authorization')
    expect(byId('sa-policy-deleted').answer()).toBe('authorization')
    expect(byId('sa-fix-shared-key-off').answer()).toBe('udsas')
    expect(byId('sa-same-region-ip-rule').answer()).toBe('network')
    expect(byId('sa-trusted-service').answer()).toBe('allowed')
  })
})
