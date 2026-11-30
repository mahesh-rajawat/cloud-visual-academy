# AZ-104 teaching quality audit (30 November 2026)

Stage 1–2 report of the AZ-104 upgrade. It records what was measured, what was checked against Microsoft
documentation, and what was corrected in the first batch. Live numbers: [audit.md](audit.md) (regenerate with
`python scripts/audit_az104.py`). Evidence for technical claims: [evidence.json](evidence.json). Expert review notes:
[review-notes.json](review-notes.json). Work plan and status: [PROGRESS.md](PROGRESS.md).

This audit is AI-performed. Nothing in it is human-verified, and passing automated checks is not proof of accuracy.

## 1. Official syllabus check

- Microsoft's AZ-104 study guide is still the **"skills measured as of April 17, 2026"** outline (checked by web
  search on 30 Nov 2026; Microsoft Learn itself rate-limits this machine, so the page was not re-downloaded).
- The repository registry (`curriculum/az-104/objectives.json`) was built from that outline on 23 Nov 2026:
  **82 objectives in 5 domains**, weights 20–25 / 15–20 / 20–25 / 15–20 / 10–15%. Counts and weights still match.
- 47 lessons cover the 82 objectives (several objectives per lesson). The coverage validator reports 82/82 objectives
  with a lesson, a tested simulation, questions and official docs. That is structural coverage only.

## 2. Method

1. **Automated measurement** of every lesson and question (`scripts/audit_az104.py`):
   - the A–K teaching structure mapped onto existing lesson fields;
   - language: sentence length and abbreviations never expanded;
   - examples, comparisons, traps, troubleshooting, configuration approaches and limits;
   - questions per objective, wrong-answer explanations, documentation links and near-duplicate stems.
   This gives scores of 0–10 for 10 criteria, each with its evidence.
2. **Expert review against Microsoft documentation** for the lessons named in the external review (section 8 of the
   brief). Source text came from the MicrosoftDocs repositories (entra-docs, azure-docs, azure-monitor-docs) and, for
   Container Registry, Microsoft Learn search results. Accuracy, sequence, visual explanation and exam relevance are
   scored only for reviewed lessons; the others show "pending" rather than invented scores.

## 3. Results

### Lessons

| | Count |
|---|---|
| KEEP | 0 |
| IMPROVE (expert-reviewed) | 9 |
| IMPROVE (measured; expert review pending) | 38 |
| REGENERATE | 0 |

No lesson qualifies as KEEP: none has six or more questions for every objective with explained wrong answers, which
the standard requires. No lesson was found to need regeneration: the reviewed lessons are structurally sound, and their
problems are specific statements, fixed in place.

Main measured gaps:

| Gap | Lessons |
|---|---|
| Fewer than 3 exam traps (misconceptions) | 23 |
| Only one worked example | 11 |
| Abbreviations used without being expanded anywhere in the lesson | 36 |
| Fewer than 2 comparisons | 2 |
| Question quality below 5/10 (too few questions, or wrong answers not explained) | 34 |

Language is already short (average 11.6 words per sentence; at most 10% of sentences over 25 words in any lesson),
because of the plain-wording rewrite on 26 Nov 2026.

### Question bank (394 questions)

- 328 questions explain only the right answer, not why each wrong answer fails.
- 152 have an overall explanation under 60 characters.
- 67 of 82 objectives have fewer than 6 questions (compute 20, storage 17, identity 14, monitoring 12, networking 4).
- 29 pairs of near-duplicate stems (similarity above 0.82) need a manual look; some may be legitimate variants.
- Difficulty is concentrated in the middle: 43 easy, 311 medium, 40 hard. That leaves too little of the planned
  20% for multi-service scenarios.
- Formats: 128 scenario, 109 single, 78 troubleshooting, 30 configuration, 28 command, 8 multiple, 6 ordering,
  6 architecture, 1 matching. Yes/No, PowerShell, Bicep and case-study formats are missing or rare.

## 4. Technical findings and corrections (batch 1)

Each was compared with the documentation text; the corrections are live in the lesson files.

| Lesson | Finding | Evidence | Done |
|---|---|---|---|
| entra-users-groups | Said every dynamic-group member "needs" P1. Docs: the tenant needs enough P1 licences for each unique member; licences needn't be assigned; device groups need none | entra-docs `groups-dynamic-membership.md`, License requirements | Corrected; Microsoft 365 groups and Teams added |
| sspr | Licensing simplified. Docs: change = Free; cloud reset = Microsoft 365 Business Standard+ or P1/P2; writeback = P1/P2 or Business Premium | entra-docs `concept-sspr-licensing.md` table | Corrected |
| arm-bicep | "Incremental leaves everything else alone" hid the trap: a resource in the file has *all* its properties reapplied; missing ones reset to defaults | azure-docs `deployment-modes.md` | Corrected + misconception added |
| arm-bicep | Complete mode is not recommended and will be gradually deprecated; use deployment stacks for deletes | same | Added |
| containers | AcrPull taught without the registry permissions mode. In "RBAC Registry + ABAC Repository Permissions" mode AcrPull/AcrPush/AcrDelete aren't honoured; use Container Registry Repository Reader/Writer/Contributor | Microsoft Learn `container-registry-rbac-abac-repository-permissions` | Corrected + troubleshooting case |
| udr | Missing exception: system routes for VNet, peering and service endpoints are preferred even over more specific BGP routes; service-endpoint routes can't be overridden by a route table | azure-docs `virtual-networks-udr-overview.md` | Added |
| monitor-metrics-logs | "Collected every minute" stated for all metrics; also 30-day chart window | azure-monitor-docs `data-platform-metrics.md` | Corrected |
| storage-network | Missing: a private endpoint doesn't close the public endpoint; anonymous access ≠ public network access ≠ data permission | storage network security docs | Added (marked needs human review in evidence.json) |
| storage-keys-sas | Missing: check which key signed a SAS before rotating to revoke it | SAS signing behaviour | Added (needs human review) |
| sandbox engine | ReadOnly lock must block role assignments on the locked resource; autoscale must scale in by the fewest instances | lock-resources.md; autoscale-understanding-settings.md | Corrected 30 Nov (see docs/sandbox-verification.md) |

Items from the external review still to investigate in later batches: Microsoft 365 group licence-assignment
workflow details, storage trusted-service and resource-instance exceptions, user delegation SAS restrictions beyond the
7-day limit, Container Registry SKU features, service endpoint routing in the sandbox engine, Azure Monitor Agent and
data collection rule steps, and alert destinations.

## 5. What this audit does not show

- 38 lessons have no expert accuracy review yet. Their measured scores are about structure and language only.
- Real-Azure lab steps have not been executed by us in a subscription.
- No human subject-matter expert has reviewed any of this.
