import { advisorCostRecommendations, simulateBudget, type AlertCondition, type BudgetInput, type VmUsage } from '../cost'
import type { SimChallenge } from './types'

/**
 * Challenge rounds for the budget simulator (Cost Management budgets and Azure Advisor).
 * Every answer and explanation comes from simulateBudget() or advisorCostRecommendations().
 */

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`

const budget = (over: Partial<BudgetInput> & { conditions: AlertCondition[] }): BudgetInput => ({ amount: 1000, days: 30, dailySpend: [40], dataDelayDays: 1, ...over })

function describe(input: BudgetInput): string {
  const r = simulateBudget(input)
  const fired = r.fired.map((f) => {
    const c = input.conditions.find((x) => x.id === f.conditionId)!
    return `${c.type} ${c.percent}% alert: cost reached it on day ${f.day}, the alert arrived on day ${f.observedOn}`
  })
  const notFired = input.conditions.filter((c) => !r.fired.some((f) => f.conditionId === c.id)).map((c) => `${c.type} ${c.percent}% alert never fired`)
  return `${[...fired, ...notFired].join('; ')}. Month total ${money(r.total)} against a budget of ${money(input.amount)}${r.overBudget ? ' (over budget)' : ' (within budget)'}.`
}

interface FixOption { id: string; label: string; input: BudgetInput }

function fixRound(id: string, setup: string[], question: string, opts: FixOption[]): SimChallenge {
  const ok = (i: BudgetInput) => !simulateBudget(i).overBudget
  return {
    id,
    kind: 'fix',
    setup,
    question,
    options: opts.map(({ id: oid, label }) => ({ id: oid, label })),
    answer: () => opts.find((o) => ok(o.input))?.id ?? opts[0]!.id,
    explain: () => opts.map((o) => `${ok(o.input) ? 'Works' : 'Fails'}: "${o.label}". ${describe(o.input)}`).join(' '),
  }
}

const B_OVER = budget({ conditions: [{ id: 'a100', type: 'Actual', percent: 100 }] })
const B_RACE = budget({ conditions: [{ id: 'act', type: 'Actual', percent: 100 }, { id: 'fc', type: 'Forecasted', percent: 100 }] })
const B_DELAY = budget({ dailySpend: [50], conditions: [{ id: 'a50', type: 'Actual', percent: 50 }] })
const B_UNDER = budget({ dailySpend: [33], conditions: [{ id: 'a100', type: 'Actual', percent: 100 }] })
const B_AUTO = budget({ conditions: [{ id: 'a80', type: 'Actual', percent: 80 }], automation: { conditionId: 'a80', reduceTo: 0.2 } })
const B_FRONT = budget({ dailySpend: [100, 100, 100, 10], conditions: [{ id: 'fc', type: 'Forecasted', percent: 100 }] })

const VMS: VmUsage[] = [
  { name: 'vm-idle', size: 'Standard_D4s_v5', avgCpu: 2, monthlyCost: 140 },
  { name: 'vm-quiet', size: 'Standard_D4s_v5', avgCpu: 8, monthlyCost: 140 },
  { name: 'vm-busy', size: 'Standard_D4s_v5', avgCpu: 14, monthlyCost: 140 },
]
const vmRec = (vm: string, threshold: number) => advisorCostRecommendations(VMS, threshold).find((r) => r.vm === vm)

export const challenges: SimChallenge[] = [
  {
    id: 'budget-no-stop',
    kind: 'predict',
    setup: ['Monthly budget: $1,000 at subscription scope. 30-day month.', 'Spend is $40 per day ($1,200 for the month).', 'One alert: Actual cost at 100%, email only. No action group.'],
    question: 'What happens when the budget is passed?',
    options: [
      { id: 'stopped', label: 'Azure stops the VMs at $1,000' },
      { id: 'email', label: 'An email is sent; spending continues' },
      { id: 'deleted', label: 'Resources are deleted' },
      { id: 'silent', label: 'Nothing; the alert never fires' },
    ],
    answer: () => {
      const r = simulateBudget(B_OVER)
      if (r.fired.length === 0) return 'silent'
      return r.total > B_OVER.amount ? 'email' : 'stopped'
    },
    explain: () => `${describe(B_OVER)} A budget only alerts. It never stops or deletes resources by itself.`,
  },
  {
    id: 'budget-forecast-first',
    kind: 'predict',
    setup: ['Monthly budget: $1,000. 30-day month. Spend is a steady $40 per day.', 'Alert 1: Actual cost at 100%.', 'Alert 2: Forecasted cost at 100%.'],
    question: 'Which alert arrives first?',
    options: [
      { id: 'act', label: 'Actual 100%' },
      { id: 'fc', label: 'Forecasted 100%' },
      { id: 'same', label: 'Both on the same day' },
    ],
    answer: () => {
      const f = simulateBudget(B_RACE).fired
      const a = f.find((x) => x.conditionId === 'act')?.observedOn ?? Infinity
      const c = f.find((x) => x.conditionId === 'fc')?.observedOn ?? Infinity
      return a === c ? 'same' : a < c ? 'act' : 'fc'
    },
    explain: () => describe(B_RACE),
  },
  {
    id: 'budget-data-delay',
    kind: 'predict',
    setup: ['Monthly budget: $1,000. Spend is $50 per day.', 'Alert: Actual cost at 50% ($500).', 'Cost data reaches Cost Management 1 day late.'],
    question: 'On which day does the alert email arrive?',
    options: [
      { id: '9', label: 'Day 9' },
      { id: '10', label: 'Day 10' },
      { id: '11', label: 'Day 11' },
      { id: 'never', label: 'Never' },
    ],
    answer: () => String(simulateBudget(B_DELAY).fired[0]?.observedOn ?? 'never'),
    explain: () => `${describe(B_DELAY)} Alerts are checked against data that is already a little old, so they always come after the spend.`,
  },
  {
    id: 'budget-just-under',
    kind: 'predict',
    setup: ['Monthly budget: $1,000. 30-day month.', 'Spend is $33 per day.', 'Alert: Actual cost at 100%.'],
    question: 'Does the alert fire this month?',
    options: [
      { id: 'yes', label: 'Yes' },
      { id: 'no', label: 'No' },
    ],
    answer: () => (simulateBudget(B_UNDER).fired.length ? 'yes' : 'no'),
    explain: () => describe(B_UNDER),
  },
  {
    id: 'budget-forecast-false-alarm',
    kind: 'predict',
    setup: ['Monthly budget: $1,000. 30-day month.', 'Spend is $100 per day for 3 days (a migration), then $10 per day.', 'Alert: Forecasted cost at 100%.'],
    question: 'What happens?',
    options: [
      { id: 'false-alarm', label: 'The alert fires, but the month ends under budget' },
      { id: 'true-alarm', label: 'The alert fires and the month ends over budget' },
      { id: 'quiet', label: 'The alert never fires' },
    ],
    answer: () => {
      const r = simulateBudget(B_FRONT)
      if (!r.fired.length) return 'quiet'
      return r.overBudget ? 'true-alarm' : 'false-alarm'
    },
    explain: () => `${describe(B_FRONT)} The forecast projects early spend forward, so a short spike can trigger a forecast alert.`,
  },
  {
    id: 'budget-automation',
    kind: 'predict',
    setup: ['Monthly budget: $1,000. Spend is $40 per day.', 'Alert: Actual cost at 80%. Its action group runs a runbook that cuts spend to 20% (deallocates most VMs).'],
    question: 'Does the month end over budget?',
    options: [
      { id: 'over', label: 'Yes, over budget' },
      { id: 'under', label: 'No, within budget' },
    ],
    answer: () => (simulateBudget(B_AUTO).overBudget ? 'over' : 'under'),
    explain: () => `${describe(B_AUTO)} Only the action group's automation reduced the spend; the budget itself does not.`,
  },
  fixRound(
    'budget-fix-action-group',
    ['Monthly budget: $1,000 at subscription scope. Spend is $40 per day ($1,200 for the month).', 'Today there are no alerts.', 'Spend must stay within the budget.'],
    'Which single change keeps the month within budget?',
    [
      { id: 'email90', label: 'Actual 90% alert, email only', input: budget({ conditions: [{ id: 'c', type: 'Actual', percent: 90 }] }) },
      { id: 'fc-runbook', label: 'Forecasted 100% alert with an action group runbook that cuts spend to 10%', input: budget({ conditions: [{ id: 'c', type: 'Forecasted', percent: 100 }], automation: { conditionId: 'c', reduceTo: 0.1 } }) },
      { id: 'actual120', label: 'Actual 120% alert, email only', input: budget({ conditions: [{ id: 'c', type: 'Actual', percent: 120 }] }) },
      { id: 'no-delay', label: 'Actual 100% alert, email only, with no data delay', input: budget({ dataDelayDays: 0, conditions: [{ id: 'c', type: 'Actual', percent: 100 }] }) },
    ],
  ),
  fixRound(
    'budget-fix-threshold',
    ['Monthly budget: $1,000. Spend is $40 per day.', 'An action group runbook stops all VMs (spend drops to $0) when its alert fires.', 'Cost data is 1 day late.'],
    'Which alert should trigger the runbook so the month stays within budget?',
    [
      { id: 'a100', label: 'Actual 100% with the runbook', input: budget({ conditions: [{ id: 'c', type: 'Actual', percent: 100 }], automation: { conditionId: 'c', reduceTo: 0 } }) },
      { id: 'a90', label: 'Actual 90% with the runbook', input: budget({ conditions: [{ id: 'c', type: 'Actual', percent: 90 }], automation: { conditionId: 'c', reduceTo: 0 } }) },
      { id: 'a90-email', label: 'Actual 90%, email only', input: budget({ conditions: [{ id: 'c', type: 'Actual', percent: 90 }] }) },
      { id: 'f150', label: 'Forecasted 150% with the runbook', input: budget({ conditions: [{ id: 'c', type: 'Forecasted', percent: 150 }], automation: { conditionId: 'c', reduceTo: 0 } }) },
    ],
  ),
  {
    id: 'budget-advisor-count',
    kind: 'predict',
    setup: ['Azure Advisor CPU threshold: 10%.', 'vm-idle: average CPU 2%. vm-quiet: 8%. vm-busy: 14%.'],
    question: 'How many VMs get a cost recommendation?',
    options: ['0', '1', '2', '3'].map((n) => ({ id: n, label: n })),
    answer: () => String(advisorCostRecommendations(VMS, 10).length),
    explain: () => advisorCostRecommendations(VMS, 10).map((r) => `${r.vm}: ${r.reason}`).join(' ') + ' Other VMs are at or above the threshold.',
  },
  {
    id: 'budget-advisor-kind',
    kind: 'predict',
    setup: ['Azure Advisor CPU threshold: 5%.', 'vm-idle: average CPU 2%, costs $140 per month.'],
    question: 'What does Advisor recommend for vm-idle?',
    options: [
      { id: 'shutdown', label: 'Shut down or deallocate it' },
      { id: 'resize', label: 'Right-size to a smaller SKU' },
      { id: 'none', label: 'No recommendation' },
    ],
    answer: () => {
      const r = vmRec('vm-idle', 5)
      return !r ? 'none' : r.recommendation.startsWith('Shut down') ? 'shutdown' : 'resize'
    },
    explain: () => {
      const r = vmRec('vm-idle', 5)
      return r ? `${r.recommendation}. ${r.reason} Estimated saving about ${money(r.estimatedMonthlySaving)} per month.` : 'No recommendation.'
    },
  },
  {
    id: 'budget-advisor-threshold',
    kind: 'predict',
    setup: ['Azure Advisor CPU threshold: 5% (the default).', 'vm-quiet: average CPU 8%.'],
    question: 'What does Advisor recommend for vm-quiet?',
    options: [
      { id: 'shutdown', label: 'Shut down or deallocate it' },
      { id: 'resize', label: 'Right-size to a smaller SKU' },
      { id: 'none', label: 'No recommendation' },
    ],
    answer: () => {
      const r = vmRec('vm-quiet', 5)
      return !r ? 'none' : r.recommendation.startsWith('Shut down') ? 'shutdown' : 'resize'
    },
    explain: () => {
      const r = vmRec('vm-quiet', 5)
      return r ? `${r.recommendation}. ${r.reason}` : 'Average CPU 8% is not below the 5% threshold, so Advisor makes no recommendation. Raise the threshold (10, 15, 20 or 100%) to catch it.'
    },
  },
]
