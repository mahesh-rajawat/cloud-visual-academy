# AZ-104 audit: automated measurements (2026-11-30)

Outline: skills measured as of April 17, 2026. 82 objectives, 47 lessons, 394 questions, 10 sandbox labs.

These numbers come from `scripts/audit_az104.py`. They measure structure and language, not technical accuracy.

## Lessons

| Lesson | Avg words/sentence | Long sentences | Unexplained abbreviations | Missing sections | Questions | Objectives <6 Q |
|---|---|---|---|---|---|---|
| az104-alerts | 11.6 | 5% | – | G traps | 6 | 0 |
| az104-app-service-domains | 11.7 | 5% | DNS, TLS | G traps | 8 | 2 |
| az104-app-service-ops | 11.5 | 5% | DNS, NAT, NSG, SAS, TLS, VNet | – | 12 | 3 |
| az104-app-service-plans | 11.2 | 5% | TLS | E two examples, G traps | 12 | 3 |
| az104-arm-bicep | 12.2 | 9% | RBAC, VNet | – | 33 | 1 |
| az104-azcopy-explorer | 11.6 | 5% | SAS | G traps | 4 | 1 |
| az104-azure-dns | 12.0 | 5% | DNS | E two examples, G traps | 6 | 0 |
| az104-backup-policy-restore | 12.0 | 5% | CLI, GRS, RPO | E two examples, G traps | 10 | 2 |
| az104-backup-reports | 10.7 | 2% | – | E two examples, G traps | 4 | 1 |
| az104-backup-vaults | 11.9 | 6% | GRS, LRS, ZRS | E two examples, G traps | 9 | 2 |
| az104-bastion | 11.2 | 4% | NSG, TLS, VNet | C concept, E two examples, G traps | 5 | 1 |
| az104-container-scaling | 9.8 | 5% | – | G traps | 5 | 1 |
| az104-containers-shares | 11.5 | 3% | SAS, SMB, VPN | F comparison, G traps | 8 | 2 |
| az104-containers | 11.5 | 7% | DNS, RBAC, VNet | – | 13 | 3 |
| az104-cost-management | 10.7 | 2% | – | – | 5 | 1 |
| az104-data-protection | 10.0 | 0% | GRS | K mastery questions | 10 | 3 |
| az104-entra-licensing-guests | 12.9 | 6% | – | – | 9 | 2 |
| az104-entra-users-groups | 13.1 | 10% | CLI, RBAC | – | 9 | 2 |
| az104-files-identity | 11.7 | 3% | RBAC, SMB, VPN | – | 5 | 1 |
| az104-insights-network-watcher | 11.9 | 2% | NSG, VNet, VPN | E two examples, G traps | 8 | 2 |
| az104-kql | 11.9 | 4% | – | E two examples, G traps | 5 | 1 |
| az104-load-balancer | 12.3 | 6% | DNS, NAT, NSG, TLS, VNet | G traps | 11 | 1 |
| az104-management-groups | 10.9 | 3% | RBAC | – | 5 | 1 |
| az104-monitor-metrics-logs | 11.6 | 8% | KQL, NSG | G traps | 10 | 2 |
| az104-network-troubleshooting | 9.6 | 0% | DNS, NIC, NSG, VNet | E two examples, G traps | 5 | 1 |
| az104-nsg-asg | 11.0 | 3% | – | – | 13 | 0 |
| az104-object-replication | 12.0 | 3% | CLI, GZRS, SLA | G traps | 4 | 1 |
| az104-policy-tags | 11.3 | 3% | – | – | 12 | 1 |
| az104-public-ip | 11.0 | 0% | NAT, VPN | E two examples, G traps | 6 | 0 |
| az104-rbac | 11.8 | 5% | CLI | – | 12 | 3 |
| az104-resource-groups-subscriptions | 11.6 | 4% | – | – | 10 | 2 |
| az104-resource-locks | 10.9 | 2% | RBAC, VNet, VPN | – | 5 | 1 |
| az104-service-private-endpoints | 11.3 | 3% | DNS, NAT, NSG, VPN | G traps | 10 | 1 |
| az104-site-recovery | 10.5 | 2% | VNet | G traps | 9 | 2 |
| az104-sspr | 11.7 | 4% | MFA | – | 5 | 1 |
| az104-storage-accounts | 11.3 | 2% | HSM, LRS, NFS, SMB, SSE, TLS, ZRS | – | 9 | 2 |
| az104-storage-keys-sas | 13.4 | 8% | RBAC | – | 13 | 3 |
| az104-storage-network | 12.9 | 6% | DNS, SAS, SMB | – | 5 | 1 |
| az104-storage-redundancy | 12.3 | 4% | GZRS, RPO, SLA | – | 5 | 1 |
| az104-tiers-lifecycle | 10.1 | 0% | GRS, GZRS, LRS, ZRS | F comparison | 8 | 2 |
| az104-udr | 11.8 | 3% | NAT, NVA, VPN | E two examples | 7 | 0 |
| az104-vm-availability | 10.5 | 0% | SLA, ZRS | G traps | 5 | 1 |
| az104-vm-create | 11.9 | 5% | – | – | 12 | 3 |
| az104-vm-disks-encryption | 12.3 | 4% | CMK, NFS, SMB | – | 8 | 2 |
| az104-vmss | 12.7 | 8% | – | G traps | 5 | 1 |
| az104-vnet-peering | 11.8 | 3% | CLI, NVA, VPN | G traps | 8 | 0 |
| az104-vnet-subnets | 11.9 | 8% | CIDR, DNS, NAT, NSG, VPN | – | 6 | 0 |

## Ratings (0–10) and classification

Expert criteria (accuracy, sequence, visuals, exam relevance) show '–' until a lesson is expert-reviewed.

| Lesson | Lang | Prereq | Examples | Depth | Config | Limits | Compare | Troubleshoot | Questions | Docs | Accuracy | Sequence | Visual | Exam | Class |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| az104-alerts | 9 | 6 | 8 | 6 | 8 | 4 | 6 | 6 | 5 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-app-service-domains | 7 | 8 | 8 | 6 | 8 | 8 | 6 | 8 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-app-service-ops | 5 | 8 | 8 | 9 | 8 | 8 | 6 | 8 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-app-service-plans | 8 | 8 | 6 | 6 | 10 | 8 | 6 | 8 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-arm-bicep | 4 | 8 | 8 | 10 | 10 | 8 | 6 | 8 | 2 | 7 | 5 | 8 | 7 | 9 | IMPROVE |
| az104-azcopy-explorer | 8 | 8 | 8 | 6 | 8 | 6 | 8 | 8 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-azure-dns | 8 | 6 | 6 | 8 | 8 | 6 | 6 | 6 | 5 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-backup-policy-restore | 6 | 6 | 6 | 7 | 8 | 6 | 6 | 6 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-backup-reports | 10 | 8 | 6 | 6 | 8 | 4 | 6 | 4 | 2 | 5 | – | – | – | – | IMPROVE (expert review pending) |
| az104-backup-vaults | 5 | 6 | 6 | 7 | 8 | 6 | 6 | 6 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-bastion | 6 | 6 | 6 | 6 | 8 | 6 | 6 | 6 | 2 | 5 | – | – | – | – | IMPROVE (expert review pending) |
| az104-container-scaling | 9 | 8 | 8 | 7 | 8 | 8 | 6 | 6 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-containers-shares | 6 | 8 | 8 | 8 | 10 | 8 | 4 | 8 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-containers | 5 | 8 | 8 | 10 | 8 | 8 | 6 | 10 | 2 | 7 | 5 | 8 | 7 | 8 | IMPROVE |
| az104-cost-management | 10 | 10 | 8 | 8 | 10 | 8 | 6 | 8 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-data-protection | 9 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 0 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-entra-licensing-guests | 7 | 8 | 8 | 8 | 8 | 8 | 6 | 8 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-entra-users-groups | 4 | 8 | 8 | 9 | 8 | 8 | 6 | 8 | 5 | 7 | 6 | 8 | 7 | 8 | IMPROVE |
| az104-files-identity | 6 | 8 | 8 | 6 | 8 | 8 | 6 | 8 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-insights-network-watcher | 7 | 8 | 6 | 6 | 8 | 4 | 6 | 6 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-kql | 9 | 6 | 6 | 5 | 8 | 4 | 6 | 6 | 2 | 5 | – | – | – | – | IMPROVE (expert review pending) |
| az104-load-balancer | 3 | 8 | 8 | 7 | 8 | 6 | 6 | 8 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-management-groups | 8 | 10 | 8 | 6 | 10 | 8 | 6 | 8 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-monitor-metrics-logs | 6 | 6 | 8 | 5 | 8 | 4 | 6 | 6 | 2 | 6 | 7 | 8 | 7 | 8 | IMPROVE |
| az104-network-troubleshooting | 6 | 8 | 6 | 6 | 8 | 4 | 6 | 6 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-nsg-asg | 9 | 10 | 10 | 9 | 10 | 8 | 8 | 10 | 5 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-object-replication | 6 | 8 | 8 | 6 | 8 | 8 | 8 | 8 | 2 | 5 | – | – | – | – | IMPROVE (expert review pending) |
| az104-policy-tags | 9 | 10 | 10 | 8 | 10 | 8 | 8 | 10 | 5 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-public-ip | 8 | 6 | 6 | 7 | 8 | 6 | 6 | 6 | 5 | 5 | – | – | – | – | IMPROVE (expert review pending) |
| az104-rbac | 8 | 10 | 10 | 8 | 10 | 10 | 8 | 10 | 5 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-resource-groups-subscriptions | 9 | 10 | 8 | 8 | 10 | 8 | 6 | 10 | 5 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-resource-locks | 7 | 8 | 8 | 6 | 10 | 8 | 10 | 10 | 5 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-service-private-endpoints | 5 | 6 | 8 | 7 | 8 | 6 | 6 | 6 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-site-recovery | 9 | 6 | 8 | 7 | 8 | 6 | 6 | 6 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-sspr | 8 | 8 | 8 | 7 | 8 | 8 | 6 | 8 | 2 | 7 | 7 | 8 | 7 | 8 | IMPROVE |
| az104-storage-accounts | 6 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-storage-keys-sas | 6 | 8 | 8 | 8 | 8 | 8 | 6 | 8 | 2 | 7 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-storage-network | 4 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 2 | 5 | 7 | 8 | 8 | 9 | IMPROVE |
| az104-storage-redundancy | 5 | 8 | 10 | 7 | 10 | 8 | 8 | 8 | 5 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-tiers-lifecycle | 6 | 8 | 8 | 8 | 10 | 8 | 4 | 8 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-udr | 6 | 6 | 6 | 7 | 8 | 6 | 6 | 8 | 5 | 5 | 6 | 8 | 7 | 8 | IMPROVE |
| az104-vm-availability | 8 | 8 | 8 | 8 | 10 | 8 | 6 | 6 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-vm-create | 9 | 8 | 8 | 7 | 10 | 8 | 6 | 8 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-vm-disks-encryption | 5 | 8 | 8 | 9 | 8 | 10 | 6 | 8 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-vmss | 7 | 8 | 8 | 8 | 8 | 8 | 6 | 8 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-vnet-peering | 6 | 6 | 8 | 6 | 8 | 8 | 6 | 10 | 5 | 5 | – | – | – | – | IMPROVE (expert review pending) |
| az104-vnet-subnets | 4 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 8 | 7 | 8 | 8 | 8 | 9 | IMPROVE |

## Question bank

- Types: {'single': 109, 'configuration': 30, 'multiple': 8, 'troubleshooting': 78, 'command': 28, 'ordering': 6, 'scenario': 128, 'matching': 1, 'architecture': 6}
- Difficulty (1–3): {1: 43, 2: 311, 3: 40}
- Per domain: {'AZ104-4': 77, 'AZ104-1': 72, 'AZ104-2': 71, 'AZ104-3': 113, 'AZ104-5': 61}
- Objectives with fewer than 6 questions: 67 of 82
- Questions with structural issues: 338
- Near-duplicate stem pairs (similarity > 0.82): 29

- az104-q-aca-01: an option has no useful explanation; overall explanation under 60 characters
- az104-q-aca-02: an option has no useful explanation; overall explanation under 60 characters
- az104-q-aci-02: an option has no useful explanation; overall explanation under 60 characters
- az104-q-afid-01: an option has no useful explanation
- az104-q-afid-02: an option has no useful explanation
- az104-q-afid-03: an option has no useful explanation
- az104-q-arm-01: an option has no useful explanation; overall explanation under 60 characters
- az104-q-arm-02: an option has no useful explanation
- az104-q-arm-04: overall explanation under 60 characters
- az104-q-arm-05: an option has no useful explanation; overall explanation under 60 characters
- az104-q-arm-06: an option has no useful explanation
- az104-q-arm-07: an option has no useful explanation; overall explanation under 60 characters
- az104-q-arm-08: an option has no useful explanation; overall explanation under 60 characters
- az104-q-arm-09: an option has no useful explanation
- az104-q-arm-10: an option has no useful explanation
- az104-q-asd-01: an option has no useful explanation; overall explanation under 60 characters
- az104-q-asd-02: an option has no useful explanation
- az104-q-asd-03: an option has no useful explanation; overall explanation under 60 characters
- az104-q-asd-04: an option has no useful explanation; overall explanation under 60 characters
- az104-q-aso-01: an option has no useful explanation; overall explanation under 60 characters
- az104-q-aso-02: an option has no useful explanation
- az104-q-aso-03: an option has no useful explanation
- az104-q-aso-04: an option has no useful explanation
- az104-q-aso-05: an option has no useful explanation
- az104-q-aso-06: an option has no useful explanation
- az104-q-asp-01: an option has no useful explanation; overall explanation under 60 characters
- az104-q-asp-02: overall explanation under 60 characters
- az104-q-asp-03: an option has no useful explanation; overall explanation under 60 characters
- az104-q-asp-04: an option has no useful explanation; overall explanation under 60 characters
- az104-q-asp-05: an option has no useful explanation; overall explanation under 60 characters
- az104-q-asp-06: an option has no useful explanation
- az104-q-azc-01: an option has no useful explanation; overall explanation under 60 characters
- az104-q-azc-02: an option has no useful explanation
- az104-q-cont-01: an option has no useful explanation
- az104-q-cont-02: an option has no useful explanation; overall explanation under 60 characters
- az104-q-cont-acr-01: overall explanation under 60 characters
- az104-q-cont-acr-02: an option has no useful explanation; overall explanation under 60 characters
- az104-q-cont-acr-03: an option has no useful explanation; overall explanation under 60 characters
- az104-q-cost-01: an option has no useful explanation
- az104-q-cost-02: an option has no useful explanation
- az104-q-cscale-01: an option has no useful explanation; overall explanation under 60 characters
- az104-q-cscale-02: an option has no useful explanation; overall explanation under 60 characters
- az104-q-cscale-03: an option has no useful explanation; overall explanation under 60 characters
- az104-q-enc-01: an option has no useful explanation
- az104-q-enc-02: overall explanation under 60 characters
- az104-q-ent-02: an option has no useful explanation
- az104-q-ent-04: overall explanation under 60 characters
- az104-q-ent-06: an option has no useful explanation
- az104-q-ent-07: an option has no useful explanation
- az104-q-ent-09: an option has no useful explanation
- az104-q-ent-11: an option has no useful explanation
- az104-q-ent-12: an option has no useful explanation
- az104-q-ent-13: an option has no useful explanation
- az104-q-key-01: an option has no useful explanation
- az104-q-lc-01: an option has no useful explanation; overall explanation under 60 characters
- az104-q-lc-02: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mg-01: an option has no useful explanation
- az104-q-mg-02: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mg-03: an option has no useful explanation
- az104-q-mon-1: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-10: an option has no useful explanation
- az104-q-mon-11: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-12: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-13: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-14: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-15: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-16: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-17: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-18: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-19: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-2: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-20: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-21: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-22: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-23: an option has no useful explanation
- az104-q-mon-24: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-25: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-26: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-27: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-28: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-29: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-3: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-30: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-31: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-32: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-33: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-34: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-35: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-4: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-5: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-6: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-7: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-8: an option has no useful explanation; overall explanation under 60 characters
- az104-q-mon-9: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-1: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-10: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-11: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-12: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-13: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-14: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-15: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-16: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-17: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-18: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-19: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-2: an option has no useful explanation
- az104-q-net-20: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-21: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-22: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-23: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-24: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-25: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-26: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-27: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-28: an option has no useful explanation
- az104-q-net-29: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-3: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-30: an option has no useful explanation
- az104-q-net-31: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-32: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-4: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-5: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-6: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-7: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-8: an option has no useful explanation; overall explanation under 60 characters
- az104-q-net-9: an option has no useful explanation
- az104-q-nsg-06: an option has no useful explanation
- az104-q-or-01: an option has no useful explanation; overall explanation under 60 characters
- az104-q-or-02: an option has no useful explanation
- az104-q-pol-04: an option has no useful explanation
- az104-q-rbac-01: an option has no useful explanation
- az104-q-rbac-04: overall explanation under 60 characters
- az104-q-rbac-06: an option has no useful explanation
- az104-q-sacc-01: an option has no useful explanation; overall explanation under 60 characters
- az104-q-sacc-02: an option has no useful explanation; overall explanation under 60 characters
- az104-q-sacc-03: an option has no useful explanation; overall explanation under 60 characters
- az104-q-sap-01: an option has no useful explanation
- az104-q-sap-02: an option has no useful explanation
- az104-q-sas-01: an option has no useful explanation
- az104-q-sas-03: an option has no useful explanation
- az104-q-share-02: an option has no useful explanation; overall explanation under 60 characters
- az104-q-snap-01: an option has no useful explanation
- az104-q-snap-02: an option has no useful explanation
- az104-q-stnet-02: an option has no useful explanation
- az104-q-stnet-03: an option has no useful explanation
- az104-q-tag-01: an option has no useful explanation
- az104-q-tier-01: an option has no useful explanation; overall explanation under 60 characters
- az104-q-tier-02: an option has no useful explanation; overall explanation under 60 characters
- az104-q-ver-01: an option has no useful explanation
- az104-q-ver-02: an option has no useful explanation; overall explanation under 60 characters
- az104-q-vm-01: an option has no useful explanation; overall explanation under 60 characters
- az104-q-vm-02: an option has no useful explanation
- az104-q-vm-03: an option has no useful explanation
- az104-q-vm-04: an option has no useful explanation; overall explanation under 60 characters
- az104-q-vm-05: an option has no useful explanation; overall explanation under 60 characters
- az104-q-vm-06: an option has no useful explanation; overall explanation under 60 characters
- az104-q-vm-07: overall explanation under 60 characters
- az104-q-vm-08: an option has no useful explanation; overall explanation under 60 characters
- az104-q-vm-09: an option has no useful explanation
- az104-q-vm-10: an option has no useful explanation
- az104-q-vm-11: an option has no useful explanation; overall explanation under 60 characters
- az104-q-vm-12: an option has no useful explanation; overall explanation under 60 characters
- az104-q-vm-13: an option has no useful explanation; overall explanation under 60 characters
- az104-q-vmss-01: an option has no useful explanation; overall explanation under 60 characters
- az104-q-vmss-02: an option has no useful explanation; overall explanation under 60 characters
- az104-q-vmss-03: an option has no useful explanation; overall explanation under 60 characters
- az104-q-vnet-02: overall explanation under 60 characters
- az104-q-x-002: an option has no useful explanation
- az104-q-x-004: an option has no useful explanation
- az104-q-x-005: an option has no useful explanation
- az104-q-x-007: an option has no useful explanation
- az104-q-x-008: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-009: an option has no useful explanation
- az104-q-x-010: an option has no useful explanation
- az104-q-x-011: an option has no useful explanation
- az104-q-x-012: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-013: an option has no useful explanation
- az104-q-x-016: an option has no useful explanation
- az104-q-x-017: an option has no useful explanation
- az104-q-x-018: an option has no useful explanation
- az104-q-x-019: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-020: an option has no useful explanation
- az104-q-x-021: an option has no useful explanation
- az104-q-x-022: an option has no useful explanation
- az104-q-x-023: an option has no useful explanation
- az104-q-x-024: an option has no useful explanation
- az104-q-x-026: an option has no useful explanation
- az104-q-x-027: an option has no useful explanation
- az104-q-x-028: an option has no useful explanation
- az104-q-x-029: an option has no useful explanation
- az104-q-x-030: an option has no useful explanation
- az104-q-x-031: an option has no useful explanation
- az104-q-x-032: an option has no useful explanation
- az104-q-x-033: an option has no useful explanation
- az104-q-x-034: an option has no useful explanation
- az104-q-x-035: an option has no useful explanation
- az104-q-x-036: an option has no useful explanation
- az104-q-x-037: an option has no useful explanation
- az104-q-x-038: an option has no useful explanation
- az104-q-x-039: an option has no useful explanation
- az104-q-x-040: an option has no useful explanation
- az104-q-x-041: an option has no useful explanation
- az104-q-x-042: an option has no useful explanation
- az104-q-x-043: an option has no useful explanation
- az104-q-x-044: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-045: an option has no useful explanation
- az104-q-x-046: an option has no useful explanation
- az104-q-x-047: an option has no useful explanation
- az104-q-x-048: an option has no useful explanation
- az104-q-x-049: an option has no useful explanation
- az104-q-x-050: an option has no useful explanation
- az104-q-x-051: an option has no useful explanation
- az104-q-x-052: an option has no useful explanation
- az104-q-x-053: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-054: overall explanation under 60 characters
- az104-q-x-055: an option has no useful explanation
- az104-q-x-057: an option has no useful explanation
- az104-q-x-058: an option has no useful explanation
- az104-q-x-059: an option has no useful explanation
- az104-q-x-060: an option has no useful explanation
- az104-q-x-061: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-062: an option has no useful explanation
- az104-q-x-064: an option has no useful explanation
- az104-q-x-065: an option has no useful explanation
- az104-q-x-066: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-067: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-068: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-069: an option has no useful explanation
- az104-q-x-070: an option has no useful explanation
- az104-q-x-071: an option has no useful explanation
- az104-q-x-072: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-073: an option has no useful explanation
- az104-q-x-074: an option has no useful explanation
- az104-q-x-075: an option has no useful explanation
- az104-q-x-076: an option has no useful explanation
- az104-q-x-077: an option has no useful explanation
- az104-q-x-078: an option has no useful explanation
- az104-q-x-079: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-080: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-081: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-082: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-083: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-084: an option has no useful explanation
- az104-q-x-085: an option has no useful explanation
- az104-q-x-086: an option has no useful explanation
- az104-q-x-087: an option has no useful explanation
- az104-q-x-088: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-089: an option has no useful explanation
- az104-q-x-090: an option has no useful explanation
- az104-q-x-091: an option has no useful explanation
- az104-q-x-092: an option has no useful explanation
- az104-q-x-093: an option has no useful explanation
- az104-q-x-094: an option has no useful explanation
- az104-q-x-095: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-096: an option has no useful explanation
- az104-q-x-097: an option has no useful explanation
- az104-q-x-098: an option has no useful explanation
- az104-q-x-099: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-100: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-101: an option has no useful explanation
- az104-q-x-102: an option has no useful explanation
- az104-q-x-103: an option has no useful explanation
- az104-q-x-104: an option has no useful explanation
- az104-q-x-105: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-106: an option has no useful explanation
- az104-q-x-107: an option has no useful explanation
- az104-q-x-108: an option has no useful explanation
- az104-q-x-109: an option has no useful explanation
- az104-q-x-110: an option has no useful explanation
- az104-q-x-111: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-112: an option has no useful explanation
- az104-q-x-113: an option has no useful explanation
- az104-q-x-114: an option has no useful explanation
- az104-q-x-115: an option has no useful explanation
- az104-q-x-116: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-117: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-118: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-119: an option has no useful explanation
- az104-q-x-120: an option has no useful explanation
- az104-q-x-121: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-122: an option has no useful explanation
- az104-q-x-123: an option has no useful explanation
- az104-q-x-124: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-125: an option has no useful explanation
- az104-q-x-126: an option has no useful explanation
- az104-q-x-127: an option has no useful explanation
- az104-q-x-128: an option has no useful explanation
- az104-q-x-129: an option has no useful explanation
- az104-q-x-130: an option has no useful explanation
- az104-q-x-131: an option has no useful explanation
- az104-q-x-132: an option has no useful explanation
- az104-q-x-133: an option has no useful explanation
- az104-q-x-134: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-135: an option has no useful explanation
- az104-q-x-136: an option has no useful explanation
- az104-q-x-137: an option has no useful explanation
- az104-q-x-138: an option has no useful explanation
- az104-q-x-139: an option has no useful explanation
- az104-q-x-140: overall explanation under 60 characters
- az104-q-x-141: an option has no useful explanation
- az104-q-x-142: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-143: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-144: an option has no useful explanation
- az104-q-x-145: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-146: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-147: an option has no useful explanation
- az104-q-x-148: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-149: an option has no useful explanation
- az104-q-x-150: an option has no useful explanation
- az104-q-x-151: an option has no useful explanation
- az104-q-x-152: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-153: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-154: an option has no useful explanation
- az104-q-x-155: an option has no useful explanation
- az104-q-x-156: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-157: an option has no useful explanation
- az104-q-x-158: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-159: an option has no useful explanation
- az104-q-x-160: an option has no useful explanation; overall explanation under 60 characters
- az104-q-x-161: an option has no useful explanation
- az104-q-x-162: an option has no useful explanation
- az104-q-x-163: an option has no useful explanation
- az104-q-x-167: an option has no useful explanation
- az104-q-x-169: an option has no useful explanation
- az104-q-x-170: an option has no useful explanation
- az104-q-x-172: an option has no useful explanation
- az104-q-x-174: an option has no useful explanation
- az104-q-x-175: an option has no useful explanation
- az104-q-x-176: an option has no useful explanation
- az104-q-x-177: an option has no useful explanation
- az104-q-x-178: an option has no useful explanation
- az104-q-x-179: an option has no useful explanation
- az104-q-x-181: an option has no useful explanation
- az104-q-x-182: an option has no useful explanation
- az104-q-x-184: an option has no useful explanation
- az104-q-x-185: an option has no useful explanation
- az104-q-x-186: an option has no useful explanation
- az104-q-x-187: an option has no useful explanation

Near-duplicates:
- az104-q-pol-05 ~ az104-q-rg-03
- az104-q-pol-05 ~ az104-q-azc-02
- az104-q-pol-05 ~ az104-q-arm-08
- az104-q-pol-05 ~ az104-q-cont-acr-03
- az104-q-pol-05 ~ az104-q-asp-05
- az104-q-pol-05 ~ az104-q-x-175
- az104-q-pol-05 ~ az104-q-x-176
- az104-q-rg-03 ~ az104-q-azc-02
- az104-q-rg-03 ~ az104-q-arm-08
- az104-q-rg-03 ~ az104-q-cont-acr-03
- az104-q-rg-03 ~ az104-q-asp-05
- az104-q-rg-03 ~ az104-q-x-175
- az104-q-rg-03 ~ az104-q-x-176
- az104-q-azc-02 ~ az104-q-arm-08
- az104-q-azc-02 ~ az104-q-cont-acr-03
- az104-q-azc-02 ~ az104-q-asp-05
- az104-q-azc-02 ~ az104-q-x-175
- az104-q-azc-02 ~ az104-q-x-176
- az104-q-arm-08 ~ az104-q-cont-acr-03
- az104-q-arm-08 ~ az104-q-asp-05
- az104-q-arm-08 ~ az104-q-x-175
- az104-q-arm-08 ~ az104-q-x-176
- az104-q-cont-acr-03 ~ az104-q-asp-05
- az104-q-cont-acr-03 ~ az104-q-x-175
- az104-q-cont-acr-03 ~ az104-q-x-176
- az104-q-asp-05 ~ az104-q-x-175
- az104-q-asp-05 ~ az104-q-x-176
- az104-q-x-111 ~ az104-q-x-183
- az104-q-x-175 ~ az104-q-x-176
