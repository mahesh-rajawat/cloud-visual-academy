# AZ-305 upgrade: progress

Last updated: 1 December 2026. Same stages as the AZ-104 upgrade (docs/az104-upgrade/PROGRESS.md).

| Stage | Status |
|---|---|
| 1–2 Inspect and audit | Done: `python scripts/audit_az104.py az-305` |
| 3 Verified corrections | Done (AI): 123 evidence claims |
| 4 Plain language and A–K structure | Done: overlays in scripts/content/simple/az-305/ |
| 5 Simulations | Shared Predict/Fix it modes; no AZ-305 sandbox labs |
| 6 Existing questions | Done: all 147 explain every option |
| 7 New questions, case studies, mock exams | Done: scripts/content/data/az305_s7_*.json |
| 8 Lab details and readiness | Done: curriculum/az-305/hands-on/ (not executed) |
| 9 Independent review | Done: 48 findings fixed |
| 10 Tests and report | Done: [FINAL-REPORT.md](FINAL-REPORT.md) |

Next: human review of the open items in FINAL-REPORT.md §7; turn on AZ-305 on the site with the CVA_EXAMS variable
when wanted (Settings > Secrets and variables > Actions > Variables: `az-104,az-305`), then rerun the Pages workflow.
