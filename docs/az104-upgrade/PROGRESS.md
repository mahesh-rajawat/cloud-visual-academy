# AZ-104 upgrade: progress checklist

Persistent checklist so the work can resume in any session. Update it at the end of every batch. Stages follow the
upgrade brief; "done" means done and tested, not drafted.

Last updated: 1 December 2026 (stage 10, all stages done)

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
| 2. Audit all lessons and questions | Done | All 47 lessons and 394 questions measured and expert-reviewed (AI) against Microsoft docs |
| 3. Correct verified technical inaccuracies | Done (AI) | Batches 1–6, all domains; 86 evidence claims, 7 need human review (AUDIT.md §4–9) |
| 4. Language, examples, teaching structure | Done (AI) | All 47 lessons pass A–K: 3+ traps, 2 examples, 2 comparisons, abbreviations expanded (AUDIT.md §11) |
| 5. Animations and break-and-fix exercises | Done (AI) | Predict and Fix it modes in all scenario simulators; 126 engine-computed challenge rounds in 11 hand-built simulators; 3 new scenarios (AUDIT.md §14) |
| 6. Improve existing questions | Done | 300 questions rewritten across all domains; audit finds 0 structural issues. Conceptual duplicates left for the reviewer pass |
| 7. New questions, 20+ case studies, 5 mock exams | Done (AI) | 787 questions (537 practice + 250 reserved in 5 mock exams), 22 case studies, every objective ≥6; see AUDIT.md §10 |
| 8. Practical labs and readiness assessment | Done (AI) | Readiness with 6 criteria; 47 real-Azure labs + 10 sandbox labs have full details, independent and troubleshooting challenges; none run in real Azure yet (AUDIT.md §13) |
| 9. Independent review pass (separate reviewer agent) | Done (AI) | 6 reviewers, 91 findings, all applied or explained; 6 open items for a human (REVIEW-STAGE9.md) |
| 10. Tests, rendered-site check, final report | Done | All suites pass; live site checked; [FINAL-REPORT.md](FINAL-REPORT.md) |

## Lesson status

Legend: M = measured, R = expert-reviewed against docs, C = corrections applied, S = teaching structure complete,
Q = questions complete (≥6 per objective, all wrong answers explained).

| Lesson | M | R | C | S | Q |
|---|---|---|---|---|---|
| az104-entra-users-groups | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-entra-licensing-guests | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-sspr | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-rbac | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-policy-tags | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-resource-locks | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-resource-groups-subscriptions | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-management-groups | ✓ | ✓ | – | ✓ | ✓ |
| az104-cost-management | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-storage-accounts | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-storage-keys-sas | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-storage-network | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-storage-redundancy | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-object-replication | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-tiers-lifecycle | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-data-protection | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-containers-shares | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-files-identity | ✓ | ✓ | – | ✓ | ✓ |
| az104-azcopy-explorer | ✓ | ✓ | – | ✓ | ✓ |
| az104-arm-bicep | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-vm-create | ✓ | ✓ | – | ✓ | ✓ |
| az104-vm-disks-encryption | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-vm-availability | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-vmss | ✓ | ✓ | – | ✓ | ✓ |
| az104-containers | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-container-scaling | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-app-service-plans | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-app-service-ops | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-app-service-domains | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-vnet-subnets | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-vnet-peering | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-public-ip | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-udr | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-network-troubleshooting | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-nsg-asg | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-bastion | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-service-private-endpoints | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-azure-dns | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-load-balancer | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-monitor-metrics-logs | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-alerts | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-kql | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-insights-network-watcher | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-backup-vaults | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-backup-policy-restore | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-site-recovery | ✓ | ✓ | ✓ | ✓ | ✓ |
| az104-backup-reports | ✓ | ✓ | ✓ | ✓ | ✓ |

## Next batch

1. Human review: the open items in FINAL-REPORT.md §10; run the real-Azure labs and record results.
2. Adding questions: edit `scripts/content/data/az104_s7_d<N>.json` (validated by `az104_stage7.py`), then build twice.
   Rewriting older questions: `scripts/content/simple/az-104/questions.json`, then build,
   `python scripts/simplify_tool.py stamp-questions az-104`, build twice. The overlay can also change "optionText",
   "correct", "code" and "docs".
3. Careful: `git checkout HEAD -- curriculum/az-104/lessons` also reverts direct edits to JSON-only lessons; commit
   those first.
