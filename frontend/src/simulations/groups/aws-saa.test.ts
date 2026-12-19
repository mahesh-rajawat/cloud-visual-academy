import { describe, expect, it } from 'vitest'
import { groups } from './aws-saa'

const scenario = (id: string) => groups[0]!.scenarios.find((item) => item.id === id)!

describe('SAA-C03 architecture scenarios', () => {
  it('provides all four domains as decision scenarios', () => {
    expect(groups[0]!.scenarios.map((item) => item.id)).toEqual([
      'saa-secure-access',
      'saa-resilience',
      'saa-storage-compute',
      'saa-database-network',
      'saa-cost-optimize',
    ])
  })

  it('returns outcomes for secure access and cost choices', () => {
    expect(scenario('saa-secure-access').evaluate(scenario('saa-secure-access').initial).stages.length).toBeGreaterThan(0)
    expect(scenario('saa-cost-optimize').evaluate(scenario('saa-cost-optimize').initial).stages.length).toBeGreaterThan(0)
  })
})
