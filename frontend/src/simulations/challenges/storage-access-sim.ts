import { evaluateStorageRequest, type AccountAuthConfig, type NetworkConfig, type Request } from '../storageAccess'
import type { SimChallenge } from './types'

/** Challenge rounds for the storage access simulator. Every answer comes from evaluateStorageRequest(). */

const net = (o: Partial<NetworkConfig> = {}): NetworkConfig => ({ publicAccess: 'selected', ipRules: ['203.0.113.0/24'], vnetRules: ['snet-app'], allowTrustedServices: true, ...o })
const acct = (o: Partial<AccountAuthConfig> = {}): AccountAuthConfig => ({
  allowSharedKeyAccess: true,
  keyVersion: { key1: 1, key2: 1 },
  allowBlobAnonymousAccess: false,
  containerAnonymousLevel: 'private',
  storedPolicies: [{ id: 'partner-read', permissions: ['read', 'list'], expiresInHours: 720 }],
  ...o,
})
const req = (o: Partial<Request> = {}): Request => ({ source: 'internet', clientIp: '203.0.113.10', https: true, op: 'read', auth: 'account-key', dataRoles: [], ...o })

const RESULT_OPTIONS = [
  { id: 'allowed', label: 'Allowed (HTTP 200)' },
  { id: 'network', label: 'Blocked by the network rules (403)' },
  { id: 'authorization', label: 'Network passes, but authorization fails (403)' },
]

function outcome(r: Request, n: NetworkConfig, a: AccountAuthConfig): string {
  const res = evaluateStorageRequest(r, n, a)
  return res.allowed ? 'allowed' : res.steps[res.steps.length - 1]!.layer
}
function reason(r: Request, n: NetworkConfig, a: AccountAuthConfig): string {
  const res = evaluateStorageRequest(r, n, a)
  return res.steps.map((s) => `${s.layer === 'network' ? 'Network' : 'Authorization'}: ${s.detail}`).join(' ')
}

function predict(id: string, setup: string[], question: string, r: Request, n: NetworkConfig, a: AccountAuthConfig): SimChallenge {
  return { id, kind: 'predict', setup, question, options: RESULT_OPTIONS, answer: () => outcome(r, n, a), explain: () => reason(r, n, a) }
}

interface FixOption { id: string; label: string; r: Request; n: NetworkConfig; a: AccountAuthConfig }
function fix(id: string, setup: string[], question: string, opts: FixOption[]): SimChallenge {
  return {
    id, kind: 'fix', setup, question,
    options: opts.map(({ id: oid, label }) => ({ id: oid, label })),
    answer: () => opts.find((o) => evaluateStorageRequest(o.r, o.n, o.a).allowed)?.id ?? opts[0]!.id,
    explain: () => opts.map((o) => `${o.label}: ${evaluateStorageRequest(o.r, o.n, o.a).allowed ? 'works.' : 'still fails.'} ${reason(o.r, o.n, o.a)}`).join(' '),
  }
}

const sasKey1 = { type: 'service' as const, signedWith: 'key1' as const, permissions: ['read' as const], expiresInHours: 8, httpsOnly: true, keyVersionAtSigning: 1 }

export const challenges: SimChallenge[] = [
  predict('sa-ip-not-listed',
    ['Public network access: Enabled from selected networks.', 'IP rule: 203.0.113.0/24.', 'A laptop on the internet with IP 198.51.100.20 reads a blob.', 'It uses the account key (Shared Key).'],
    'What happens to the request?',
    req({ clientIp: '198.51.100.20' }), net(), acct()),
  predict('sa-no-endpoint',
    ['Public network access: Enabled from selected networks.', 'Virtual network (VNet) rule: snet-app only.', 'A VM in snet-legacy reads a blob. snet-legacy has no Microsoft.Storage service endpoint.', 'It uses the account key.'],
    'What happens to the request?',
    req({ source: 'vnet-no-endpoint', subnet: 'snet-legacy', clientIp: '10.0.9.4' }), net(), acct()),
  predict('sa-private-endpoint',
    ['Public network access: Disabled.', 'A VM reads a blob through a private endpoint.', 'It signs in with Microsoft Entra ID.', 'The VM identity has the Storage Blob Data Reader role.'],
    'What happens to the request?',
    req({ source: 'private-endpoint', clientIp: '10.0.1.4', auth: 'entra-id', dataRoles: ['Storage Blob Data Reader'] }), net({ publicAccess: 'disabled' }), acct()),
  predict('sa-owner-no-data-role',
    ['Public network access: Enabled from all networks.', 'A user signs in with Microsoft Entra ID and reads a blob.', 'The user has the Owner role on the storage account. No other role.'],
    'What happens to the request?',
    req({ auth: 'entra-id', dataRoles: ['Owner'] }), net({ publicAccess: 'all' }), acct()),
  predict('sa-rotated-key',
    ['Public network access: Enabled from all networks.', 'A service shared access signature (SAS) for read was signed with key1.', 'Later, an admin rotated (regenerated) key1.', 'A partner now reads a blob with the old SAS.'],
    'What happens to the request?',
    req({ auth: 'service-sas', sas: sasKey1 }), net({ publicAccess: 'all' }), acct({ keyVersion: { key1: 2, key2: 1 } })),
  fix('sa-fix-after-rotation',
    ['Public network access: Enabled from all networks.', 'A read SAS was signed with key1, and key1 was then rotated.', 'Reads with that SAS now fail with 403.'],
    'Which single change makes the read work again?',
    [
      { id: 'extend', label: 'Keep the same SAS but give it a longer expiry', r: req({ auth: 'service-sas', sas: { ...sasKey1, expiresInHours: 720 } }), n: net({ publicAccess: 'all' }), a: acct({ keyVersion: { key1: 2, key2: 1 } }) },
      { id: 'new-sas', label: 'Create a new SAS signed with key2 (not rotated)', r: req({ auth: 'service-sas', sas: { ...sasKey1, signedWith: 'key2', keyVersionAtSigning: 1 } }), n: net({ publicAccess: 'all' }), a: acct({ keyVersion: { key1: 2, key2: 1 } }) },
      { id: 'ip-rule', label: 'Add the partner IP to the firewall IP rules', r: req({ auth: 'service-sas', sas: sasKey1 }), n: net({ publicAccess: 'all', ipRules: ['203.0.113.10'] }), a: acct({ keyVersion: { key1: 2, key2: 1 } }) },
    ]),
  predict('sa-expiry-now',
    ['Public network access: Enabled from all networks.', 'A read SAS signed with key1 (not rotated).', 'The SAS expiry time is exactly now: 0 hours left.'],
    'What happens to a read with this SAS?',
    req({ auth: 'service-sas', sas: { ...sasKey1, expiresInHours: 0 } }), net({ publicAccess: 'all' }), acct()),
  predict('sa-policy-deleted',
    ['Public network access: Enabled from all networks.', 'A service SAS uses the stored access policy "partner-read".', 'An admin deletes the stored access policy "partner-read".', 'A partner reads a blob with the SAS.'],
    'What happens to the request?',
    req({ auth: 'service-sas', sas: { ...sasKey1, policyId: 'partner-read' } }), net({ publicAccess: 'all' }), acct({ storedPolicies: [] })),
  predict('sa-missing-permission',
    ['Public network access: Enabled from all networks.', 'An account SAS signed with key1 grants read and list only.', 'An app uses it to write (upload) a blob.'],
    'What happens to the request?',
    req({ op: 'write', auth: 'account-sas', sas: { ...sasKey1, type: 'account', permissions: ['read', 'list'] } }), net({ publicAccess: 'all' }), acct()),
  fix('sa-fix-shared-key-off',
    ['Public network access: Enabled from all networks.', 'Allow storage account key access: Disabled.', 'An app reads a blob with an account SAS signed with key1. It fails with 403.'],
    'Which single change makes the read work?',
    [
      { id: 'longer', label: 'Create a new account SAS with a longer expiry', r: req({ auth: 'account-sas', sas: { ...sasKey1, type: 'account', expiresInHours: 720 } }), n: net({ publicAccess: 'all' }), a: acct({ allowSharedKeyAccess: false }) },
      { id: 'key2', label: 'Sign the account SAS with key2 instead', r: req({ auth: 'account-sas', sas: { ...sasKey1, type: 'account', signedWith: 'key2' } }), n: net({ publicAccess: 'all' }), a: acct({ allowSharedKeyAccess: false }) },
      { id: 'udsas', label: 'Use a user delegation SAS (signed with an Entra ID delegation key)', r: req({ auth: 'user-delegation-sas', sas: { ...sasKey1, type: 'user-delegation', signedWith: 'delegation-key', keyVersionAtSigning: 0 } }), n: net({ publicAccess: 'all' }), a: acct({ allowSharedKeyAccess: false }) },
    ]),
  predict('sa-same-region-ip-rule',
    ['Public network access: Enabled from selected networks.', 'IP rule: 203.0.113.0/24.', 'An Azure service in the same region as the account calls from 203.0.113.50.', 'It is not on the trusted services list. It uses the account key.'],
    'What happens to the request?',
    req({ source: 'same-region-azure', clientIp: '203.0.113.50' }), net(), acct()),
  predict('sa-trusted-service',
    ['Public network access: Enabled from selected networks.', 'Exception "Allow Azure services on the trusted services list" is on.', 'A trusted Azure service writes a blob with Microsoft Entra ID.', 'Its identity has Storage Blob Data Contributor.'],
    'What happens to the request?',
    req({ source: 'trusted-service', clientIp: '20.0.0.1', op: 'write', auth: 'entra-id', dataRoles: ['Storage Blob Data Contributor'] }), net(), acct()),
]
