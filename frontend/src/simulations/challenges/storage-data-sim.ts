import { applyOps, objectReplicationCheck, readBlob, rehydrateTime, replicateBlob, runLifecycle, shareRecovery, type BlobState, type DataOp, type LifecycleRule, type ProtectionConfig, type ReplicationAccount } from '../storageData'
import type { SimChallenge } from './types'

/** Challenge rounds for the blob data protection simulator. Every answer comes from the storageData engine. */

const blob = (o: Partial<BlobState> = {}): BlobState => ({ name: 'logs/app.log', tier: 'Hot', modifiedDay: 0, lastAccessDay: 0, tierChangedDay: 0, deleted: false, ...o })
const rule = (o: Partial<LifecycleRule>): LifecycleRule => ({ id: 'r', prefix: 'logs/', action: 'Cool', afterDays: 30, basis: 'modified', ...o })

const TIER_OPTIONS = [{ id: 'Hot', label: 'Still Hot' }, { id: 'Cool', label: 'Cool' }, { id: 'Archive', label: 'Archive' }, { id: 'deleted', label: 'Deleted' }]
function lifecycle(id: string, setup: string[], question: string, rules: LifecycleRule[], days: number): SimChallenge {
  const run = () => runLifecycle([blob()], rules, days, false)
  return {
    id, kind: 'predict', setup, question, options: TIER_OPTIONS,
    answer: () => { const b = run().blobs[0]!; return b.deleted ? 'deleted' : b.tier },
    explain: () => {
      const ev = run().events
      return ev.length
        ? `${ev.map((e) => `Day ${e.day}: ${e.action}.`).join(' ')} A rule runs only when the age is greater than its day count. If several actions apply, the least expensive action wins.`
        : `No action ran by day ${days}. "After N days" means the age must be greater than N, so day ${rules[0]!.afterDays} itself is not enough.`
    },
  }
}

const YES_NO = [{ id: 'yes', label: 'Yes, it can be recovered' }, { id: 'no', label: 'No, it is lost' }]
function recover(id: string, setup: string[], question: string, ops: DataOp[], cfg: ProtectionConfig, target: string): SimChallenge {
  const run = () => applyOps(ops, cfg)
  return {
    id, kind: 'predict', setup, question, options: YES_NO,
    answer: () => (run().recoverable.some((r) => r.startsWith(target)) ? 'yes' : 'no'),
    explain: () => {
      const t = run()
      return `Recoverable: ${t.recoverable.length ? t.recoverable.join('; ') : 'nothing'}. Lost: ${t.lost.length ? t.lost.join('; ') : 'nothing'}.`
    },
  }
}

const src: ReplicationAccount = { versioning: true, changeFeed: false, hierarchicalNamespace: false }
const dst: ReplicationAccount = { versioning: true, changeFeed: false, hierarchicalNamespace: false }
const ORS_FIXES: Array<{ id: string; label: string; s: ReplicationAccount; d: ReplicationAccount }> = [
  { id: 'dest-feed', label: 'Turn on change feed on the destination account', s: src, d: { ...dst, changeFeed: true } },
  { id: 'src-feed', label: 'Turn on change feed on the source account', s: { ...src, changeFeed: true }, d: dst },
  { id: 'hns', label: 'Turn on hierarchical namespace on the destination', s: src, d: { ...dst, hierarchicalNamespace: true } },
]

export const challenges: SimChallenge[] = [
  lifecycle('data-lc-day30',
    ['Blob logs/app.log is in the Hot tier. It was last modified on day 0.', 'Lifecycle rule: prefix "logs/", move to Cool when days after modification is greater than 30.', 'The policy runs once a day. Today is day 30.'],
    'Which tier is the blob in on day 30?',
    [rule({})], 30),
  lifecycle('data-lc-day31',
    ['Blob logs/app.log is in the Hot tier. It was last modified on day 0.', 'Lifecycle rule: prefix "logs/", move to Cool when days after modification is greater than 30.', 'The policy runs once a day. Today is day 31.'],
    'Which tier is the blob in on day 31?',
    [rule({})], 31),
  lifecycle('data-lc-cheapest',
    ['Blob logs/app.log is in the Hot tier. It was last modified on day 0.', 'Rule A: move to Archive after more than 60 days.', 'Rule B: delete after more than 60 days.', 'Today is day 61.'],
    'What happens to the blob?',
    [rule({ id: 'a', action: 'Archive', afterDays: 60 }), rule({ id: 'b', action: 'delete', afterDays: 60 })], 61),
  {
    id: 'data-early-deletion',
    kind: 'predict',
    setup: ['Blob logs/app.log is Hot. It was last modified on day 0.', 'Rule 1: move to Cool after more than 30 days.', 'Rule 2: move to Archive after more than 40 days.', 'The Cool tier has a 30-day minimum. Leaving it early costs an early deletion charge.'],
    question: 'When the blob moves from Cool to Archive, how many days of early deletion charge apply?',
    options: [{ id: '0', label: '0 days' }, { id: '10', label: '10 days' }, { id: '20', label: '20 days' }, { id: '30', label: '30 days' }],
    answer: () => String(runLifecycle([blob()], [rule({ id: '1', action: 'Cool', afterDays: 30 }), rule({ id: '2', action: 'Archive', afterDays: 40 })], 45, false).events.find((e) => e.action.includes('Archive'))?.earlyDeletionDays ?? 0),
    explain: () => {
      const ev = runLifecycle([blob()], [rule({ id: '1', action: 'Cool', afterDays: 30 }), rule({ id: '2', action: 'Archive', afterDays: 40 })], 45, false).events
      return `${ev.map((e) => `Day ${e.day}: ${e.action} (early deletion: ${e.earlyDeletionDays} days).`).join(' ')} The blob stayed in Cool for less than 30 days, so the missing days are charged.`
    },
  },
  {
    id: 'data-read-archive',
    kind: 'predict',
    setup: ['Blob report.pdf is in the Archive tier.', 'An app sends a normal read (Get Blob) request.'],
    question: 'What does the app get?',
    options: [{ id: 'ok', label: 'The file (200 OK), just slower' }, { id: 'fail', label: 'An error: the blob must be rehydrated first' }],
    answer: () => (readBlob(blob({ name: 'report.pdf', tier: 'Archive' })).ok ? 'ok' : 'fail'),
    explain: () => readBlob(blob({ name: 'report.pdf', tier: 'Archive' })).detail,
  },
  {
    id: 'data-rehydrate-12gb',
    kind: 'predict',
    setup: ['A 12 GB blob is in the Archive tier.', 'You rehydrate it to Hot with High priority.'],
    question: 'How long can rehydration take?',
    options: [{ id: 'fast', label: 'Usually under 1 hour' }, { id: 'slow', label: 'Up to 15 hours' }],
    answer: () => (rehydrateTime('High', 12) === 'usually under 1 hour' ? 'fast' : 'slow'),
    explain: () => `High priority for 12 GB: ${rehydrateTime('High', 12)}. The "under 1 hour" estimate is only for objects under 10 GB.`,
  },
  recover('data-no-protection',
    ['Blob versioning: off. Blob soft delete: off.', 'You upload config.json (v1), then overwrite it (v2).'],
    'Can you get v1 back?',
    ['write', 'overwrite'], { versioning: false, blobSoftDeleteDays: 0, containerSoftDeleteDays: 0 }, 'v1'),
  recover('data-softdelete-overwrite',
    ['Blob versioning: off. Blob soft delete: on, 7 days.', 'You upload config.json (v1), then overwrite it (v2).'],
    'Can you get v1 back?',
    ['write', 'overwrite'], { versioning: false, blobSoftDeleteDays: 7, containerSoftDeleteDays: 0 }, 'v1'),
  recover('data-container-deleted',
    ['Blob versioning: on. Blob soft delete: on, 14 days.', 'Container soft delete: off.', 'You upload a blob, overwrite it, then delete the whole container.'],
    'Can you get any data back?',
    ['write', 'overwrite', 'delete-container'], { versioning: true, blobSoftDeleteDays: 14, containerSoftDeleteDays: 0 }, ''),
  {
    id: 'data-fix-ors',
    kind: 'fix',
    setup: ['Object replication from account A (source) to account B (destination).', 'Blob versioning: on in both accounts.', 'Change feed: off in both accounts.', 'Hierarchical namespace: off in both.'],
    question: 'Which single change lets you create the replication policy?',
    options: ORS_FIXES.map(({ id, label }) => ({ id, label })),
    answer: () => ORS_FIXES.find((f) => objectReplicationCheck(f.s, f.d).length === 0)?.id ?? ORS_FIXES[0]!.id,
    explain: () => ORS_FIXES.map((f) => { const e = objectReplicationCheck(f.s, f.d); return `${f.label}: ${e.length ? `still fails. ${e.join(' ')}` : 'works.'}` }).join(' '),
  },
  {
    id: 'data-ors-archive',
    kind: 'predict',
    setup: ['An object replication policy is working.', 'A blob in the source container is in the Archive tier.'],
    question: 'Is this blob copied to the destination container?',
    options: [{ id: 'yes', label: 'Yes, asynchronously' }, { id: 'no', label: 'No' }],
    answer: () => (replicateBlob('Archive', 'write').replicated ? 'yes' : 'no'),
    explain: () => replicateBlob('Archive', 'write').detail,
  },
  {
    id: 'data-share-file-deleted',
    kind: 'predict',
    setup: ['Azure file share "finance". Share soft delete: on, 14 days.', 'The share has no snapshots.', 'A user deletes one file from the share.'],
    question: 'Can you restore the file?',
    options: YES_NO,
    answer: () => (shareRecovery({ snapshots: 0, shareSoftDeleteDays: 14, event: 'file-deleted' }).ok ? 'yes' : 'no'),
    explain: () => shareRecovery({ snapshots: 0, shareSoftDeleteDays: 14, event: 'file-deleted' }).how,
  },
]
