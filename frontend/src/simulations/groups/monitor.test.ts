import { describe, expect, it } from 'vitest'
import { aggregate, alertFiresAt, CPU_SERIES, diagTable, groups, kqlText, policyIssues, runKql, VAULT_FOR } from './monitor'

const sc = (g: string, s: string) => groups.find((x) => x.id === g)!.scenarios.find((x) => x.id === s)!

describe('monitor models', () => {
  it('long-grain averages hide short spikes; Maximum shows them', () => {
    expect(Math.max(...aggregate(CPU_SERIES, 60, 'Average'))).toBeLessThan(90)
    expect(Math.max(...aggregate(CPU_SERIES, 60, 'Maximum'))).toBe(97)
    expect(aggregate(CPU_SERIES, 15, 'Average')).toHaveLength(4)
  })
  it('KQL evaluator summarises and orders', () => {
    const q = { table: 'Perf' as const, counter: '% Processor Time', computer: 'all', summarize: 'avg by Computer' as const, minValue: 0, orderDesc: true, take: 10 }
    const r = runKql(q)
    expect(r.rows[0]![0]).toBe('vm-db1')
    expect(r.columns).toEqual(['Computer', 'AvgValue'])
    expect(kqlText(q)).toContain('| summarize AvgValue = avg(CounterValue) by Computer')
    expect(runKql({ ...q, table: 'Heartbeat' }).error).toMatch(/CounterName/)
    expect(runKql({ ...q, summarize: 'none', minValue: 80 }).rows.every((x) => Number(x[2]) > 80)).toBe(true)
  })
  it('metric alert timing depends on window and aggregation', () => {
    expect(alertFiresAt(CPU_SERIES, 80, 60, 'Average', 1)).toBe(-1)
    expect(alertFiresAt(CPU_SERIES, 80, 5, 'Average', 1)).toBe(44)
    expect(alertFiresAt(CPU_SERIES, 90, 5, 'Maximum', 1)).toBe(41)
  })
  it('alert processing rule suppresses notifications in the window', () => {
    const a = sc('monitor-sim', 'alerts')
    expect(a.evaluate({ ...a.initial, window: '5' }).checks).toContain('alert-notified')
    expect(a.evaluate({ ...a.initial, window: '5', suppress: true }).checks).toContain('alert-suppressed')
  })
})

describe('backup models', () => {
  it('vault types', () => {
    expect(VAULT_FOR['Azure VM']).toBe('Recovery Services vault')
    expect(VAULT_FOR['Azure Blobs']).toBe('Backup vault')
  })
  it('policy rules', () => {
    const base = { type: 'Standard' as const, frequency: 'Daily' as const, dailyDays: 30, weeklyWeeks: 0, monthlyMonths: 12, yearlyYears: 0, instantRestoreDays: 2 }
    expect(policyIssues(base, false)).toEqual([])
    expect(policyIssues({ ...base, frequency: 'Hourly' }, false)).toHaveLength(1)
    expect(policyIssues(base, true)[0]).toMatch(/Trusted Launch/)
    expect(policyIssues({ ...base, instantRestoreDays: 7 }, false)[0]).toMatch(/1–5/)
  })
  it('Cross Region Restore needs CRR on a GRS vault; ASR vault must be in the target region', () => {
    const r = sc('backup-dr-sim', 'restore')
    expect(r.evaluate({ ...r.initial, incident: 'Primary region outage', option: 'Cross Region Restore' }).outcome.ok).toBe(false)
    expect(r.evaluate({ ...r.initial, incident: 'Primary region outage', option: 'Cross Region Restore', redundancy: 'GRS with Cross Region Restore enabled' }).outcome.ok).toBe(true)
    const a = sc('backup-dr-sim', 'asr')
    expect(a.evaluate(a.initial).stages[0]!.ok).toBe(false)
  })
})

describe('diagnostic settings', () => {
  const d = sc('monitor-sim', 'diag-settings')
  const ok = { ...d.initial, add: true }
  const failAt = (st: Record<string, unknown>) => d.evaluate({ ...ok, ...st } as typeof ok).stages.find((x) => x.ok === false)?.id
  it('resource logs reach a workspace only with a diagnostic setting', () => {
    expect(d.evaluate(d.initial).outcome.ok).toBe(false)
    expect(d.evaluate(d.initial).checks).toContain('diag-no-setting')
    expect(d.evaluate(ok).outcome.ok).toBe(true)
    expect(d.evaluate(ok).checks).toContain('diag-resource-logs')
  })
  it('limit is 5 settings per resource: 4 existing is fine, 5 blocks a new one', () => {
    expect(d.evaluate({ ...ok, existing: 4 }).outcome.ok).toBe(true)
    expect(d.evaluate({ ...ok, existing: 5 }).checks).toContain('diag-limit')
  })
  it('metrics-only setting sends no logs', () => {
    expect(failAt({ cat: 'metrics' })).toBe('cat')
  })
  it('destination must fit the need; storage and Event Hubs must be in the same region as a regional resource', () => {
    const arch = { goal: 'Keep Key Vault audit logs for years (archive)', dest: 'Storage account' }
    expect(failAt(arch)).toBeUndefined()
    expect(failAt({ ...arch, region: 'West Europe (different)' })).toBe('dst')
    expect(failAt({ goal: 'Stream Key Vault audit logs to a third-party SIEM', dest: 'Event Hubs', region: 'West Europe (different)' })).toBe('dst')
    expect(failAt({ goal: 'Stream Key Vault audit logs to a third-party SIEM', dest: 'Partner solution' })).toBe('dst')
    expect(failAt({ dest: 'Storage account' })).toBe('dst')
    // A workspace in another region is fine.
    expect(failAt({ region: 'West Europe (different)' })).toBeUndefined()
  })
  it('activity log is automatic (90 days) but needs its own setting; lands in AzureActivity', () => {
    const act = { goal: 'Query the activity log with KQL', table: 'AzureActivity' }
    expect(d.evaluate({ ...d.initial, ...act }).stages[0]!.detail).toMatch(/90 days/)
    expect(d.evaluate({ ...d.initial, ...act }).outcome.ok).toBe(false)
    expect(d.evaluate({ ...ok, ...act }).checks).toContain('diag-activity-log')
    expect(failAt({ goal: 'Query the activity log with KQL', table: 'AzureDiagnostics' })).toBe('out')
  })
  it('collection mode decides the table', () => {
    expect(diagTable('Query Key Vault audit logs with KQL', 'Resource-specific')).toBe('AZKVAuditLogs')
    expect(diagTable('Query Key Vault audit logs with KQL', 'Azure diagnostics')).toBe('AzureDiagnostics')
    expect(failAt({ mode: 'Azure diagnostics' })).toBe('out')
    expect(failAt({ mode: 'Azure diagnostics', table: 'AzureDiagnostics' })).toBeUndefined()
  })
})

describe('Site Recovery failback', () => {
  const f = sc('backup-dr-sim', 'asr-failback')
  const full = { ...f.initial, reprotect1: true, commit2: true, reprotect2: true }
  const failAt = (st: Record<string, unknown>) => f.evaluate({ ...full, ...st } as typeof full).stages.find((x) => x.ok === false)?.id
  it('full path: commit → re-protect → Protected → fail back → commit → re-protect', () => {
    expect(f.evaluate(full).outcome.ok).toBe(true)
    expect(f.evaluate(full).checks).toContain('asr-failback')
  })
  it('failing back before re-protect fails', () => {
    expect(f.evaluate(f.initial).outcome.ok).toBe(false)
    expect(failAt({ reprotect1: false })).toBe('rp1')
    expect(f.evaluate({ ...full, reprotect1: false }).checks).toContain('asr-failback-not-reprotected')
    expect(failAt({ state: 'Re-protect still running' })).toBe('rp1')
  })
  it('re-protect needs the first failover committed', () => {
    expect(failAt({ commit1: false })).toBe('fo')
  })
  it('old source VM must be off; failback must be committed; final re-protect restores the original direction', () => {
    expect(failAt({ shutdown: false })).toBe('fb')
    expect(failAt({ failback: false })).toBe('fb')
    expect(failAt({ commit2: false })).toBe('commit')
    expect(failAt({ reprotect2: false })).toBe('rp2')
    expect(f.evaluate({ ...full, reprotect2: false }).checks).toContain('asr-failback-incomplete')
  })
})
