import { describe, expect, it } from 'vitest'
import { challenges } from './identity-sim'

const byId = (id: string) => challenges.find((c) => c.id === id)!

describe('identity-sim challenges', () => {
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
    expect(byId('id-rule-precedence').answer()).toBe('yes')
    expect(byId('id-rule-case').answer()).toBe('yes')
    expect(byId('id-dynamic-add').answer()).toBe('refused')
    expect(byId('id-lic-group-no-location').answer()).toBe('active')
    expect(byId('id-lic-nested').answer()).toBe('none')
    expect(byId('id-lic-count').answer()).toBe('count')
    expect(byId('id-fix-usage-location').answer()).toBe('location')
    expect(byId('id-b2b-allowlist').answer()).toBe('blocked')
    expect(byId('id-fix-guest-inviter').answer()).toBe('role')
    expect(byId('id-sspr-admin').answer()).toBe('no')
    expect(byId('id-sspr-dynamic-scope').answer()).toBe('yes')
    expect(byId('id-fix-writeback').answer()).toBe('writeback')
  })
})
