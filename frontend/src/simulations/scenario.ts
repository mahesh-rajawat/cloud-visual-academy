/**
 * Data-driven scenario model used by the generic ScenarioLab component.
 * A scenario is a set of controls plus a pure `evaluate` function. The function returns, for each
 * stage of a pipeline, whether it passed, plus an outcome, optional metrics and time series, and lab
 * check ids. Keeping evaluate pure makes every scenario unit-testable and deterministic.
 */

export type ControlValue = string | number | boolean

export type Control =
  | { type: 'select'; key: string; label: string; options: Array<{ value: string; label: string }> }
  | { type: 'checkbox'; key: string; label: string }
  | { type: 'number'; key: string; label: string; min?: number; max?: number; step?: number }

export type StageKind = 'user' | 'compute' | 'network' | 'security' | 'storage' | 'identity' | 'service' | 'globe' | 'ai'

export interface Stage { id: string; label: string; kind: StageKind }

export interface StageResult { id: string; ok: boolean | null; detail: string }

export interface Series { label: string; points: number[]; color?: string; dashed?: boolean }

export interface Evaluation {
  stages: StageResult[]
  outcome: { ok: boolean; title: string; detail: string }
  checks: string[]
  metrics?: Array<{ label: string; value: string }>
  series?: { xLabel: string; yLabel: string; lines: Series[]; markers?: Array<{ x: number; label: string }> }
  notes?: string[]
}

export type State = Record<string, ControlValue>

export interface Scenario {
  id: string
  /** 'choice': pick the best option for a requirement. Shown as a practice card, without the pipeline animation. */
  kind?: 'flow' | 'choice'
  title: string
  description: string
  stages: Stage[]
  controls: Control[]
  initial: State
  presets?: Array<{ label: string; values: State }>
  evaluate: (s: State) => Evaluation
}

export interface ScenarioGroup {
  id: string
  fidelity: 'accurate-model' | 'simplified-illustration'
  fidelityNote: string
  scenarios: Scenario[]
}

// Helpers for writing evaluate functions concisely.
export const opt = (...values: string[]) => values.map((v) => ({ value: v, label: v }))

/** Builds stage results: stages after the first failure are not reached (ok = null). */
export function chain(stages: Stage[], checks: Array<[boolean, string]>): StageResult[] {
  let failed = false
  return stages.map((st, i) => {
    const c = checks[i]
    if (failed || !c) return { id: st.id, ok: null, detail: failed ? 'Not reached.' : '' }
    if (!c[0]) failed = true
    return { id: st.id, ok: c[0], detail: c[1] }
  })
}

export function allOk(r: StageResult[]): boolean {
  return r.every((x) => x.ok !== false)
}

export const str = (s: State, k: string) => String(s[k])
export const num = (s: State, k: string) => Number(s[k])
export const bool = (s: State, k: string) => Boolean(s[k])

// ---------------------------------------------------------------- prediction and challenge helpers
/** What a learner predicts: 'ok' (it works) or the id of the first stage that fails. */
export function actualResult(ev: Evaluation): string {
  return ev.stages.find((r) => r.ok === false)?.id ?? (ev.outcome.ok ? 'ok' : 'outcome')
}

/** A random but valid configuration, for exam-style rounds. Deterministic for a given random source. */
export function randomState(sc: Scenario, rnd: () => number): State {
  const s: State = { ...sc.initial }
  for (const c of sc.controls) {
    if (c.type === 'select') s[c.key] = c.options[Math.floor(rnd() * c.options.length)]!.value
    else if (c.type === 'checkbox') s[c.key] = rnd() < 0.5
    else {
      const min = c.min ?? 0, max = c.max ?? Math.max(min + 10, Number(sc.initial[c.key]) * 2), step = c.step ?? 1
      s[c.key] = Math.min(max, min + Math.round((rnd() * (max - min)) / step) * step)
    }
  }
  return s
}

/** Broken starting points for "fix it" mode: failing presets first, then failing random configurations. */
export function brokenStates(sc: Scenario, rnd: () => number, want = 3): State[] {
  const out: State[] = []
  const seen = new Set<string>()
  const add = (s: State) => {
    const k = JSON.stringify(s)
    if (!seen.has(k) && !sc.evaluate(s).outcome.ok) { seen.add(k); out.push(s) }
  }
  for (const p of sc.presets ?? []) add({ ...sc.initial, ...p.values })
  for (let i = 0; i < 200 && out.length < want; i++) add(randomState(sc, rnd))
  return out.slice(0, Math.max(want, (sc.presets ?? []).length))
}

/** Controls whose value differs between two states (how much the learner changed). */
export function changedKeys(a: State, b: State): string[] {
  return Object.keys(b).filter((k) => a[k] !== b[k])
}
