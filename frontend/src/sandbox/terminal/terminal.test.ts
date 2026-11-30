import { describe, expect, it } from 'vitest'
import { findByName } from '../engine/catalog'
import { traceFlow } from '../engine/evaluate'
import { buildState } from '../engine/seed'
import type { SandboxState } from '../engine/types'
import { run, tokenize } from './terminal'

const start = () => buildState({ resourceGroups: [] })

function script(state: SandboxState, lines: string[], shell: 'az' | 'pwsh' = 'az'): SandboxState {
  for (const l of lines) {
    const r = run(state, l, shell)
    if (r.error) throw new Error(`${l}\n${r.output}`)
    state = r.state
  }
  return state
}

describe('simulated terminal', () => {
  it('tokenizes quotes', () => {
    expect(tokenize(`az x --condition "Percentage CPU > 70 avg 10m" --params '{"a":1}'`)).toEqual(['az', 'x', '--condition', 'Percentage CPU > 70 avg 10m', '--params', '{"a":1}'])
  })

  it('CLI changes show up in the same state the portal reads, and the result behaves', () => {
    const s = script(start(), [
      'az group create -n rg-net -l westeurope',
      'az network vnet create -g rg-net -n vnet-app --address-prefixes 10.1.0.0/16 --subnet-name web --subnet-prefixes 10.1.1.0/24',
      'az network nsg create -g rg-net -n nsg-web',
      'az network nsg rule create -g rg-net --nsg-name nsg-web -n allow-https --priority 100 --direction Inbound --access Allow --protocol Tcp --source-address-prefixes Internet --destination-port-ranges 443',
      'az network vnet subnet update -g rg-net --vnet-name vnet-app -n web --network-security-group nsg-web',
      'az vm create -g rg-net -n vm-web --image Ubuntu2404 --vnet-name vnet-app --subnet web --public-ip-address pip-web --nsg ""',
    ])
    expect(s.resourceGroups.map((g) => g.name)).toEqual(['rg-net'])
    expect(findByName(s, 'Microsoft.Compute/virtualMachines', 'vm-web')!.properties.publicIp).toBe('pip-web')
    expect(traceFlow(s, { from: { internet: true }, to: 'vm-web', port: 443 }).allowed).toBe(true)
    expect(traceFlow(s, { from: { internet: true }, to: 'vm-web', port: 22 }).allowed).toBe(false)
  })

  it('PowerShell uses the same engine and checks', () => {
    let s = script(start(), ['New-AzResourceGroup -Name rg-ps -Location westeurope', 'New-AzResourceLock -LockName keep -LockLevel CanNotDelete -ResourceGroupName rg-ps -Force'], 'pwsh')
    const r = run(s, 'Remove-AzResourceGroup -Name rg-ps -Force', 'pwsh')
    expect(r.error).toBe(true)
    expect(r.output).toMatch(/ScopeLocked/)
    s = script(s, ['Remove-AzResourceLock -LockName keep -ResourceGroupName rg-ps -Force', 'Remove-AzResourceGroup -Name rg-ps -Force'], 'pwsh')
    expect(s.resourceGroups).toHaveLength(0)
  })

  it('returns educational errors, refuses unsupported and non-Azure commands', () => {
    const s = start()
    expect(run(s, 'az group create -l westeurope', 'az').output).toMatch(/required: --name/)
    expect(run(s, 'az webapp create -n x', 'az').output).toMatch(/not supported in the sandbox/)
    expect(run(s, 'rm -rf /', 'az').output).toMatch(/only simulates Azure CLI/)
    expect(run(s, 'az network public-ip create -g x -n p --sku Basic', 'az').output).toMatch(/retired/)
    expect(run(s, 'az login', 'az').output).toMatch(/never asks for real Azure credentials/)
    expect(run(s, 'Get-ChildItem', 'pwsh').output).toMatch(/not supported/)
  })

  it('policy assignment through the CLI denies a later create', () => {
    const s = script(start(), ['az group create -n rg -l westeurope', `az policy assignment create -n only-we --policy allowedLocations --scope /subscriptions/00000000-sbx0-4000-8000-000000000001 --params '{"listOfAllowedLocations":{"value":["westeurope"]}}'`])
    const r = run(s, 'az network vnet create -g rg -n v -l eastus --address-prefixes 10.0.0.0/16', 'az')
    expect(r.output).toMatch(/RequestDisallowedByPolicy/)
  })
})
