import { simulate, type Failure, type Redundancy } from '../replication'
import type { SimChallenge } from './types'

/** Challenge rounds for the storage redundancy simulator. Every answer comes from simulate(). */

const FAILURE_TEXT: Record<Failure, string> = { none: 'No failure.', node: 'One disk or server fails.', zone: 'The availability zone (datacenter) that holds the primary copies fails.', region: 'The whole primary region is down.' }
const READS = [{ id: 'available', label: 'Reads work from the primary' }, { id: 'available-from-secondary', label: 'Reads work only from the secondary endpoint' }, { id: 'unavailable', label: 'Reads fail' }]
const WRITES = [{ id: 'available', label: 'Writes keep working' }, { id: 'unavailable', label: 'Writes fail' }]

function round(id: string, r: Redundancy, f: Failure, field: 'reads' | 'writes' | 'dataLossRisk'): SimChallenge {
  const options = field === 'reads' ? READS : field === 'writes' ? WRITES : [{ id: 'none', label: 'No data loss' }, { id: 'possible-recent-writes', label: 'Recent writes can be lost' }, { id: 'possible-all', label: 'All data is at risk' }]
  const q = field === 'reads' ? 'What happens to reads?' : field === 'writes' ? 'What happens to writes?' : 'What is the data loss risk?'
  return {
    id, kind: 'predict',
    setup: [`Redundancy: ${r}.`, FAILURE_TEXT[f], 'No failover has been started.'],
    question: q,
    options,
    answer: () => simulate(r, f)[field],
    explain: () => { const o = simulate(r, f); return `${o.summary} ${o.recovery}` },
  }
}

const CHOICES: Redundancy[] = ['ZRS', 'RA-GRS', 'GZRS', 'RA-GZRS']
const meetsGoal = (r: Redundancy) => simulate(r, 'zone').writes === 'available' && simulate(r, 'region').reads !== 'unavailable'

export const challenges: SimChallenge[] = [
  round('rep-lrs-zone', 'LRS', 'zone', 'reads'),
  round('rep-zrs-zone', 'ZRS', 'zone', 'writes'),
  round('rep-zrs-region', 'ZRS', 'region', 'reads'),
  round('rep-ragrs-region', 'RA-GRS', 'region', 'reads'),
  round('rep-grs-region', 'GRS', 'region', 'reads'),
  round('rep-grs-region-loss', 'GRS', 'region', 'dataLossRisk'),
  round('rep-lrs-node', 'LRS', 'node', 'writes'),
  round('rep-gzrs-zone', 'GZRS', 'zone', 'writes'),
  {
    id: 'rep-fix-goal',
    kind: 'fix',
    setup: ['Requirement 1: reads and writes keep working if one availability zone fails.', 'Requirement 2: reads keep working during a region outage, without starting a failover.'],
    question: 'Which redundancy option meets both requirements?',
    options: CHOICES.map((c) => ({ id: c, label: c })),
    answer: () => CHOICES.find(meetsGoal) ?? CHOICES[0]!,
    explain: () => CHOICES.map((c) => `${c}: zone failure → writes ${simulate(c, 'zone').writes}; region outage → reads ${simulate(c, 'region').reads}.`).join(' '),
  },
  {
    id: 'rep-ragzrs-copies',
    kind: 'predict',
    setup: ['Redundancy: RA-GZRS.', FAILURE_TEXT.zone],
    question: 'How many copies of the data still exist?',
    options: ['2', '3', '5', '6'].map((n) => ({ id: n, label: `${n} copies` })),
    answer: () => String(simulate('RA-GZRS', 'zone').survivingCopies),
    explain: () => `${simulate('RA-GZRS', 'zone').summary} The primary region keeps one copy in each of the two healthy zones, and the secondary region keeps three copies (LRS).`,
  },
]
