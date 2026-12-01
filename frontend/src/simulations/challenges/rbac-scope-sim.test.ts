import { describe, expect, it } from 'vitest'
import { challenges } from './rbac-scope-sim'

const byId = (id: string) => challenges.find((c) => c.id === id)!

describe('rbac-scope-sim challenges', () => {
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
    expect(byId('rbac-reader-start').answer()).toBe('role-lacks')
    expect(byId('rbac-group-inherit').answer()).toBe('allowed')
    expect(byId('rbac-contributor-roles').answer()).toBe('notactions')
    expect(byId('rbac-notactions-not-deny').answer()).toBe('allowed')
    expect(byId('rbac-sibling-rg').answer()).toBe('none')
    expect(byId('rbac-no-upward').answer()).toBe('none')
    expect(byId('rbac-vmc-vnet').answer()).toBe('role-lacks')
    expect(byId('rbac-deny-owner').answer()).toBe('deny')
    expect(byId('rbac-deny-excluded').answer()).toBe('allowed')
    expect(byId('rbac-fix-start').answer()).toBe('vmc-rg-app')
    expect(byId('rbac-fix-role-assign').answer()).toBe('uaa-rg')
    expect(byId('rbac-fix-deny').answer()).toBe('exclude')
  })
})
