import { describe, expect, it } from 'vitest'
import { challenges } from './hierarchy-sim'

const byId = (id: string) => challenges.find((c) => c.id === id)!

describe('hierarchy-sim challenges', () => {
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
    expect(byId('hier-create-level6').answer()).toBe('yes')
    expect(byId('hier-create-level7').answer()).toBe('no')
    expect(byId('hier-create-under-sub').answer()).toBe('no')
    expect(byId('hier-move-from-root').answer()).toBe('yes')
    expect(byId('hier-move-missing-parent').answer()).toBe('no')
    expect(byId('hier-fix-parent-write').answer()).toBe('mgc-corp')
    expect(byId('hier-fix-sub-owner').answer()).toBe('owner-sub')
    expect(byId('hier-inherit-after-move').answer()).toBe('sandbox')
    expect(byId('hier-plan-missing-dep').answer()).toBe('dependency')
    expect(byId('hier-plan-unsupported').answer()).toBe('unsupported')
    expect(byId('hier-plan-two-sources').answer()).toBe('source')
    expect(byId('hier-plan-role-assignments').answer()).toBe('recreate')
  })
})
