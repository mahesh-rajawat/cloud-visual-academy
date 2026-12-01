/**
 * Lab definition format (schemaVersion 1). A lab is data: its starting environment, tasks and checks. The engine,
 * portal, terminal and validator are shared, so a new lab needs a new file, not new components.
 */
import type { LabSeed, ScopeRef } from '../engine/seed'
import type { StorageOp } from '../engine/evaluate'
import type { ResourceType } from '../engine/types'

export type Domain = 'identity-governance' | 'storage' | 'compute' | 'networking' | 'monitoring-recovery'
export type Mode = 'guided' | 'challenge' | 'troubleshoot' | 'exam'

export interface Condition {
  /** Dotted path from the resource, for example properties.minimumTlsVersion or tags.costCenter. */
  path: string
  op: 'eq' | 'neq' | 'in' | 'includes' | 'gte' | 'lte' | 'truthy' | 'falsy' | 'some'
  value?: unknown
  /** For 'some': conditions one item of the list must meet. */
  where?: Condition[]
}

/** A check on the simulated environment. Prefer behaviour checks (flow, access) so any working design passes. */
export type Check =
  | { kind: 'resource'; type: ResourceType; name?: string; resourceGroup?: string; where?: Condition[]; expect?: 'exists' | 'absent'; label: string; fail: string }
  | { kind: 'flow'; from: { vm: string } | { internet: true }; to: string; port: number; protocol?: 'TCP' | 'UDP'; expect: 'allowed' | 'blocked'; label: string; fail: string }
  | { kind: 'permission'; principal: string; scope: ScopeRef; operation: string; dataPlane?: boolean; expect: 'allowed' | 'denied'; label: string; fail: string }
  | { kind: 'storageAccess'; from: { vm: string } | { internet: true; ip?: string }; account: string; operation: StorageOp; auth: 'entra' | 'key'; principal?: string; expect: 'allowed' | 'denied'; mustUsePrivateEndpoint?: boolean; label: string; fail: string }
  | { kind: 'autoscale'; vmss: string; cpu: number; minutes: number; expect: 'out' | 'in' | 'none'; label: string; fail: string }
  | { kind: 'lock'; scope: ScopeRef; level?: 'CanNotDelete' | 'ReadOnly'; expect?: 'present' | 'absent'; label: string; fail: string }
  | { kind: 'policyWouldDeny'; resource: { type: ResourceType; location: string; tags?: Record<string, string>; properties?: Record<string, unknown> }; scope: ScopeRef; expect: boolean; label: string; fail: string }
  | { kind: 'roleCount'; principal?: string; role?: string; scope?: ScopeRef; max: number; label: string; fail: string }
  | { kind: 'distinct'; type: ResourceType; path: string; where?: Condition[]; min: number; label: string; fail: string }
  | { kind: 'any'; of: Check[]; label: string; fail: string }

export interface Task {
  id: string
  title: string
  points: number
  /** Steps shown in guided mode only. */
  steps: string[]
  checks: Check[]
  /** Hints from gentle to specific; the last one is close to the answer. */
  hints: string[]
  solution: { portal: string[]; cli: string[] }
  /** Why the correct configuration works; shown after validation. */
  explanation: string
}

export interface LabDefinition {
  schemaVersion: 1
  id: string
  title: string
  domain: Domain
  objectiveIds: string[]
  lessonIds: string[]
  difficulty: 'basic' | 'intermediate' | 'advanced'
  minutes: number
  /** Troubleshooting labs start broken; the student finds and fixes the faults. */
  kind: 'build' | 'troubleshoot'
  prerequisites: string[]
  scenario: string
  /** Plain-English description of what already exists. */
  environment: string[]
  /** Business requirements, shown in challenge and exam modes instead of steps. */
  requirements: string[]
  /** Portal sections relevant to this lab (the rest stay available). */
  services: string[]
  seed: LabSeed
  tasks: Task[]
  /** Mistakes the lab deliberately catches, with the lesson they teach. */
  failureScenarios: string[]
  wrapUp: string
  docs: Array<{ title: string; url: string }>
  /** Doing the same in a real subscription; never run automatically. */
  realAzure: {
    permissions: string[]; steps: string[]; verify: Array<{ command: string; expect: string }>; cost: string; cleanup: string[]
    prerequisites?: string[]; tiers?: string[]; regionQuota?: string[]; expected?: string[]; failures?: Array<{ problem: string; fix: string }>
    /** True only after someone has run these steps end to end in a real subscription. */
    executionVerified?: boolean
  }
  examMinutes: number
  /** Sandbox az commands that fully solve the lab. Tests run them; the student can reveal them after submitting. */
  referenceSolution: string[]
}
