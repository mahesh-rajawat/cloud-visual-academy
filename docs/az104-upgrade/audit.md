# AZ-104 audit: automated measurements (2026-11-30)

Outline: skills measured as of April 17, 2026. 82 objectives, 47 lessons, 394 questions, 10 sandbox labs.

These numbers come from `scripts/audit_az104.py`. They measure structure and language, not technical accuracy.

## Lessons

| Lesson | Avg words/sentence | Long sentences | Unexplained abbreviations | Missing sections | Questions | Objectives <6 Q |
|---|---|---|---|---|---|---|
| az104-alerts | 11.3 | 4% | – | – | 6 | 0 |
| az104-app-service-domains | 12.0 | 5% | DNS, TLS | G traps | 8 | 2 |
| az104-app-service-ops | 11.8 | 5% | DNS, NAT, NSG, SAS, TLS, VNet | – | 12 | 3 |
| az104-app-service-plans | 11.3 | 5% | TLS | E two examples, G traps | 12 | 3 |
| az104-arm-bicep | 12.2 | 9% | RBAC, VNet | – | 33 | 1 |
| az104-azcopy-explorer | 11.6 | 5% | SAS | G traps | 4 | 1 |
| az104-azure-dns | 12.2 | 6% | DNS | E two examples, G traps | 6 | 0 |
| az104-backup-policy-restore | 12.5 | 6% | CLI, GRS, RPO | E two examples | 10 | 2 |
| az104-backup-reports | 10.6 | 2% | – | E two examples, G traps | 4 | 1 |
| az104-backup-vaults | 11.6 | 6% | GRS, LRS, ZRS | E two examples, G traps | 9 | 2 |
| az104-bastion | 11.1 | 5% | NSG, TLS, VNet | C concept, E two examples, G traps | 5 | 1 |
| az104-container-scaling | 9.8 | 5% | – | G traps | 5 | 1 |
| az104-containers-shares | 14.0 | 6% | LRS, SAS, SMB, VPN, ZRS | F comparison, G traps | 8 | 2 |
| az104-containers | 11.8 | 7% | DNS, RBAC, VNet | – | 13 | 3 |
| az104-cost-management | 11.1 | 3% | – | – | 5 | 1 |
| az104-data-protection | 10.2 | 0% | GRS | K mastery questions | 10 | 3 |
| az104-entra-licensing-guests | 13.1 | 6% | – | – | 9 | 2 |
| az104-entra-users-groups | 13.1 | 10% | CLI, RBAC | – | 9 | 2 |
| az104-files-identity | 11.7 | 3% | RBAC, SMB, VPN | – | 5 | 1 |
| az104-insights-network-watcher | 11.2 | 1% | NSG, VNet, VPN | E two examples | 8 | 2 |
| az104-kql | 12.0 | 4% | – | E two examples | 5 | 1 |
| az104-load-balancer | 12.6 | 5% | DNS, NAT, NSG, TLS, VNet | G traps | 11 | 1 |
| az104-management-groups | 10.9 | 3% | RBAC | – | 5 | 1 |
| az104-monitor-metrics-logs | 11.6 | 8% | KQL, NSG | G traps | 10 | 2 |
| az104-network-troubleshooting | 9.9 | 3% | DNS, NIC, NSG, VNet | E two examples, G traps | 5 | 1 |
| az104-nsg-asg | 10.9 | 3% | – | – | 13 | 0 |
| az104-object-replication | 12.3 | 3% | CLI, GZRS, SLA | G traps | 4 | 1 |
| az104-policy-tags | 11.7 | 5% | CLI | – | 12 | 1 |
| az104-public-ip | 10.9 | 0% | NAT, VPN | E two examples, G traps | 6 | 0 |
| az104-rbac | 12.2 | 6% | CLI | – | 12 | 3 |
| az104-resource-groups-subscriptions | 11.7 | 5% | – | – | 10 | 2 |
| az104-resource-locks | 11.0 | 2% | RBAC, VNet, VPN | – | 5 | 1 |
| az104-service-private-endpoints | 11.3 | 3% | DNS, NAT, NSG, VPN | G traps | 10 | 1 |
| az104-site-recovery | 11.0 | 5% | VNet | G traps | 9 | 2 |
| az104-sspr | 11.7 | 4% | MFA | – | 5 | 1 |
| az104-storage-accounts | 11.5 | 3% | HSM, LRS, NFS, SMB, SSE, TLS, ZRS | – | 9 | 2 |
| az104-storage-keys-sas | 13.7 | 9% | RBAC | – | 13 | 3 |
| az104-storage-network | 12.9 | 6% | DNS, SAS, SMB | – | 5 | 1 |
| az104-storage-redundancy | 12.3 | 4% | GZRS, RPO, SLA | – | 5 | 1 |
| az104-tiers-lifecycle | 10.4 | 0% | GRS, GZRS, LRS, ZRS | F comparison | 8 | 2 |
| az104-udr | 11.8 | 3% | NAT, NVA, VPN | E two examples | 7 | 0 |
| az104-vm-availability | 10.6 | 0% | SLA, ZRS | G traps | 5 | 1 |
| az104-vm-create | 11.9 | 5% | – | – | 12 | 3 |
| az104-vm-disks-encryption | 12.4 | 4% | CMK, NFS, SMB | – | 8 | 2 |
| az104-vmss | 12.7 | 8% | – | G traps | 5 | 1 |
| az104-vnet-peering | 11.9 | 3% | CLI, NVA, VPN | G traps | 8 | 0 |
| az104-vnet-subnets | 11.9 | 7% | CIDR, DNS, NAT, NSG, VPN | – | 6 | 0 |

## Ratings (0–10) and classification

Expert criteria (accuracy, sequence, visuals, exam relevance) show '–' until a lesson is expert-reviewed.

| Lesson | Lang | Prereq | Examples | Depth | Config | Limits | Compare | Troubleshoot | Questions | Docs | Accuracy | Sequence | Visual | Exam | Class |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| az104-alerts | 9 | 6 | 8 | 7 | 8 | 4 | 6 | 6 | 8 | 6 | 7 | 8 | 8 | 9 | IMPROVE |
| az104-app-service-domains | 7 | 8 | 8 | 6 | 8 | 8 | 6 | 8 | 5 | 6 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-app-service-ops | 5 | 8 | 8 | 9 | 8 | 8 | 6 | 8 | 5 | 7 | 7 | 8 | 7 | 9 | IMPROVE |
| az104-app-service-plans | 8 | 8 | 6 | 6 | 10 | 8 | 6 | 8 | 5 | 7 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-arm-bicep | 4 | 8 | 8 | 10 | 10 | 8 | 6 | 8 | 5 | 7 | 5 | 8 | 7 | 9 | IMPROVE |
| az104-azcopy-explorer | 8 | 8 | 8 | 6 | 8 | 6 | 8 | 8 | 5 | 6 | 8 | 8 | 7 | 8 | IMPROVE |
| az104-azure-dns | 6 | 6 | 6 | 8 | 8 | 6 | 6 | 6 | 8 | 7 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-backup-policy-restore | 4 | 6 | 6 | 8 | 8 | 6 | 6 | 6 | 5 | 6 | 7 | 8 | 8 | 9 | IMPROVE |
| az104-backup-reports | 10 | 8 | 6 | 7 | 8 | 4 | 6 | 4 | 5 | 5 | 7 | 8 | 7 | 9 | IMPROVE |
| az104-backup-vaults | 5 | 6 | 6 | 8 | 8 | 6 | 6 | 6 | 5 | 6 | 5 | 8 | 8 | 9 | IMPROVE |
| az104-bastion | 6 | 6 | 6 | 7 | 8 | 6 | 6 | 6 | 5 | 5 | 7 | 8 | 7 | 9 | IMPROVE |
| az104-container-scaling | 9 | 8 | 8 | 7 | 8 | 8 | 6 | 6 | 5 | 6 | 8 | 8 | 7 | 8 | IMPROVE |
| az104-containers-shares | 3 | 8 | 8 | 8 | 10 | 8 | 4 | 8 | 5 | 7 | 6 | 8 | 7 | 8 | IMPROVE |
| az104-containers | 5 | 8 | 8 | 10 | 8 | 8 | 6 | 10 | 5 | 7 | 5 | 8 | 7 | 8 | IMPROVE |
| az104-cost-management | 9 | 10 | 8 | 8 | 10 | 8 | 6 | 8 | 5 | 7 | 7 | 8 | 7 | 8 | IMPROVE |
| az104-data-protection | 9 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 2 | 7 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-entra-licensing-guests | 7 | 8 | 8 | 8 | 8 | 8 | 6 | 8 | 5 | 7 | 8 | 8 | 7 | 8 | IMPROVE |
| az104-entra-users-groups | 4 | 8 | 8 | 9 | 8 | 8 | 6 | 8 | 5 | 7 | 6 | 8 | 7 | 8 | IMPROVE |
| az104-files-identity | 6 | 8 | 8 | 6 | 8 | 8 | 6 | 8 | 5 | 7 | 7 | 8 | 7 | 8 | IMPROVE |
| az104-insights-network-watcher | 7 | 8 | 6 | 7 | 8 | 4 | 6 | 6 | 5 | 7 | 6 | 8 | 7 | 9 | IMPROVE |
| az104-kql | 9 | 6 | 6 | 5 | 8 | 4 | 6 | 6 | 5 | 5 | 8 | 9 | 8 | 8 | IMPROVE |
| az104-load-balancer | 4 | 8 | 8 | 8 | 8 | 8 | 6 | 8 | 5 | 6 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-management-groups | 8 | 10 | 8 | 6 | 10 | 8 | 6 | 8 | 5 | 7 | 9 | 8 | 8 | 9 | IMPROVE |
| az104-monitor-metrics-logs | 6 | 6 | 8 | 5 | 8 | 4 | 6 | 6 | 5 | 6 | 7 | 8 | 7 | 8 | IMPROVE |
| az104-network-troubleshooting | 5 | 8 | 6 | 6 | 8 | 4 | 6 | 6 | 5 | 6 | 5 | 8 | 7 | 9 | IMPROVE |
| az104-nsg-asg | 9 | 10 | 10 | 9 | 10 | 8 | 8 | 10 | 8 | 7 | 8 | 9 | 8 | 9 | IMPROVE |
| az104-object-replication | 5 | 8 | 8 | 6 | 8 | 8 | 8 | 8 | 5 | 5 | 7 | 8 | 8 | 8 | IMPROVE |
| az104-policy-tags | 8 | 10 | 10 | 8 | 10 | 8 | 8 | 10 | 5 | 7 | 8 | 8 | 8 | 9 | IMPROVE |
| az104-public-ip | 8 | 6 | 6 | 7 | 8 | 6 | 6 | 6 | 8 | 5 | 6 | 8 | 7 | 8 | IMPROVE |
| az104-rbac | 6 | 10 | 10 | 8 | 10 | 10 | 8 | 10 | 5 | 7 | 8 | 8 | 8 | 9 | IMPROVE |
| az104-resource-groups-subscriptions | 9 | 10 | 8 | 8 | 10 | 8 | 6 | 10 | 5 | 7 | 8 | 8 | 7 | 8 | IMPROVE |
| az104-resource-locks | 7 | 8 | 8 | 6 | 10 | 8 | 10 | 10 | 5 | 6 | 8 | 8 | 8 | 9 | IMPROVE |
| az104-service-private-endpoints | 5 | 6 | 8 | 7 | 8 | 6 | 6 | 6 | 5 | 6 | 7 | 8 | 7 | 9 | IMPROVE |
| az104-site-recovery | 8 | 6 | 8 | 8 | 8 | 6 | 6 | 6 | 5 | 6 | 6 | 9 | 8 | 9 | IMPROVE |
| az104-sspr | 8 | 8 | 8 | 7 | 8 | 8 | 6 | 8 | 5 | 7 | 7 | 8 | 7 | 8 | IMPROVE |
| az104-storage-accounts | 5 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 5 | 7 | 8 | 8 | 8 | 9 | IMPROVE |
| az104-storage-keys-sas | 5 | 8 | 8 | 8 | 8 | 8 | 6 | 8 | 5 | 7 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-storage-network | 4 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 5 | 5 | 7 | 8 | 8 | 9 | IMPROVE |
| az104-storage-redundancy | 5 | 8 | 10 | 7 | 10 | 8 | 8 | 8 | 5 | 7 | 9 | 8 | 8 | 9 | IMPROVE |
| az104-tiers-lifecycle | 6 | 8 | 8 | 9 | 10 | 8 | 4 | 8 | 5 | 6 | 7 | 8 | 8 | 9 | IMPROVE |
| az104-udr | 6 | 6 | 6 | 7 | 8 | 6 | 6 | 8 | 8 | 5 | 6 | 8 | 7 | 8 | IMPROVE |
| az104-vm-availability | 8 | 8 | 8 | 8 | 10 | 8 | 6 | 6 | 5 | 6 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-vm-create | 9 | 8 | 8 | 7 | 10 | 8 | 6 | 8 | 5 | 7 | 8 | 8 | 7 | 8 | IMPROVE |
| az104-vm-disks-encryption | 5 | 8 | 8 | 10 | 8 | 10 | 6 | 8 | 5 | 7 | 7 | 8 | 7 | 8 | IMPROVE |
| az104-vmss | 7 | 8 | 8 | 8 | 8 | 8 | 6 | 8 | 5 | 7 | 8 | 8 | 7 | 8 | IMPROVE |
| az104-vnet-peering | 6 | 6 | 8 | 6 | 8 | 8 | 6 | 10 | 8 | 5 | 7 | 8 | 7 | 9 | IMPROVE |
| az104-vnet-subnets | 4 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 8 | 7 | 8 | 8 | 7 | 9 | IMPROVE |

## Question bank

- Types: {'single': 109, 'configuration': 30, 'multiple': 8, 'troubleshooting': 78, 'command': 28, 'ordering': 6, 'scenario': 128, 'matching': 1, 'architecture': 6}
- Difficulty (1–3): {1: 43, 2: 311, 3: 40}
- Per domain: {'AZ104-4': 77, 'AZ104-1': 72, 'AZ104-2': 71, 'AZ104-3': 113, 'AZ104-5': 61}
- Objectives with fewer than 6 questions: 67 of 82
- Questions with structural issues: 0
- Near-duplicate stem pairs (similarity > 0.82): 1


Near-duplicates:
- az104-q-x-111 ~ az104-q-x-183
