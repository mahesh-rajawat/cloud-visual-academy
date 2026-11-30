# AZ-104 upgrade: progress checklist

Persistent checklist so the work can resume in any session. Update it at the end of every batch. Stages follow the
upgrade brief; "done" means done and tested, not drafted.

Last updated: 30 November 2026 (batch 3)

## How to resume

1. `python scripts/audit_az104.py`: refreshes the measurements in `audit.md` / `audit.json`.
2. Read the "Next batch" section below and the open items in `review-notes.json`.
3. Lesson text: edit `scripts/content/simple/az-104/<lesson>.json`, run
   `python scripts/simplify_tool.py stamp az-104 <lesson>`, then `python scripts/content/build_all.py` (twice: the second
   run must change nothing). Questions: source modules `scripts/content/_az104_q*.py`, `az104_examq.py`, `_az104_qfix.py`.
4. Record every verified claim in `evidence.json`; mark anything not confirmed against a fetched page `needs-human-review`.
5. Run `npm test` in `frontend/` and `pytest` in `backend/` before committing.

## Stages

| Stage | Status | Notes |
|---|---|---|
| 1. Inspect repository and official syllabus | Done | Outline of 17 Apr 2026 still current; 82 objectives, weights match |
| 2. Audit all lessons and questions | Partly | All 47 lessons and 394 questions measured. Expert accuracy review: 26 of 47 lessons (domains 1 and 2) |
| 3. Correct verified technical inaccuracies | Partly | Batch 1: 8 lessons + 2 sandbox rules; batch 2: 6 identity lessons; batch 3: 7 storage lessons. Remaining external-review items in AUDIT.md §4 |
| 4. Language, examples, teaching structure | Not started | Gaps: traps (23 lessons), second example (11), abbreviations (36) |
| 5. Animations and break-and-fix exercises | Not started | Sandbox labs (10) already give break-and-fix for 6 lessons |
| 6. Improve existing questions | Partly | Domains 1–2 done (28 + 49 rewritten). Left: 222 questions with issues in domains 3–5; conceptual duplicates for the reviewer pass |
| 7. New questions, 20+ case studies, 5 mock exams | Started | Reserved mock pool mechanism and leak test in place (pool empty). 67 objectives under 6 questions |
| 8. Practical labs and readiness assessment | Not started | Readiness criteria from the brief; Practice Assessment as final checkpoint |
| 9. Independent review pass (separate reviewer agent) | Not started | |
| 10. Tests, rendered-site check, final report | Not started | |

## Lesson status

Legend: M = measured, R = expert-reviewed against docs, C = corrections applied, S = teaching structure complete,
Q = questions complete (≥6 per objective, all wrong answers explained).

| Lesson | M | R | C | S | Q |
|---|---|---|---|---|---|
| az104-entra-users-groups | ✓ | ✓ | ✓ | | |
| az104-entra-licensing-guests | ✓ | ✓ | ✓ | | |
| az104-sspr | ✓ | ✓ | ✓ | | |
| az104-rbac | ✓ | ✓ | ✓ | | |
| az104-policy-tags | ✓ | ✓ | ✓ | | |
| az104-resource-locks | ✓ | ✓ | ✓ | | |
| az104-resource-groups-subscriptions | ✓ | ✓ | ✓ | | |
| az104-management-groups | ✓ | ✓ | – | | |
| az104-cost-management | ✓ | ✓ | ✓ | | |
| az104-storage-accounts | ✓ | ✓ | ✓ | | |
| az104-storage-keys-sas | ✓ | ✓ | ✓ | | |
| az104-storage-network | ✓ | ✓ | ✓ | | |
| az104-storage-redundancy | ✓ | ✓ | ✓ | | |
| az104-object-replication | ✓ | ✓ | ✓ | | |
| az104-tiers-lifecycle | ✓ | ✓ | ✓ | | |
| az104-data-protection | ✓ | ✓ | ✓ | | |
| az104-containers-shares | ✓ | ✓ | ✓ | | |
| az104-files-identity | ✓ | ✓ | – | | |
| az104-azcopy-explorer | ✓ | ✓ | – | | |
| az104-arm-bicep | ✓ | ✓ | ✓ | | |
| az104-vm-create | ✓ | | | | |
| az104-vm-disks-encryption | ✓ | | | | |
| az104-vm-availability | ✓ | | | | |
| az104-vmss | ✓ | | | | |
| az104-containers | ✓ | ✓ | ✓ | | |
| az104-container-scaling | ✓ | | | | |
| az104-app-service-plans | ✓ | | | | |
| az104-app-service-ops | ✓ | | | | |
| az104-app-service-domains | ✓ | | | | |
| az104-vnet-subnets | ✓ | ✓ | | | |
| az104-vnet-peering | ✓ | | | | |
| az104-public-ip | ✓ | | | | |
| az104-udr | ✓ | ✓ | ✓ | | |
| az104-network-troubleshooting | ✓ | | | | |
| az104-nsg-asg | ✓ | | | | |
| az104-bastion | ✓ | | | | |
| az104-service-private-endpoints | ✓ | | | | |
| az104-azure-dns | ✓ | | | | |
| az104-load-balancer | ✓ | | | | |
| az104-monitor-metrics-logs | ✓ | ✓ | ✓ | | |
| az104-alerts | ✓ | | | | |
| az104-kql | ✓ | | | | |
| az104-insights-network-watcher | ✓ | | | | |
| az104-backup-vaults | ✓ | | | | |
| az104-backup-policy-restore | ✓ | | | | |
| az104-site-recovery | ✓ | | | | |
| az104-backup-reports | ✓ | | | | |

## Next batch

1. Batch 4, compute (domain 3): expert review of vm-create, vm-disks-encryption, vm-availability, vmss,
   container-scaling, app-service-plans, app-service-ops, app-service-domains (arm-bicep and containers were done in
   batch 1, but their questions weren't), plus ACR SKU features from AUDIT.md §4. Rewrite the compute questions with
   issues (96).
2. Then networking (4) and monitoring (5).
3. Stage 7 after domain 5: new questions to 6+ per objective, case studies, mock exams in the reserved pool.
4. Question overlay: `scripts/content/simple/az-104/questions.json`; after adding entries run a build, then
   `python scripts/simplify_tool.py stamp-questions az-104`, then build twice.
