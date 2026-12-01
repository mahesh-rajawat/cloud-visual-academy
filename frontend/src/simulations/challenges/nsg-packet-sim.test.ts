import { describe, expect, it } from 'vitest'
import { challenges } from './nsg-packet-sim'

const byId = (id: string) => challenges.find((c) => c.id === id)!

describe('nsg-packet-sim challenges', () => {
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
    expect(byId('nsg-subnet-allow').answer()).toBe('allowed')
    expect(byId('nsg-nic-defaults').answer()).toBe('nic')
    expect(byId('nsg-priority-order').answer()).toBe('subnet')
    expect(byId('nsg-priority-limits').answer()).toBe('allowed')
    expect(byId('nsg-no-nsg-standard-ip').answer()).toBe('no-nsg')
    expect(byId('nsg-outbound-nic-first').answer()).toBe('nic')
    expect(byId('nsg-stateful-reply').answer()).toBe('yes')
    expect(byId('nsg-probe-blocked').answer()).toBe('subnet')
    expect(byId('nsg-fix-nic-deny').answer()).toBe('nic-150')
    expect(byId('nsg-asg-mismatch').answer()).toBe('subnet')
    expect(byId('nsg-priority-50').answer()).toBe('invalid')
  })
})
