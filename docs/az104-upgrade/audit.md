# AZ-104 audit: automated measurements (2026-12-01)

Outline: skills measured as of April 17, 2026. 82 objectives, 47 lessons, 787 questions, 10 sandbox labs.

These numbers come from `scripts/audit_az104.py`. They measure structure and language, not technical accuracy.

## Lessons

| Lesson | Avg words/sentence | Long sentences | Unexplained abbreviations | Missing sections | Questions | Objectives <6 Q |
|---|---|---|---|---|---|---|
| az104-alerts | 11.3 | 4% | – | – | 10 | 0 |
| az104-app-service-domains | 11.5 | 6% | – | – | 16 | 0 |
| az104-app-service-ops | 11.9 | 6% | – | – | 24 | 0 |
| az104-app-service-plans | 10.9 | 4% | – | – | 24 | 0 |
| az104-arm-bicep | 12.3 | 9% | – | – | 46 | 0 |
| az104-azcopy-explorer | 10.8 | 4% | – | – | 9 | 0 |
| az104-azure-dns | 11.6 | 5% | – | – | 14 | 0 |
| az104-backup-policy-restore | 12.9 | 5% | – | – | 19 | 0 |
| az104-backup-reports | 10.1 | 1% | – | – | 9 | 0 |
| az104-backup-vaults | 11.1 | 5% | AKS | – | 18 | 0 |
| az104-bastion | 10.9 | 4% | – | – | 12 | 0 |
| az104-container-scaling | 9.4 | 4% | – | – | 8 | 0 |
| az104-containers-shares | 13.3 | 5% | – | – | 17 | 0 |
| az104-containers | 12.1 | 7% | – | – | 26 | 0 |
| az104-cost-management | 11.0 | 3% | – | – | 10 | 0 |
| az104-data-protection | 10.2 | 0% | – | – | 23 | 0 |
| az104-entra-licensing-guests | 13.1 | 6% | – | – | 19 | 0 |
| az104-entra-users-groups | 13.1 | 10% | – | – | 19 | 0 |
| az104-files-identity | 12.4 | 6% | – | – | 9 | 0 |
| az104-insights-network-watcher | 11.5 | 4% | – | – | 22 | 0 |
| az104-kql | 12.2 | 5% | – | – | 10 | 0 |
| az104-load-balancer | 12.1 | 5% | – | – | 22 | 0 |
| az104-management-groups | 11.2 | 4% | – | – | 9 | 0 |
| az104-monitor-metrics-logs | 11.0 | 6% | – | – | 20 | 0 |
| az104-network-troubleshooting | 9.7 | 2% | – | – | 11 | 0 |
| az104-nsg-asg | 10.9 | 3% | – | – | 23 | 0 |
| az104-object-replication | 11.8 | 5% | – | – | 8 | 0 |
| az104-policy-tags | 11.7 | 5% | – | – | 23 | 0 |
| az104-public-ip | 10.6 | 0% | – | – | 12 | 0 |
| az104-rbac | 12.2 | 6% | – | – | 33 | 0 |
| az104-resource-groups-subscriptions | 11.7 | 5% | AKS | – | 18 | 0 |
| az104-resource-locks | 11.1 | 2% | – | – | 10 | 0 |
| az104-service-private-endpoints | 11.2 | 3% | – | – | 22 | 0 |
| az104-site-recovery | 10.2 | 5% | – | – | 21 | 0 |
| az104-sspr | 11.7 | 4% | – | – | 10 | 0 |
| az104-storage-accounts | 12.0 | 3% | – | – | 18 | 0 |
| az104-storage-keys-sas | 13.7 | 9% | – | – | 26 | 0 |
| az104-storage-network | 13.0 | 6% | – | – | 9 | 0 |
| az104-storage-redundancy | 12.6 | 6% | – | – | 10 | 0 |
| az104-tiers-lifecycle | 10.7 | 0% | – | – | 18 | 0 |
| az104-udr | 12.0 | 3% | – | – | 12 | 0 |
| az104-vm-availability | 10.3 | 0% | – | – | 9 | 0 |
| az104-vm-create | 11.9 | 5% | PaaS | – | 27 | 0 |
| az104-vm-disks-encryption | 12.5 | 4% | – | – | 19 | 0 |
| az104-vmss | 12.0 | 6% | – | – | 9 | 0 |
| az104-vnet-peering | 11.4 | 3% | – | – | 13 | 0 |
| az104-vnet-subnets | 12.0 | 8% | AKS, PaaS | – | 11 | 0 |

## Ratings (0–10) and classification

Expert criteria (accuracy, sequence, visuals, exam relevance) show '–' until a lesson is expert-reviewed.

| Lesson | Lang | Prereq | Examples | Depth | Config | Limits | Compare | Troubleshoot | Questions | Docs | Accuracy | Sequence | Visual | Exam | Class |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| az104-alerts | 9 | 6 | 8 | 7 | 8 | 4 | 6 | 6 | 8 | 6 | 7 | 8 | 8 | 9 | IMPROVE |
| az104-app-service-domains | 8 | 8 | 8 | 6 | 8 | 8 | 6 | 8 | 8 | 6 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-app-service-ops | 8 | 8 | 8 | 9 | 8 | 8 | 6 | 8 | 8 | 7 | 7 | 8 | 7 | 9 | IMPROVE |
| az104-app-service-plans | 9 | 8 | 8 | 6 | 10 | 8 | 6 | 8 | 8 | 7 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-arm-bicep | 6 | 8 | 8 | 10 | 10 | 8 | 6 | 8 | 8 | 7 | 5 | 8 | 7 | 9 | IMPROVE |
| az104-azcopy-explorer | 9 | 8 | 8 | 6 | 8 | 6 | 8 | 8 | 8 | 6 | 8 | 8 | 7 | 8 | IMPROVE |
| az104-azure-dns | 9 | 6 | 8 | 8 | 8 | 6 | 6 | 6 | 8 | 7 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-backup-policy-restore | 8 | 6 | 8 | 8 | 8 | 6 | 6 | 6 | 8 | 6 | 7 | 8 | 8 | 9 | IMPROVE |
| az104-backup-reports | 10 | 8 | 8 | 7 | 8 | 4 | 6 | 4 | 8 | 5 | 7 | 8 | 7 | 9 | IMPROVE |
| az104-backup-vaults | 8 | 6 | 8 | 8 | 8 | 6 | 6 | 6 | 8 | 6 | 5 | 8 | 8 | 9 | IMPROVE |
| az104-bastion | 9 | 6 | 8 | 7 | 8 | 6 | 6 | 6 | 8 | 5 | 7 | 8 | 7 | 9 | IMPROVE |
| az104-container-scaling | 9 | 8 | 8 | 7 | 8 | 8 | 6 | 6 | 8 | 6 | 8 | 8 | 7 | 8 | IMPROVE |
| az104-containers-shares | 8 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 8 | 7 | 6 | 8 | 7 | 8 | IMPROVE |
| az104-containers | 7 | 8 | 8 | 10 | 8 | 8 | 6 | 10 | 8 | 7 | 5 | 8 | 7 | 8 | IMPROVE |
| az104-cost-management | 9 | 10 | 8 | 8 | 10 | 8 | 6 | 8 | 8 | 7 | 7 | 8 | 7 | 8 | IMPROVE |
| az104-data-protection | 10 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 8 | 7 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-entra-licensing-guests | 7 | 8 | 8 | 8 | 8 | 8 | 6 | 8 | 8 | 7 | 8 | 8 | 7 | 8 | IMPROVE |
| az104-entra-users-groups | 6 | 8 | 8 | 9 | 8 | 8 | 6 | 8 | 8 | 7 | 6 | 8 | 7 | 8 | IMPROVE |
| az104-files-identity | 7 | 8 | 8 | 6 | 8 | 8 | 6 | 8 | 8 | 7 | 7 | 8 | 7 | 8 | IMPROVE |
| az104-insights-network-watcher | 9 | 8 | 8 | 7 | 8 | 4 | 6 | 6 | 8 | 7 | 6 | 8 | 7 | 9 | IMPROVE |
| az104-kql | 8 | 6 | 8 | 5 | 8 | 4 | 6 | 6 | 8 | 5 | 8 | 9 | 8 | 8 | IMPROVE |
| az104-load-balancer | 8 | 8 | 8 | 8 | 8 | 8 | 6 | 8 | 8 | 6 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-management-groups | 9 | 10 | 8 | 6 | 10 | 8 | 6 | 8 | 8 | 7 | 9 | 8 | 8 | 9 | IMPROVE |
| az104-monitor-metrics-logs | 8 | 6 | 8 | 5 | 8 | 4 | 6 | 6 | 8 | 6 | 7 | 8 | 7 | 8 | IMPROVE |
| az104-network-troubleshooting | 10 | 8 | 8 | 6 | 8 | 4 | 6 | 6 | 8 | 6 | 5 | 8 | 7 | 9 | IMPROVE |
| az104-nsg-asg | 9 | 10 | 10 | 9 | 10 | 8 | 8 | 10 | 8 | 7 | 8 | 9 | 8 | 9 | IMPROVE |
| az104-object-replication | 9 | 8 | 8 | 6 | 8 | 8 | 8 | 8 | 8 | 5 | 7 | 8 | 8 | 8 | IMPROVE |
| az104-policy-tags | 9 | 10 | 10 | 8 | 10 | 8 | 8 | 10 | 8 | 7 | 8 | 8 | 8 | 9 | IMPROVE |
| az104-public-ip | 10 | 6 | 8 | 7 | 8 | 6 | 6 | 6 | 8 | 5 | 6 | 8 | 7 | 8 | IMPROVE |
| az104-rbac | 7 | 10 | 10 | 8 | 10 | 10 | 8 | 10 | 8 | 7 | 8 | 8 | 8 | 9 | IMPROVE |
| az104-resource-groups-subscriptions | 8 | 10 | 8 | 8 | 10 | 8 | 6 | 10 | 8 | 7 | 8 | 8 | 7 | 8 | IMPROVE |
| az104-resource-locks | 10 | 8 | 8 | 6 | 10 | 8 | 10 | 10 | 8 | 6 | 8 | 8 | 8 | 9 | IMPROVE |
| az104-service-private-endpoints | 9 | 6 | 8 | 7 | 8 | 6 | 6 | 6 | 8 | 6 | 7 | 8 | 7 | 9 | IMPROVE |
| az104-site-recovery | 9 | 6 | 8 | 8 | 8 | 6 | 6 | 6 | 8 | 6 | 6 | 9 | 8 | 9 | IMPROVE |
| az104-sspr | 9 | 8 | 8 | 7 | 8 | 8 | 6 | 8 | 8 | 7 | 7 | 8 | 7 | 8 | IMPROVE |
| az104-storage-accounts | 9 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 8 | 7 | 8 | 8 | 8 | 9 | IMPROVE |
| az104-storage-keys-sas | 6 | 8 | 8 | 8 | 8 | 8 | 6 | 8 | 8 | 7 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-storage-network | 7 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 8 | 5 | 7 | 8 | 8 | 9 | IMPROVE |
| az104-storage-redundancy | 7 | 8 | 10 | 7 | 10 | 8 | 8 | 8 | 8 | 7 | 9 | 8 | 8 | 9 | IMPROVE |
| az104-tiers-lifecycle | 10 | 8 | 8 | 9 | 10 | 8 | 8 | 8 | 8 | 6 | 7 | 8 | 8 | 9 | IMPROVE |
| az104-udr | 9 | 6 | 8 | 7 | 8 | 6 | 6 | 8 | 8 | 5 | 6 | 8 | 7 | 8 | IMPROVE |
| az104-vm-availability | 10 | 8 | 8 | 8 | 10 | 8 | 6 | 6 | 8 | 6 | 8 | 8 | 7 | 9 | IMPROVE |
| az104-vm-create | 8 | 8 | 8 | 7 | 10 | 8 | 6 | 8 | 8 | 7 | 8 | 8 | 7 | 8 | IMPROVE |
| az104-vm-disks-encryption | 8 | 8 | 8 | 10 | 8 | 10 | 6 | 8 | 8 | 7 | 7 | 8 | 7 | 8 | IMPROVE |
| az104-vmss | 8 | 8 | 8 | 8 | 8 | 8 | 6 | 8 | 8 | 7 | 8 | 8 | 7 | 8 | IMPROVE |
| az104-vnet-peering | 9 | 6 | 8 | 6 | 8 | 8 | 6 | 10 | 8 | 5 | 7 | 8 | 7 | 9 | IMPROVE |
| az104-vnet-subnets | 6 | 8 | 8 | 8 | 10 | 8 | 6 | 8 | 8 | 7 | 8 | 8 | 7 | 9 | IMPROVE |

## Question bank

- Types: {'single': 131, 'configuration': 84, 'multiple': 16, 'troubleshooting': 160, 'command': 84, 'ordering': 15, 'scenario': 263, 'matching': 12, 'architecture': 22}
- Difficulty (1–3): {1: 115, 2: 528, 3: 144}
- Per domain: {'AZ104-4': 152, 'AZ104-1': 151, 'AZ104-2': 147, 'AZ104-3': 208, 'AZ104-5': 129}
- Objectives with fewer than 6 questions: 0 of 82
- Questions with structural issues: 0
- Near-duplicate stem pairs (similarity > 0.82): 1


Near-duplicates:
- az104-q-x-111 ~ az104-q-x-183
