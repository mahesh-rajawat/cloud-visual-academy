import { describe, expect, it } from 'vitest'
import { challenges } from './storage-account-sim'

const byId = (id: string) => challenges.find((c) => c.id === id)!

describe('storage-account-sim challenges', () => {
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
    expect(byId('acct-name-hyphen').answer()).toBe('invalid')
    expect(byId('acct-name-24').answer()).toBe('valid')
    expect(byId('acct-premium-grs').answer()).toBe('invalid')
    expect(byId('acct-fix-cmk').answer()).toBe('purge')
    expect(byId('acct-infra-later').answer()).toBe('invalid')
    expect(byId('acct-nfs-standard').answer()).toBe('invalid')
    expect(byId('acct-quota-5120').answer()).toBe('valid')
    expect(byId('acct-fix-quota').answer()).toBe('large')
    expect(byId('acct-azcopy-owner').answer()).toBe('fails')
    expect(byId('acct-fix-azcopy').answer()).toBe('role')
  })
})
