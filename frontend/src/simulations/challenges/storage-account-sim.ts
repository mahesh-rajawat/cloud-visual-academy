import { buildAzCopy, validateAccount, validateAccountName, validateContainerName, validateShare, type AccountDraft, type AzCopyDraft, type ShareDraft } from '../storageAccount'
import type { SimChallenge } from './types'

/** Challenge rounds for the storage account simulator. Every answer comes from the storageAccount engine. */

const draft = (o: Partial<AccountDraft> = {}): AccountDraft => ({
  name: 'stcontoso01', kind: 'StorageV2', redundancy: 'LRS', hierarchicalNamespace: false, minimumTls: '1.2', secureTransfer: true, allowBlobAnonymousAccess: false,
  encryption: { keySource: 'Microsoft-managed', vaultSoftDelete: true, vaultPurgeProtection: true, identityHasKeyAccess: true, infrastructureEncryption: false },
  ...o,
})
const share = (o: Partial<ShareDraft> = {}): ShareDraft => ({ name: 'finance', protocol: 'SMB', tier: 'Transaction optimized', quotaGiB: 1024, ...o })
const azcopy = (o: Partial<AzCopyDraft> = {}): AzCopyDraft => ({ verb: 'copy', source: 'local', dest: 'blob', auth: 'login', recursive: true, deleteDestination: false, hasDataRole: true, ...o })

const VALID = [{ id: 'valid', label: 'Accepted' }, { id: 'invalid', label: 'Rejected with an error' }]
const verdict = (errors: Array<string | null>) => (errors.filter(Boolean).length ? 'invalid' : 'valid')
const why = (errors: Array<string | null>, okText: string) => (errors.filter(Boolean).length ? errors.filter(Boolean).join(' ') : okText)

function check(id: string, setup: string[], question: string, run: () => Array<string | null>, okText: string): SimChallenge {
  return { id, kind: 'predict', setup, question, options: VALID, answer: () => verdict(run()), explain: () => why(run(), okText) }
}

interface FixOption { id: string; label: string; run: () => Array<string | null> }
function fix(id: string, setup: string[], question: string, opts: FixOption[]): SimChallenge {
  return {
    id, kind: 'fix', setup, question,
    options: opts.map(({ id: oid, label }) => ({ id: oid, label })),
    answer: () => opts.find((o) => verdict(o.run()) === 'valid')?.id ?? opts[0]!.id,
    explain: () => opts.map((o) => `${o.label}: ${verdict(o.run()) === 'valid' ? 'works.' : `still fails. ${o.run().filter(Boolean).join(' ')}`}`).join(' '),
  }
}

const cmkNoPurge = { keySource: 'Customer-managed' as const, vaultSoftDelete: true, vaultPurgeProtection: false, identityHasKeyAccess: true, infrastructureEncryption: false }

export const challenges: SimChallenge[] = [
  check('acct-name-hyphen', ['You create a new storage account named "st-contoso-01".'], 'Is the name accepted?', () => [validateAccountName('st-contoso-01')], 'The name is valid.'),
  check('acct-name-24', ['You create a new storage account named "stcontosoprod0123456789a".', 'The name has exactly 24 characters: lowercase letters and numbers.', 'Nobody else uses this name.'], 'Is the name accepted?', () => [validateAccountName('stcontosoprod0123456789a')], 'Valid: 24 characters is the maximum, and only lowercase letters and numbers are used.'),
  check('acct-premium-grs', ['Account type: Premium block blobs.', 'Redundancy: geo-redundant storage (GRS).'], 'Is this account configuration accepted?', () => validateAccount(draft({ kind: 'BlockBlobStorage', redundancy: 'GRS' }), { existing: false }).errors, 'The configuration is valid.'),
  fix('acct-fix-cmk',
    ['Standard general-purpose v2 account.', 'Encryption: customer-managed key (CMK) in a key vault.', 'Key vault: soft delete on, purge protection off.', 'The account identity can get, wrap and unwrap the key.'],
    'Which single change makes the configuration valid?',
    [
      { id: 'grs', label: 'Change redundancy to GRS', run: () => validateAccount(draft({ redundancy: 'GRS', encryption: cmkNoPurge }), { existing: false }).errors },
      { id: 'purge', label: 'Turn on purge protection on the key vault', run: () => validateAccount(draft({ encryption: { ...cmkNoPurge, vaultPurgeProtection: true } }), { existing: false }).errors },
      { id: 'infra', label: 'Turn on infrastructure (double) encryption', run: () => validateAccount(draft({ encryption: { ...cmkNoPurge, infrastructureEncryption: true } }), { existing: false }).errors },
    ]),
  check('acct-infra-later', ['The storage account already exists.', 'It was created without infrastructure encryption.', 'You now try to turn infrastructure encryption on.'], 'Is the change accepted?', () => validateAccount(draft({ encryption: { ...draft().encryption, infrastructureEncryption: true } }), { existing: true, existingInfraEncryption: false }).errors, 'The change is valid.'),
  check('acct-nfs-standard', ['Account type: Standard general-purpose v2.', 'You create a file share named "finance" with the NFS protocol.', 'Tier: Transaction optimized. Quota: 1024 GiB.'], 'Is the file share accepted?', () => validateShare(share({ protocol: 'NFS' }), 'StorageV2', false), 'The share is valid.'),
  check('acct-quota-5120', ['Account type: Standard general-purpose v2.', 'Large file shares: off.', 'SMB file share "finance", Transaction optimized, quota exactly 5120 GiB (5 TiB).'], 'Is the file share accepted?', () => validateShare(share({ quotaGiB: 5120 }), 'StorageV2', false), 'Valid: 5120 GiB is the largest quota without large file shares.'),
  fix('acct-fix-quota',
    ['Account type: Standard general-purpose v2.', 'Large file shares: off.', 'SMB file share "finance", Transaction optimized, quota 10240 GiB (10 TiB).'],
    'Which single change makes the share valid?',
    [
      { id: 'hot', label: 'Change the share tier to Hot', run: () => validateShare(share({ quotaGiB: 10240, tier: 'Hot' }), 'StorageV2', false) },
      { id: 'large', label: 'Enable large file shares on the account', run: () => validateShare(share({ quotaGiB: 10240 }), 'StorageV2', true) },
      { id: 'nfs', label: 'Change the protocol to NFS', run: () => validateShare(share({ quotaGiB: 10240, protocol: 'NFS' }), 'StorageV2', false) },
    ]),
  check('acct-container-hyphens', ['You create a blob container named "app--logs".'], 'Is the container name accepted?', () => [validateContainerName('app--logs')], 'The name is valid.'),
  {
    id: 'acct-azcopy-owner',
    kind: 'predict',
    setup: ['You run azcopy login, then azcopy copy from C:\\reports to a blob container.', 'Your user has the Owner role on the storage account.', 'Your user has no Storage Blob Data role.'],
    question: 'What happens?',
    options: [{ id: 'works', label: 'The upload works' }, { id: 'fails', label: 'Login works, but the upload fails with 403' }],
    answer: () => (buildAzCopy(azcopy({ hasDataRole: false })).errors.length ? 'fails' : 'works'),
    explain: () => [...buildAzCopy(azcopy({ hasDataRole: false })).errors, ...buildAzCopy(azcopy({ hasDataRole: false })).notes].join(' '),
  },
  fix('acct-fix-azcopy',
    ['You run azcopy login, then azcopy copy from C:\\reports to a blob container.', 'Your user has Owner on the account and no data role. The upload fails with 403.'],
    'Which single change makes the upload work (still using azcopy login)?',
    [
      { id: 'recursive', label: 'Add --recursive to the command', run: () => buildAzCopy(azcopy({ hasDataRole: false, recursive: true })).errors },
      { id: 'sync', label: 'Use azcopy sync instead of copy', run: () => buildAzCopy(azcopy({ hasDataRole: false, verb: 'sync' })).errors },
      { id: 'role', label: 'Assign Storage Blob Data Contributor to your user', run: () => buildAzCopy(azcopy({ hasDataRole: true })).errors },
    ]),
  check('acct-premium-files-zrs', ['Account type: Premium file shares.', 'Redundancy: zone-redundant storage (ZRS).'], 'Is this account configuration accepted?', () => validateAccount(draft({ kind: 'FileStorage', redundancy: 'ZRS' }), { existing: false }).errors, 'Valid: Premium file share accounts support LRS and ZRS.'),
]
