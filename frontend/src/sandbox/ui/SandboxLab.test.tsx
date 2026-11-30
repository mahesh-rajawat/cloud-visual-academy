import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppProvider } from '../../services/AppContext'
import SandboxHome from './SandboxHome'
import SandboxLab from './SandboxLab'

const at = (path: string) => render(
  <MemoryRouter initialEntries={[path]}><AppProvider><Routes>
    <Route path="/sandbox" element={<SandboxHome />} />
    <Route path="/sandbox/lab/:labId" element={<SandboxLab />} />
  </Routes></AppProvider></MemoryRouter>,
)

describe('sandbox pages', () => {
  Element.prototype.scrollIntoView = () => undefined

  it('lists the pilot labs and labels the simulation', async () => {
    at('/sandbox')
    expect(await screen.findByRole('heading', { name: 'Azure sandbox labs' })).toBeInTheDocument()
    expect(screen.getAllByText(/Educational simulation/).length).toBeGreaterThan(0)
    expect(screen.getByText('Least-privilege access for an operations team')).toBeInTheDocument()
  })

  it('runs a terminal command against the lab and checks the task from the resulting state', async () => {
    at('/sandbox/lab/rbac-ops-team')
    fireEvent.click(await screen.findByRole('tab', { name: 'Cloud Shell (simulated)' }))
    const input = screen.getByLabelText('Command')
    fireEvent.change(input, { target: { value: 'az role assignment create --assignee "Ops team" --role "Virtual Machine Contributor" -g rg-app' } })
    fireEvent.submit(input.closest('form')!)
    expect(await screen.findByText(/"roleDefinitionName": "Virtual Machine Contributor"/)).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'Check this task' })[0]!)
    expect(await screen.findByText('✓ Ana can restart vm-web')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Check my work and finish' }))
    expect(await screen.findByRole('heading', { name: /Result: 100 \/ 100/ })).toBeInTheDocument()
  })

  it('exam mode hides hints and task checks until submitted', async () => {
    at('/sandbox/lab/vm-zones?mode=exam')
    expect(await screen.findByRole('timer')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Show a hint' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Check this task' })).toBeNull()
  })
})
