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
| az104-cost-management | 11.1 | 3% | – | – | 5 | 1 |
| az104-data-protection | 10.0 | 0% | GRS | K mastery questions | 10 | 3 |
| az104-entra-licensing-guests | 13.1 | 6% | – | – | 9 | 2 |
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
| az104-policy-tags | 11.7 | 5% | CLI | – | 12 | 1 |
| az104-public-ip | 11.0 | 0% | NAT, VPN | E two examples, G traps | 6 | 0 |
| az104-rbac | 12.2 | 6% | CLI | – | 12 | 3 |
| az104-resource-groups-subscriptions | 11.7 | 5% | – | – | 10 | 2 |
| az104-resource-locks | 11.0 | 2% | RBAC, VNet, VPN | – | 5 | 1 |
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
| az104-cost-management | 9 | 10 | 8 | 8 | 10 | 8 | 6 | 8 | 5 | 7 | 7 | 8 | 7 | 8 | IMPROVE |
| az104-data-protection | 9 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-entra-licensing-guests | 7 | 8 | 8 | 8 | 8 | 8 | 6 | 8 | 5 | 7 | 8 | 8 | 7 | 8 | IMPROVE |
| az104-entra-users-groups | 4 | 8 | 8 | 9 | 8 | 8 | 6 | 8 | 5 | 7 | 6 | 8 | 7 | 8 | IMPROVE |
| az104-files-identity | 6 | 8 | 8 | 6 | 8 | 8 | 6 | 8 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-insights-network-watcher | 7 | 8 | 6 | 6 | 8 | 4 | 6 | 6 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-kql | 9 | 6 | 6 | 5 | 8 | 4 | 6 | 6 | 2 | 5 | – | – | – | – | IMPROVE (expert review pending) |
| az104-load-balancer | 3 | 8 | 8 | 7 | 8 | 6 | 6 | 8 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-management-groups | 8 | 10 | 8 | 6 | 10 | 8 | 6 | 8 | 5 | 7 | 9 | 8 | 8 | 9 | IMPROVE |
| az104-monitor-metrics-logs | 6 | 6 | 8 | 5 | 8 | 4 | 6 | 6 | 2 | 6 | 7 | 8 | 7 | 8 | IMPROVE |
| az104-network-troubleshooting | 6 | 8 | 6 | 6 | 8 | 4 | 6 | 6 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-nsg-asg | 9 | 10 | 10 | 9 | 10 | 8 | 8 | 10 | 8 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-object-replication | 6 | 8 | 8 | 6 | 8 | 8 | 8 | 8 | 2 | 5 | – | – | – | – | IMPROVE (expert review pending) |
| az104-policy-tags | 8 | 10 | 10 | 8 | 10 | 8 | 8 | 10 | 5 | 7 | 8 | 8 | 8 | 9 | IMPROVE |
| az104-public-ip | 8 | 6 | 6 | 7 | 8 | 6 | 6 | 6 | 5 | 5 | – | – | – | – | IMPROVE (expert review pending) |
| az104-rbac | 6 | 10 | 10 | 8 | 10 | 10 | 8 | 10 | 5 | 7 | 8 | 8 | 8 | 9 | IMPROVE |
| az104-resource-groups-subscriptions | 9 | 10 | 8 | 8 | 10 | 8 | 6 | 10 | 5 | 7 | 8 | 8 | 7 | 8 | IMPROVE |
| az104-resource-locks | 7 | 8 | 8 | 6 | 10 | 8 | 10 | 10 | 5 | 6 | 8 | 8 | 8 | 9 | IMPROVE |
| az104-service-private-endpoints | 5 | 6 | 8 | 7 | 8 | 6 | 6 | 6 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-site-recovery | 9 | 6 | 8 | 7 | 8 | 6 | 6 | 6 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-sspr | 8 | 8 | 8 | 7 | 8 | 8 | 6 | 8 | 5 | 7 | 7 | 8 | 7 | 8 | IMPROVE |
| az104-storage-accounts | 6 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 5 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-storage-keys-sas | 6 | 8 | 8 | 8 | 8 | 8 | 6 | 8 | 5 | 7 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-storage-network | 4 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 5 | 5 | 7 | 8 | 8 | 9 | IMPROVE |
| az104-storage-redundancy | 5 | 8 | 10 | 7 | 10 | 8 | 8 | 8 | 5 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-tiers-lifecycle | 6 | 8 | 8 | 8 | 10 | 8 | 4 | 8 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-udr | 6 | 6 | 6 | 7 | 8 | 6 | 6 | 8 | 5 | 5 | 6 | 8 | 7 | 8 | IMPROVE |
| az104-vm-availability | 8 | 8 | 8 | 8 | 10 | 8 | 6 | 6 | 2 | 6 | – | – | – | – | IMPROVE (expert review pending) |
| az104-vm-create | 9 | 8 | 8 | 7 | 10 | 8 | 6 | 8 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-vm-disks-encryption | 5 | 8 | 8 | 9 | 8 | 10 | 6 | 8 | 2 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-vmss | 7 | 8 | 8 | 8 | 8 | 8 | 6 | 8 | 5 | 7 | – | – | – | – | IMPROVE (expert review pending) |
| az104-vnet-peering | 6 | 6 | 8 | 6 | 8 | 8 | 6 | 10 | 5 | 5 | – | – | – | – | IMPROVE (expert review pending) |
| az104-vnet-subnets | 4 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 8 | 7 | 8 | 8 | 8 | 9 | IMPROVE |

## Question bank

- Types: {'single': 109, 'configuration': 30, 'multiple': 8, 'troubleshooting': 78, 'command': 28, 'ordering': 6, 'scenario': 128, 'matching': 1, 'architecture': 6}
- Difficulty (1–3): {1: 43, 2: 311, 3: 40}
- Per domain: {'AZ104-4': 77, 'AZ104-1': 72, 'AZ104-2': 71, 'AZ104-3': 113, 'AZ104-5': 61}
- Objectives with fewer than 6 questions: 67 of 82
- Questions with structural issues: 270
- Near-duplicate stem pairs (similarity > 0.82): 1

- az104-q-aca-01: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-aca-02: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-aci-01: a wrong answer isn't explained
- az104-q-aci-02: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-afid-01: a wrong answer isn't explained
- az104-q-afid-03: a wrong answer isn't explained
- az104-q-arm-01: overall explanation under 60 characters
- az104-q-arm-04: overall explanation under 60 characters
- az104-q-arm-05: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-arm-06: a wrong answer isn't explained
- az104-q-arm-07: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-arm-08: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-arm-09: a wrong answer isn't explained
- az104-q-arm-10: a wrong answer isn't explained
- az104-q-asd-01: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-asd-02: a wrong answer isn't explained
- az104-q-asd-03: overall explanation under 60 characters
- az104-q-asd-04: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-aso-01: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-aso-02: a wrong answer isn't explained
- az104-q-aso-03: a wrong answer isn't explained
- az104-q-aso-04: a wrong answer isn't explained
- az104-q-aso-06: a wrong answer isn't explained
- az104-q-asp-01: overall explanation under 60 characters
- az104-q-asp-02: overall explanation under 60 characters
- az104-q-asp-03: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-asp-04: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-asp-05: overall explanation under 60 characters
- az104-q-asp-06: a wrong answer isn't explained
- az104-q-azc-01: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-azc-02: a wrong answer isn't explained
- az104-q-cont-01: a wrong answer isn't explained
- az104-q-cont-02: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-cont-acr-01: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-cont-acr-02: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-cont-acr-03: overall explanation under 60 characters
- az104-q-cscale-01: overall explanation under 60 characters
- az104-q-cscale-02: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-cscale-03: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-enc-01: a wrong answer isn't explained
- az104-q-enc-02: overall explanation under 60 characters
- az104-q-lc-01: overall explanation under 60 characters
- az104-q-lc-02: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-1: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-11: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-12: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-13: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-14: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-15: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-16: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-17: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-18: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-19: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-2: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-20: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-21: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-22: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-23: a wrong answer isn't explained
- az104-q-mon-24: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-25: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-26: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-27: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-28: overall explanation under 60 characters
- az104-q-mon-29: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-3: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-30: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-31: overall explanation under 60 characters
- az104-q-mon-32: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-33: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-34: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-35: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-4: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-5: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-6: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-7: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-8: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-mon-9: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-1: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-10: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-11: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-12: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-13: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-14: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-15: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-16: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-17: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-18: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-19: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-2: a wrong answer isn't explained
- az104-q-net-20: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-21: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-22: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-23: overall explanation under 60 characters
- az104-q-net-24: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-25: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-26: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-27: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-28: a wrong answer isn't explained
- az104-q-net-29: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-3: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-30: a wrong answer isn't explained
- az104-q-net-31: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-32: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-4: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-5: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-6: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-7: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-8: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-net-9: a wrong answer isn't explained
- az104-q-or-01: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-or-02: a wrong answer isn't explained
- az104-q-sacc-01: overall explanation under 60 characters
- az104-q-sacc-02: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-sacc-03: overall explanation under 60 characters
- az104-q-sap-02: a wrong answer isn't explained
- az104-q-sas-01: a wrong answer isn't explained
- az104-q-share-02: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-snap-02: a wrong answer isn't explained
- az104-q-st-02: a wrong answer isn't explained
- az104-q-stnet-01: a wrong answer isn't explained
- az104-q-tier-01: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-tier-02: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-ver-02: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-vm-01: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-vm-02: a wrong answer isn't explained
- az104-q-vm-03: a wrong answer isn't explained
- az104-q-vm-04: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-vm-05: overall explanation under 60 characters
- az104-q-vm-06: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-vm-07: overall explanation under 60 characters
- az104-q-vm-08: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-vm-09: a wrong answer isn't explained
- az104-q-vm-11: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-vm-12: overall explanation under 60 characters
- az104-q-vm-13: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-vmss-01: overall explanation under 60 characters
- az104-q-vmss-02: overall explanation under 60 characters
- az104-q-vmss-03: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-vnet-02: overall explanation under 60 characters
- az104-q-x-032: a wrong answer isn't explained
- az104-q-x-033: a wrong answer isn't explained
- az104-q-x-035: a wrong answer isn't explained
- az104-q-x-037: a wrong answer isn't explained
- az104-q-x-038: a wrong answer isn't explained
- az104-q-x-039: a wrong answer isn't explained
- az104-q-x-040: a wrong answer isn't explained
- az104-q-x-041: a wrong answer isn't explained
- az104-q-x-044: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-045: a wrong answer isn't explained
- az104-q-x-046: a wrong answer isn't explained
- az104-q-x-048: a wrong answer isn't explained
- az104-q-x-049: a wrong answer isn't explained
- az104-q-x-050: a wrong answer isn't explained
- az104-q-x-051: a wrong answer isn't explained
- az104-q-x-052: a wrong answer isn't explained
- az104-q-x-053: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-054: overall explanation under 60 characters
- az104-q-x-055: a wrong answer isn't explained
- az104-q-x-057: a wrong answer isn't explained
- az104-q-x-058: a wrong answer isn't explained
- az104-q-x-060: a wrong answer isn't explained
- az104-q-x-061: overall explanation under 60 characters
- az104-q-x-062: a wrong answer isn't explained
- az104-q-x-063: a wrong answer isn't explained
- az104-q-x-064: a wrong answer isn't explained
- az104-q-x-065: a wrong answer isn't explained
- az104-q-x-066: overall explanation under 60 characters
- az104-q-x-067: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-068: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-069: a wrong answer isn't explained
- az104-q-x-070: a wrong answer isn't explained
- az104-q-x-072: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-073: a wrong answer isn't explained
- az104-q-x-074: a wrong answer isn't explained
- az104-q-x-076: a wrong answer isn't explained
- az104-q-x-077: a wrong answer isn't explained
- az104-q-x-079: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-080: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-081: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-082: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-083: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-084: a wrong answer isn't explained
- az104-q-x-087: a wrong answer isn't explained
- az104-q-x-088: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-089: a wrong answer isn't explained
- az104-q-x-090: a wrong answer isn't explained
- az104-q-x-091: a wrong answer isn't explained
- az104-q-x-092: a wrong answer isn't explained
- az104-q-x-093: a wrong answer isn't explained
- az104-q-x-094: a wrong answer isn't explained
- az104-q-x-095: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-096: a wrong answer isn't explained
- az104-q-x-097: a wrong answer isn't explained
- az104-q-x-098: a wrong answer isn't explained
- az104-q-x-099: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-100: overall explanation under 60 characters
- az104-q-x-102: a wrong answer isn't explained
- az104-q-x-103: a wrong answer isn't explained
- az104-q-x-104: a wrong answer isn't explained
- az104-q-x-105: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-106: a wrong answer isn't explained
- az104-q-x-107: a wrong answer isn't explained
- az104-q-x-108: a wrong answer isn't explained
- az104-q-x-109: a wrong answer isn't explained
- az104-q-x-110: a wrong answer isn't explained
- az104-q-x-111: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-112: a wrong answer isn't explained
- az104-q-x-113: a wrong answer isn't explained
- az104-q-x-114: a wrong answer isn't explained
- az104-q-x-115: a wrong answer isn't explained
- az104-q-x-116: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-117: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-118: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-119: a wrong answer isn't explained
- az104-q-x-120: a wrong answer isn't explained
- az104-q-x-121: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-122: a wrong answer isn't explained
- az104-q-x-123: a wrong answer isn't explained
- az104-q-x-124: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-125: a wrong answer isn't explained
- az104-q-x-126: a wrong answer isn't explained
- az104-q-x-127: a wrong answer isn't explained
- az104-q-x-128: a wrong answer isn't explained
- az104-q-x-129: a wrong answer isn't explained
- az104-q-x-130: a wrong answer isn't explained
- az104-q-x-131: a wrong answer isn't explained
- az104-q-x-132: a wrong answer isn't explained
- az104-q-x-133: a wrong answer isn't explained
- az104-q-x-134: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-135: a wrong answer isn't explained
- az104-q-x-136: a wrong answer isn't explained
- az104-q-x-137: a wrong answer isn't explained
- az104-q-x-138: a wrong answer isn't explained
- az104-q-x-139: a wrong answer isn't explained
- az104-q-x-140: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-141: a wrong answer isn't explained
- az104-q-x-142: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-143: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-144: a wrong answer isn't explained
- az104-q-x-145: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-146: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-147: a wrong answer isn't explained
- az104-q-x-148: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-149: a wrong answer isn't explained
- az104-q-x-150: a wrong answer isn't explained
- az104-q-x-151: a wrong answer isn't explained
- az104-q-x-152: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-153: overall explanation under 60 characters
- az104-q-x-154: a wrong answer isn't explained
- az104-q-x-155: a wrong answer isn't explained
- az104-q-x-156: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-157: a wrong answer isn't explained
- az104-q-x-158: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-159: a wrong answer isn't explained
- az104-q-x-160: a wrong answer isn't explained; overall explanation under 60 characters
- az104-q-x-161: a wrong answer isn't explained
- az104-q-x-162: a wrong answer isn't explained
- az104-q-x-167: a wrong answer isn't explained
- az104-q-x-170: a wrong answer isn't explained
- az104-q-x-173: a wrong answer isn't explained
- az104-q-x-174: a wrong answer isn't explained
- az104-q-x-176: a wrong answer isn't explained
- az104-q-x-177: a wrong answer isn't explained
- az104-q-x-178: a wrong answer isn't explained
- az104-q-x-179: a wrong answer isn't explained
- az104-q-x-181: a wrong answer isn't explained
- az104-q-x-182: a wrong answer isn't explained
- az104-q-x-183: a wrong answer isn't explained
- az104-q-x-184: a wrong answer isn't explained
- az104-q-x-185: a wrong answer isn't explained

Near-duplicates:
- az104-q-x-111 ~ az104-q-x-183
