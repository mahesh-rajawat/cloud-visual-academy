import { describe, expect, it } from 'vitest'
import { challenges } from './budget-sim'

const byId = (id: string) => challenges.find((c) => c.id === id)!

describe('budget-sim challenges', () => {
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
    expect(byId('budget-no-stop').answer()).toBe('email')
    expect(byId('budget-forecast-first').answer()).toBe('fc')
    expect(byId('budget-data-delay').answer()).toBe('11')
    expect(byId('budget-just-under').answer()).toBe('no')
    expect(byId('budget-forecast-false-alarm').answer()).toBe('false-alarm')
    expect(byId('budget-automation').answer()).toBe('under')
    expect(byId('budget-fix-action-group').answer()).toBe('fc-runbook')
    expect(byId('budget-fix-threshold').answer()).toBe('a90')
    expect(byId('budget-advisor-count').answer()).toBe('2')
    expect(byId('budget-advisor-kind').answer()).toBe('shutdown')
    expect(byId('budget-advisor-threshold').answer()).toBe('none')
  })
})
