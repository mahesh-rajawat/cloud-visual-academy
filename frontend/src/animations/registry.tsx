import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import animations from '@curriculum/animations.json'
import type { ScenarioGroup } from '../simulations/scenario'
import type { SimulationProps } from './types'

type Lazy = LazyExoticComponent<ComponentType<SimulationProps>>

import type { SimChallenge } from '../simulations/challenges/types'

/** Challenge rounds for hand-built simulations: simulations/challenges/<animation id>.ts exports `challenges`. */
const challengeModules = import.meta.glob<{ challenges: SimChallenge[] }>(['../simulations/challenges/*.ts', '!../simulations/challenges/*.test.ts', '!../simulations/challenges/types.ts'])

/** A hand-built simulation, followed by its exam-style challenge rounds when it has some. */
function custom(id: string, load: () => Promise<{ default: ComponentType<SimulationProps> }>): Lazy {
  return lazy(async () => {
    const loader = challengeModules[`../simulations/challenges/${id}.ts`]
    const [mod, ch, { SimChallengePanel }] = await Promise.all([load(), loader ? loader() : Promise.resolve({ challenges: [] as SimChallenge[] }), import('./SimChallengePanel')])
    const Sim = mod.default
    if (ch.challenges.length === 0) return { default: Sim }
    const Component = (p: SimulationProps) => <><Sim {...p} /><SimChallengePanel challenges={ch.challenges} /></>
    return { default: Component }
  })
}

/** Hand-built simulations with bespoke visuals. */
const CUSTOM: Record<string, Lazy> = {
  'nsg-packet-sim': custom('nsg-packet-sim', () => import('./NsgSimulation')),
  'rbac-scope-sim': custom('rbac-scope-sim', () => import('./RbacSimulation')),
  'storage-replication': custom('storage-replication', () => import('./ReplicationSimulation')),
  'subnet-calculator': custom('subnet-calculator', () => import('./SubnetPlanner')),
  'governance-sim': custom('governance-sim', () => import('./GovernanceSimulation')),
  'hierarchy-sim': custom('hierarchy-sim', () => import('./HierarchySimulation')),
  'budget-sim': custom('budget-sim', () => import('./BudgetSimulation')),
  'identity-sim': custom('identity-sim', () => import('./IdentitySimulation')),
  'storage-access-sim': custom('storage-access-sim', () => import('./StorageAccessSimulation')),
  'storage-account-sim': custom('storage-account-sim', () => import('./StorageAccountSimulation')),
  'storage-data-sim': custom('storage-data-sim', () => import('./StorageDataSimulation')),
}

/** Scenario-based simulations: every module in simulations/groups exports `groups: ScenarioGroup[]`. */
const groupModules = import.meta.glob<{ groups: ScenarioGroup[] }>(['../simulations/groups/*.ts', '!../simulations/groups/*.test.ts'])

function scenarioSim(id: string): Lazy {
  return lazy(async () => {
    const [{ ScenarioLab }, ...mods] = await Promise.all([import('./ScenarioLab'), ...Object.values(groupModules).map((load) => load())])
    const group = mods.flatMap((m) => m.groups).find((g) => g.id === id)
    if (!group) throw new Error(`Scenario group ${id} not found`)
    const Component = (p: SimulationProps) => <ScenarioLab group={group} {...p} />
    return { default: Component }
  })
}

/** Maps every animation id in curriculum/animations.json to a component. */
export const ANIMATION_COMPONENTS: Record<string, Lazy> = Object.fromEntries(
  (animations as Array<{ id: string }>).map((a) => [a.id, CUSTOM[a.id] ?? scenarioSim(a.id)]),
)
