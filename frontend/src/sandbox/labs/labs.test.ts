import { describe, expect, it } from 'vitest'
import { ANIMATION_COMPONENTS } from '../../animations/registry'
import { allLabs, allLessons, findObjective, questionsFor } from '../../services/curriculum'
import { buildState } from '../engine/seed'
import type { SandboxState } from '../engine/types'
import { run } from '../terminal/terminal'
import { gradeLab } from './validate'

function apply(state: SandboxState, commands: string[]): SandboxState {
  for (const c of commands) {
    const r = run(state, c, 'az')
    if (r.error) throw new Error(`${c}\n${r.output}`)
    state = r.state
  }
  return state
}

const lab = (id: string) => allLabs.find((l) => l.id === id)!

describe('pilot lab catalogue', () => {
  it('has 10 pilot labs covering all five AZ-104 domains, with unique IDs', () => {
    expect(allLabs).toHaveLength(10)
    expect(new Set(allLabs.map((l) => l.id)).size).toBe(10)
    expect(new Set(allLabs.map((l) => l.domain))).toEqual(new Set(['identity-governance', 'storage', 'compute', 'networking', 'monitoring-recovery']))
    expect(allLabs.filter((l) => l.kind === 'troubleshoot').length).toBeGreaterThanOrEqual(2)
  })

  for (const l of allLabs) {
    describe(l.id, () => {
      it('references real lessons and objectives, and has practice questions for each objective', () => {
        expect(l.schemaVersion).toBe(1)
        for (const id of l.lessonIds) expect(allLessons.some((x) => x.id === id), `lesson ${id}`).toBe(true)
        for (const id of l.objectiveIds) {
          expect(findObjective(id), `objective ${id}`).toBeTruthy()
          expect(questionsFor('az-104', [id]).length, `questions for ${id}`).toBeGreaterThan(0)
        }
        // Every lesson the lab practises has an animation the lab page can link to.
        for (const id of l.lessonIds) expect(allLessons.find((x) => x.id === id)!.animation.id in ANIMATION_COMPONENTS).toBe(true)
      })

      it('starts unsolved and the reference solution scores 100%', () => {
        const start = buildState(l.seed)
        const before = gradeLab(start, l)
        expect(before.percent).toBeLessThan(100)
        expect(before.tasks.some((t) => !t.passed)).toBe(true)
        const after = gradeLab(apply(start, l.referenceSolution), l)
        const failing = after.tasks.flatMap((t) => t.checks.filter((c) => !c.passed).map((c) => `${t.taskId}: ${c.detail}`))
        expect(failing).toEqual([])
        expect(after.percent).toBe(100)
      })

      it('has complete teaching content for every task', () => {
        expect(l.scenario.length).toBeGreaterThan(40)
        expect(l.realAzure.cleanup.length).toBeGreaterThan(0)
        for (const t of l.tasks) {
          expect(t.steps.length && t.hints.length && t.checks.length).toBeTruthy()
          expect(t.explanation.length).toBeGreaterThan(30)
        }
      })
    })
  }
})

describe('alternative valid solutions and partial scores', () => {
  it('RBAC: assigning at each VM also satisfies the requirement; Contributor does not', () => {
    const l = lab('rbac-ops-team')
    const s = buildState(l.seed)
    const perVm = apply(s, ['az role assignment create --assignee "Ops team" --role "Virtual Machine Contributor" --scope /subscriptions/00000000-sbx0-4000-8000-000000000001/resourceGroups/rg-app/providers/Microsoft.Compute/virtualMachines/vm-web'])
    expect(gradeLab(perVm, l).percent).toBe(100)
    const tooBroad = apply(s, ['az role assignment create --assignee "Ops team" --role Contributor -g rg-app'])
    const r = gradeLab(tooBroad, l)
    expect(r.tasks[0]!.passed).toBe(false)
    expect(r.tasks[0]!.earned).toBeGreaterThan(0) // partial credit for the checks that pass
    expect(r.tasks[0]!.checks.find((c) => !c.passed)!.detail).toMatch(/too broad/)
  })

  it('NSG: a NIC-level NSG and an ASG-free rule set are both accepted', () => {
    const l = lab('nsg-web-tier')
    const s = apply(buildState(l.seed), [
      'az network nsg create -g rg-shop -n nsg-web-nic',
      'az network nsg rule create -g rg-shop --nsg-name nsg-web-nic -n https --priority 300 --source-address-prefixes Internet --destination-port-ranges 443 --protocol Tcp --access Allow',
      'az network nic update -g rg-shop -n vm-webVMNic --network-security-group nsg-web-nic',
      'az network nsg create -g rg-shop -n nsg-db',
      'az network nsg rule create -g rg-shop --nsg-name nsg-db -n deny-test --priority 100 --source-address-prefixes 10.50.3.0/24 --destination-port-ranges 1433 --protocol Tcp --access Deny',
      'az network vnet subnet update -g rg-shop --vnet-name vnet-shop -n db --network-security-group nsg-db',
    ])
    expect(gradeLab(s, l).percent).toBe(100)
  })

  it('Private endpoint: a hand-made A record works as well as a DNS zone group', () => {
    const l = lab('storage-private-endpoint')
    const manual = l.referenceSolution.filter((c) => !c.includes('dns-zone-group')).concat('az network private-dns record-set a add-record -g rg-data -z privatelink.blob.core.windows.net --record-set-name stdata01 -a 10.20.2.4')
    expect(gradeLab(apply(buildState(l.seed), manual), l).percent).toBe(100)
  })

  it('Private endpoint: without DNS the app silently uses the public endpoint, and the check explains it', () => {
    const l = lab('storage-private-endpoint')
    const noDns = apply(buildState(l.seed), [l.referenceSolution[0]!, l.referenceSolution[5]!])
    const r = gradeLab(noDns, l)
    const data = r.tasks.find((t) => t.taskId === 'data')!
    expect(data.checks[0]!.passed).toBe(false)
    expect(data.checks[0]!.detail).toMatch(/public endpoint/)
  })

  it('Storage: GZRS is accepted for zone resilience, GRS is not', () => {
    const l = lab('storage-secure-account')
    const gzrs = apply(buildState(l.seed), [l.referenceSolution[0]!.replace('Standard_ZRS', 'Standard_GZRS'), l.referenceSolution[1]!])
    expect(gradeLab(gzrs, l).percent).toBe(100)
    const grs = apply(buildState(l.seed), [l.referenceSolution[0]!.replace('Standard_ZRS', 'Standard_GRS'), l.referenceSolution[1]!])
    expect(gradeLab(grs, l).percent).toBeLessThan(100)
  })

  it('Hub and spoke: a direct spoke peering makes traffic work but fails the firewall requirement', () => {
    const l = lab('tshoot-hub-spoke')
    const shortcut = apply(buildState(l.seed), [
      'az network vnet peering create -g rg-hub -n a-to-b --vnet-name vnet-spoke-a --remote-vnet vnet-spoke-b',
      'az network vnet peering create -g rg-hub -n b-to-a --vnet-name vnet-spoke-b --remote-vnet vnet-spoke-a',
    ])
    const t = gradeLab(shortcut, l).tasks.find((x) => x.taskId === 'nva')!
    expect(t.passed).toBe(false)
    expect(t.checks.some((c) => /skips the firewall/.test(c.detail))).toBe(true)
  })

  it('VM zones: the size policy stops a disallowed size with an explanation', () => {
    const l = lab('vm-zones')
    const r = run(buildState(l.seed), 'az vm create -g rg-web -n vm-big --image Ubuntu2404 --size Standard_E4s_v5 --vnet-name vnet-web --subnet web', 'az')
    expect(r.error).toBe(true)
    expect(r.output).toMatch(/RequestDisallowedByPolicy/)
  })
})
