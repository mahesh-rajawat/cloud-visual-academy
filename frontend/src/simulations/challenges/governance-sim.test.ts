import { describe, expect, it } from 'vitest'
import { challenges } from './governance-sim'

const byId = (id: string) => challenges.find((c) => c.id === id)!

describe('governance-sim challenges', () => {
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
    expect(byId('gov-location-deny').answer()).toBe('denied')
    expect(byId('gov-location-notscope').answer()).toBe('ok')
    expect(byId('gov-donotenforce').answer()).toBe('flagged')
    expect(byId('gov-modify-before-deny').answer()).toBe('modified')
    expect(byId('gov-modify-no-source-tag').answer()).toBe('denied')
    expect(byId('gov-delete-not-evaluated').answer()).toBe('ok')
    expect(byId('gov-remediation').answer()).toBe('remediate')
    expect(byId('gov-cannotdelete-start').answer()).toBe('ok')
    expect(byId('gov-readonly-listkeys').answer()).toBe('lock')
    expect(byId('gov-child-lock-rg-delete').answer()).toBe('lock')
    expect(byId('gov-fix-eastus').answer()).toBe('ex-prod')
    expect(byId('gov-fix-readonly-tag').answer()).toBe('cannotdelete')
  })
})
