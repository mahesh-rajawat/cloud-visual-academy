import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../services/exam'
import { actualResult, brokenStates, changedKeys, randomState, type ScenarioGroup } from './scenario'
import { groups as compute } from './groups/compute'
import { groups as network } from './groups/network'
import { groups as monitor } from './groups/monitor'

const flows = ([...compute, ...network, ...monitor] as ScenarioGroup[]).flatMap((g) => g.scenarios.filter((s) => s.kind !== 'choice').map((s) => ({ g: g.id, s })))

describe('predict and fix-it modes (AZ-104 scenario simulators)', () => {
  it.each(flows.map((f) => [f.g + '/' + f.s.id, f.s] as const))('%s: random setups evaluate, broken setups fail, and a working setup exists', (_, sc) => {
    const rnd = mulberry32(42)
    let worked = sc.evaluate(sc.initial).outcome.ok || (sc.presets ?? []).some((p) => sc.evaluate({ ...sc.initial, ...p.values }).outcome.ok)
    for (let i = 0; i < 150; i++) {
      const st = randomState(sc, rnd)
      for (const c of sc.controls) if (c.type === 'number') {
        expect(Number(st[c.key])).toBeGreaterThanOrEqual(c.min ?? 0)
        if (c.max !== undefined) expect(Number(st[c.key])).toBeLessThanOrEqual(c.max)
      }
      const ev = sc.evaluate(st)
      const res = actualResult(ev)
      // Prediction answers are consistent: 'ok' only when the outcome is a success.
      expect(res === 'ok').toBe(ev.outcome.ok)
      if (ev.outcome.ok) worked = true
    }
    expect(worked, 'some configuration must work, or fix-it mode is impossible').toBe(true)
    for (const b of brokenStates(sc, mulberry32(7))) expect(sc.evaluate(b).outcome.ok).toBe(false)
  })

  it('reports which settings a fix changed', () => {
    expect(changedKeys({ a: 1, b: true, c: 'x' }, { a: 1, b: false, c: 'y' })).toEqual(['b', 'c'])
  })
})
