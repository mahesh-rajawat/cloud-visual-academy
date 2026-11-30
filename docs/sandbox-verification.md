# Azure sandbox: documentation verification and limits

Each simulated rule, where it comes from, and how it was checked. Microsoft Learn rate-limits automated requests
from this machine, so pages were read from Microsoft's public documentation repositories (MicrosoftDocs/azure-docs,
azure-monitor-docs, entra-docs), which publish the same articles.

Status values:
- **Checked (30 Nov 2026)**: the rule was compared with the article text on that date.
- **From lesson review**: the same fact was verified during the AZ-104 content reviews of 23–24 November 2026
  (`docs/az104-content-review-2026-11-23.md`) and is reused here unchanged.
- **Simulation choice**: a deliberate simplification, described under Limits.

## Rules

| Rule in the engine | Source | Status |
|---|---|---|
| Locks apply to every user, including Owner; inherited by child scopes; most restrictive wins | [Lock your resources](https://learn.microsoft.com/azure/azure-resource-manager/management/lock-resources) | Checked (30 Nov 2026) |
| ReadOnly blocks POST actions: listing storage keys, starting/restarting VMs | same | Checked (30 Nov 2026) |
| ReadOnly on a storage account blocks role assignments on it (extension resources inherit locks) | same | Checked (30 Nov 2026). **Engine corrected** on that date: it had exempted role assignments from locks |
| A delete lock on a resource blocks deleting its resource group | same | Checked (30 Nov 2026) |
| Locks affect control-plane operations only | same | Checked (30 Nov 2026) |
| Owner/User Access Administrator can manage locks; Contributor can't | same | Checked (30 Nov 2026) |
| Autoscale: any scale-out rule triggers a scale-out, to the highest new count | [Understand autoscale settings](https://learn.microsoft.com/azure/azure-monitor/autoscale/autoscale-understanding-settings) | Checked (30 Nov 2026) |
| Autoscale: scale in only when all scale-in rules trigger, removing the fewest instances | same | Checked (30 Nov 2026). **Engine corrected** on that date: it removed the most |
| Enhanced VM backup policy: every 4, 6, 8, 12 or 24 hours | [Enhanced policy for Azure VM backup](https://learn.microsoft.com/azure/backup/backup-azure-vms-enhanced-policy) | Checked (30 Nov 2026) |
| Private endpoint DNS uses privatelink.blob.core.windows.net linked to the client VNet | [Private endpoint DNS](https://learn.microsoft.com/azure/private-link/private-endpoint-dns) | Checked (30 Nov 2026) |
| Microsoft.Storage service endpoint reaches accounts in the same region | [Storage network security](https://learn.microsoft.com/azure/storage/common/storage-network-security) | Checked (30 Nov 2026) |
| NSG: priority order, first match wins; inbound subnet then NIC, outbound NIC then subnet; default rules 65000/65001/65500; stateful | [How NSGs filter traffic](https://learn.microsoft.com/azure/virtual-network/network-security-group-how-it-works) | From lesson review (engine code in `simulations/nsg.ts`, tested since the lesson simulators) |
| Standard public IP closed to inbound until an NSG allows it; Basic retired 30 Sep 2025 | [Public IP addresses](https://learn.microsoft.com/azure/virtual-network/ip-services/public-ip-addresses) | From lesson review |
| Peering needs both sides (Initiated vs Connected); not transitive; forwarded traffic needs "allow forwarded traffic" | [VNet peering](https://learn.microsoft.com/azure/virtual-network/virtual-network-peering-overview) | From lesson review |
| Routing: longest prefix; user routes beat BGP beat system routes for equal prefixes | [Traffic routing](https://learn.microsoft.com/azure/virtual-network/virtual-networks-udr-overview) | From lesson review |
| Azure keeps 5 addresses per subnet; subnets /29 or larger; no overlap | [VNet FAQ](https://learn.microsoft.com/azure/virtual-network/virtual-networks-faq) | From lesson review |
| RBAC: union of assignments at scope and parents, through groups; NotActions subtract; DataActions separate from Actions | [Azure RBAC](https://learn.microsoft.com/azure/role-based-access-control/role-definitions) | From lesson review |
| Built-in role permissions used (Owner, Contributor, Reader, UAA, RBAC Administrator, VM/Network/Storage Account Contributor, Storage Blob Data Reader/Contributor, Resource Policy Contributor, Backup Contributor, Monitoring Contributor) | [Built-in roles](https://learn.microsoft.com/azure/role-based-access-control/built-in-roles) | Simulation choice: action lists are shortened to the operations the sandbox has |
| Policy Deny blocks create/update, not existing resources; DoNotEnforce reports only; exclusions | [Policy assignment structure](https://learn.microsoft.com/azure/governance/policy/concepts/assignment-structure) | From lesson review |
| Storage names 3–24 lowercase letters/numbers; premium = LRS/ZRS; infrastructure encryption at creation | [Storage account overview](https://learn.microsoft.com/azure/storage/common/storage-account-overview) | From lesson review |
| Soft delete 1–365 days; versioning for overwrites; container soft delete separate | [Data protection overview](https://learn.microsoft.com/azure/storage/blobs/data-protection-overview) | From lesson review |
| Recovery Services vault protects VMs in its own region; redundancy fixed after protecting items; CRR needs GRS | [Recovery Services vaults](https://learn.microsoft.com/azure/backup/backup-azure-recovery-services-vault-overview) | From lesson review |
| Key Vault resource logs need a diagnostic setting; up to 5 per resource | [Key Vault logging](https://learn.microsoft.com/azure/key-vault/general/logging) | From lesson review |
| A VNet can autoregister in only one private DNS zone | [Private DNS autoregistration](https://learn.microsoft.com/azure/dns/private-dns-autoregistration) | From lesson review |

## Limits (simulation choices)

- **Resize availability**: resizing a running VM to Standard_E4s_v5 fails with "deallocate first". Real availability
  depends on the hardware cluster; the sandbox picks one size to demonstrate the documented behaviour.
- **Network appliances** forward everything once IP forwarding is on; their own firewall rules aren't modelled.
  Return traffic paths aren't traced.
- **Next hops** VirtualNetworkGateway and Internet between VMs are reported as "not simulated", never as success.
- **Policy**: four built-in definitions (Allowed locations, Require a tag, Allowed VM sizes, Storage public network
  access) with the Deny effect and DoNotEnforce; no Modify, Audit-only, DeployIfNotExists or remediation yet.
- **Storage access** covers blob requests only (read, list, upload); SAS tokens and stored access policies aren't in
  the sandbox yet.
- **Directory**: users, groups and managed identities come from the lab; creating them isn't simulated.
- **Monitoring**: diagnostic settings record where logs go; no log data or KQL is generated.
- **Locks on deleting role assignments** follow the extension-resource rule; Microsoft's article gives the storage
  account example explicitly, not every combination.

## Real-Azure lab execution status

The optional "Do it in real Azure" steps for each pilot lab are written from the documentation and the lesson
hands-on labs. None has been run end to end by us in a real subscription yet. Record runs here (date, lab, result).
