import { describe, expect, it } from 'vitest'
import { challenges } from './subnet-calculator'

const byId = (id: string) => challenges.find((c) => c.id === id)!

describe('subnet-calculator challenges', () => {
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
    expect(byId('sn-usable-24').answer()).toBe('251')
    expect(byId('sn-usable-29').answer()).toBe('3')
    expect(byId('sn-30-allowed').answer()).toBe('no')
    expect(byId('sn-first-usable').answer()).toBe('10.0.1.4')
    expect(byId('sn-last-usable-26').answer()).toBe('10.0.2.62')
    expect(byId('sn-overlap').answer()).toBe('overlap')
    expect(byId('sn-outside').answer()).toBe('outside')
    expect(byId('sn-adjacent').answer()).toBe('ok')
    expect(byId('sn-peer-overlap').answer()).toBe('no')
    expect(byId('sn-fix-size').answer()).toBe('/26')
    expect(byId('sn-misaligned').answer()).toBe('10.0.1.0/24')
  })
})
