# AZ-104 Teaching Quality and Examination Mastery Upgrade: final report

Date: 1 December 2026. Covers commits 79b7bd3 (batch 1) to the stage 10 commit, on top of the plain-wording rewrite
of 26 November. Detailed records: [AUDIT.md](AUDIT.md) (sections 4–14), [REVIEW-STAGE9.md](REVIEW-STAGE9.md),
[evidence.json](evidence.json), [review-notes.json](review-notes.json), [audit.md](audit.md), [PROGRESS.md](PROGRESS.md).

**Read this first.** All review, correction and writing in this upgrade was done by AI (Claude) against fetched
Microsoft documentation, with a separate AI reviewer pass in stage 9. **No human subject-matter expert has reviewed
the content, and no lab has been run in a real Azure subscription.** Passing tests prove the content is consistent
and complete in structure; they do not prove it is technically correct. Nothing here guarantees an exam result.

## 1. Overall assessment

| Area | Assessment (AI, not human-verified) |
|---|---|
| Coverage of the official outline (17 Apr 2026, 82 objectives) | Complete: every objective has a lesson, a tested simulation, 6–10 practice questions and at least one mock question |
| Technical accuracy | Good but not proven. 148 claims checked against docs (141 verified, 7 need a human); 91 further problems found and fixed by the independent review. Expect a small number of remaining errors |
| Language | Plain and consistent: 11.6 words per sentence on average, every abbreviation expanded once per lesson |
| Teaching structure | All 47 lessons meet the A–K structure the audit measures (3+ traps, 2 examples, 2 comparisons, labs) |
| Practice and assessment | Strong: 537 practice questions, 22 case studies, 5 reserved mock exams, readiness criteria, revision plans |
| Hands-on | Sandbox labs graded automatically; real-Azure labs well documented but **never executed** |

We do not give the platform a single score. The audit's own ratings (0–10, averages over 47 lessons) moved as follows;
the expert criteria were scored for 9 lessons before and all 47 after, so those averages are not like-for-like:

| Criterion | Before (30 Nov) | After (1 Dec) |
|---|---|---|
| Language simplicity | 6.8 | 8.5 |
| Real-world examples | 7.7 | 8.2 |
| Technical depth | 7.3 | 7.5 |
| Limitations and exceptions | 7.1 | 7.2 |
| Comparisons | 6.3 | 6.4 |
| Question quality | 2.9 | 8.0 |
| Technical accuracy (expert, AI) | 6.6 (9 lessons) | 7.2 (47 lessons) |
| Exam relevance (expert, AI) | 8.4 (9 lessons) | 8.6 (47 lessons) |
| Prerequisites, configuration, troubleshooting, documentation | 7.7 / 8.8 / 7.6 / 6.4 | unchanged |

Weakest remaining areas by these measures: comparisons (6.4) and documentation evidence per lesson (6.4).

## 2. Lessons

| | Count |
|---|---|
| Retained unchanged | 0 |
| Improved in place | 47 |
| Regenerated | 0 |

No lesson needed regeneration: the problems were specific statements, fixed where they were. Every lesson received
expert review against the docs, verified corrections where needed, plain-English traps and examples, and expanded
abbreviations. Measured gaps before → after: lessons missing an A–K section 26 → 0; lessons with unexplained
abbreviations 36 → 0; lessons with fewer than 3 traps 23 → 0; lessons with one example 11 → 0.

## 3. Technical inaccuracies corrected (selection; full lists in AUDIT.md §4–13 and REVIEW-STAGE9.md)

| Topic | Was | Now | Evidence |
|---|---|---|---|
| App Service backups | Custom backups include linked databases | New backups can't (MySQL/PostgreSQL removed Nov 2025, Azure SQL Apr 2026); existing ones until 31 Mar 2028 | manage-backup |
| Private endpoint DNS | On-premises forwards the privatelink zone | Forward the public zone (blob.core.windows.net) to Private Resolver | private-endpoint-dns |
| SSPR | Synced user's reset works in the cloud without writeback | Reset is refused without writeback | concept-sspr-writeback |
| Azure Files identity | Entra Kerberos for hybrid users only | Hybrid and cloud-only identities | storage-files-identity-auth-hybrid-identities-enable |
| Storage TLS | TLS 1.0/1.1 still accepted | Only TLS 1.2 and 1.3 | transport-layer-security-configure-minimum-version |
| Public IP zones | "Non-zonal" is a normal choice | No-zone Standard IPs are zone-redundant in zone regions | public-ip-addresses |
| Limits | 500 peerings, 1,000 NSG rules, 400 routes | 650, 2,000, 1,000 | azure-subscription-service-limits |
| Backup vault soft delete | Can be turned off | Always on in public regions (14–180 days) | secure-by-default |
| Site Recovery vault | Must be in the target region | Any region except the source | azure-to-azure-tutorial-enable-replication |
| KQL `take` | Returns the first N rows | Any N rows, no fixed order | take-operator |
| ARM Incremental mode | Leaves everything else alone | Resources in the file get all properties reapplied | deployment-modes |
| ACR roles | AcrPull everywhere | Repository Reader in ABAC permissions mode | container-registry-rbac-abac-repository-permissions |
| Dynamic groups | Every member needs P1 | Tenant needs enough P1 licences | groups-dynamic-membership |
| Advisor CPU setting | Defines "underused" | Filter on recommendations, 5/10/15/20% | Advisor configurations API |
| Wrong answers | s7-d4-048 (SQL ports), s7-d1-014 (B2B VM sign-in) | Corrected | sql connectivity-architecture; howto-vm-sign-in-azure-ad-windows |

Simulation engine corrections: ReadOnly lock blocks role assignments; autoscale scales in by the fewest instances;
misaligned CIDR is rejected; Site Recovery vault region wording.

## 4. New examples and simulations

- 11 second worked examples and about 60 new exam traps (stage 4); every lesson now has 2+ examples.
- Simulations improved rather than replaced: all 10 scenario simulators (35 flow scenarios) gained **Predict** (exam
  rounds, scored) and **Fix it** (break-and-fix) modes; all 11 hand-built simulators gained **126 challenge rounds**
  whose answers are computed by the simulator's own engine.
- New scenarios: outbound internet connectivity, diagnostic settings, Site Recovery fail back.
- 82/82 objectives have a tested animation; 3 are labelled simplified illustrations (redundancy, budgets, autoscale).

## 5. Questions

| | Count |
|---|---|
| Questions at start | 394 |
| Existing questions rewritten (explanations, wrong answers, memory rules) | 300 |
| Existing questions with a corrected fact or answer | about 40 (batches 1–6 and stage 9) |
| Duplicates rewritten into new questions (ids kept) | 31 |
| Questions removed | 0 |
| New practice questions | 143 (incl. 88 case-study questions) |
| New reserved mock questions | 250 |
| **Total** | **787** (537 practice + 250 mock) |
| Questions where a wrong answer isn't explained | 338 → 0 |

Formats: scenario 263, troubleshooting 160, single 131, configuration 84, command 84, architecture 22, multiple 16,
ordering 15, matching 12; 18 Yes/No "does this meet the goal"; 57 with CLI, PowerShell, ARM/Bicep or KQL code.
Difficulty: easy 115 (15%), medium 528 (67%), hard 144 (18%). The brief's five-category target (recognition,
conceptual, configuration, troubleshooting, multi-service) was not tagged per question, so it is not measured;
troubleshooting items are 20% of the bank.

### Question distribution per objective

| Objective | Practice | of which case study | Mock |
|---|---|---|---|
| **AZ104-1 Manage Azure identities and governance** (20–25%) | | | |
| AZ104-1.1.1 Create users and groups | 6 | 1 | 4 |
| AZ104-1.1.2 Manage user and group properties | 6 | 1 | 3 |
| AZ104-1.1.3 Manage licenses in Microsoft Entra ID | 6 | 1 | 3 |
| AZ104-1.1.4 Manage external users | 6 | 2 | 4 |
| AZ104-1.1.5 Configure self-service password reset (SSPR) | 6 | 1 | 4 |
| AZ104-1.2.1 Manage built-in Azure roles | 6 | 2 | 5 |
| AZ104-1.2.2 Assign roles at different scopes | 6 | 2 | 5 |
| AZ104-1.2.3 Interpret access assignments | 6 | 1 | 5 |
| AZ104-1.3.1 Implement and manage Azure Policy | 7 | 0 | 6 |
| AZ104-1.3.2 Configure resource locks | 6 | 1 | 4 |
| AZ104-1.3.3 Apply and manage tags on resources | 6 | 1 | 4 |
| AZ104-1.3.4 Manage resource groups | 6 | 0 | 3 |
| AZ104-1.3.5 Manage subscriptions | 6 | 1 | 3 |
| AZ104-1.3.6 Manage costs by using alerts, budgets, and Azure Advisor recommendations | 6 | 1 | 4 |
| AZ104-1.3.7 Configure management groups | 6 | 1 | 3 |
| **AZ104-2 Implement and manage storage** (15–20%) | | | |
| AZ104-2.1.1 Configure Azure Storage firewalls and virtual networks | 6 | 1 | 3 |
| AZ104-2.1.2 Create and use shared access signature (SAS) tokens | 6 | 1 | 4 |
| AZ104-2.1.3 Configure stored access policies | 6 | 1 | 2 |
| AZ104-2.1.4 Manage access keys | 6 | 1 | 2 |
| AZ104-2.1.5 Configure identity-based access for Azure Files | 6 | 1 | 3 |
| AZ104-2.2.1 Create and configure storage accounts | 6 | 0 | 3 |
| AZ104-2.2.2 Configure Azure Storage redundancy | 6 | 1 | 4 |
| AZ104-2.2.3 Configure object replication | 6 | 1 | 2 |
| AZ104-2.2.4 Configure storage account encryption | 6 | 1 | 3 |
| AZ104-2.2.5 Manage data by using Azure Storage Explorer and AzCopy | 6 | 1 | 3 |
| AZ104-2.3.1 Create and configure a file share in Azure Files | 6 | 1 | 3 |
| AZ104-2.3.2 Create and configure a container in Azure Blob Storage | 6 | 1 | 2 |
| AZ104-2.3.3 Configure storage tiers | 6 | 1 | 3 |
| AZ104-2.3.7 Configure soft delete for blobs and containers | 6 | 1 | 2 |
| AZ104-2.3.4 Configure snapshots and soft delete for Azure Files | 6 | 1 | 2 |
| AZ104-2.3.5 Configure blob lifecycle management | 6 | 1 | 3 |
| AZ104-2.3.6 Configure blob versioning | 6 | 1 | 1 |
| **AZ104-3 Deploy and manage Azure compute resources** (20–25%) | | | |
| AZ104-3.1.1 Interpret an Azure Resource Manager template or a Bicep file | 8 | 0 | 3 |
| AZ104-3.1.2 Modify an existing Azure Resource Manager template | 6 | 1 | 2 |
| AZ104-3.1.3 Modify an existing Bicep file | 7 | 0 | 2 |
| AZ104-3.1.4 Deploy resources by using an Azure Resource Manager template or a Bicep file | 7 | 0 | 3 |
| AZ104-3.1.5 Export a deployment as an Azure Resource Manager template or convert an Azure Resource Manager template to a Bicep file | 6 | 0 | 2 |
| AZ104-3.2.1 Create a virtual machine | 6 | 1 | 3 |
| AZ104-3.2.2 Configure encryption at host for Azure virtual machines | 6 | 1 | 3 |
| AZ104-3.2.3 Move a virtual machine to another resource group, subscription, or region | 6 | 1 | 3 |
| AZ104-3.2.4 Manage virtual machine sizes | 6 | 1 | 3 |
| AZ104-3.2.5 Manage virtual machine disks | 6 | 2 | 4 |
| AZ104-3.2.6 Deploy virtual machines to availability zones and availability sets | 6 | 1 | 3 |
| AZ104-3.2.7 Deploy and configure an Azure Virtual Machine Scale Sets | 6 | 1 | 3 |
| AZ104-3.3.1 Create and manage an Azure Container Registry | 6 | 1 | 3 |
| AZ104-3.3.2 Provision a container by using Azure Container Instances | 6 | 1 | 2 |
| AZ104-3.3.3 Provision a container by using Azure Container Apps | 6 | 1 | 3 |
| AZ104-3.3.4 Manage sizing and scaling for containers, including Azure Container Instances and Azure Container Apps | 6 | 1 | 2 |
| AZ104-3.4.1 Provision an App Service plan | 6 | 1 | 2 |
| AZ104-3.4.2 Configure scaling for an App Service plan | 6 | 1 | 2 |
| AZ104-3.4.3 Create an App Service | 6 | 0 | 2 |
| AZ104-3.4.4 Configure certificates and Transport Layer Security (TLS) for an App Service | 6 | 1 | 2 |
| AZ104-3.4.5 Map an existing custom DNS name to an App Service | 6 | 1 | 2 |
| AZ104-3.4.6 Configure backup for an App Service | 6 | 1 | 2 |
| AZ104-3.4.7 Configure networking settings for an App Service | 6 | 1 | 2 |
| AZ104-3.4.8 Configure deployment slots for an App Service | 6 | 1 | 2 |
| **AZ104-4 Implement and manage virtual networking** (15–20%) | | | |
| AZ104-4.1.1 Create and configure virtual networks and subnets | 7 | 1 | 4 |
| AZ104-4.1.2 Create and configure virtual network peering | 9 | 1 | 4 |
| AZ104-4.1.3 Configure public IP addresses | 8 | 2 | 4 |
| AZ104-4.1.4 Configure user-defined routes | 8 | 1 | 4 |
| AZ104-4.1.5 Troubleshoot network connectivity | 7 | 1 | 4 |
| AZ104-4.2.1 Create and configure network security groups (NSGs) and application security groups | 7 | 1 | 4 |
| AZ104-4.2.2 Evaluate effective security rules in NSGs | 8 | 1 | 4 |
| AZ104-4.2.3 Implement Azure Bastion | 8 | 2 | 4 |
| AZ104-4.2.4 Configure service endpoints for Azure platform as a service (PaaS) | 8 | 2 | 3 |
| AZ104-4.2.5 Configure private endpoints for Azure PaaS | 7 | 1 | 4 |
| AZ104-4.3.1 Configure Azure DNS | 10 | 4 | 4 |
| AZ104-4.3.2 Configure an internal or public load balancer | 8 | 2 | 4 |
| AZ104-4.3.3 Troubleshoot load balancing | 7 | 1 | 3 |
| **AZ104-5 Monitor and maintain Azure resources** (10–15%) | | | |
| AZ104-5.1.1 Interpret metrics in Azure Monitor | 7 | 1 | 3 |
| AZ104-5.1.2 Configure log settings in Azure Monitor | 7 | 1 | 3 |
| AZ104-5.1.3 Query and analyze logs in Azure Monitor | 7 | 1 | 3 |
| AZ104-5.1.4 Set up alert rules, action groups, and alert processing rules in Azure Monitor | 6 | 0 | 4 |
| AZ104-5.1.5 Configure and interpret monitoring of virtual machines, storage accounts, and networks by using Azure Monitor Insights | 8 | 2 | 2 |
| AZ104-5.1.6 Use Azure Network Watcher and Connection monitor | 9 | 3 | 3 |
| AZ104-5.2.1 Create a Recovery Services vault | 7 | 1 | 2 |
| AZ104-5.2.2 Create an Azure Backup vault | 7 | 1 | 2 |
| AZ104-5.2.3 Create and configure a backup policy | 7 | 1 | 3 |
| AZ104-5.2.4 Perform backup and restore operations by using Azure Backup | 6 | 0 | 3 |
| AZ104-5.2.5 Configure Azure Site Recovery for Azure resources | 8 | 2 | 3 |
| AZ104-5.2.6 Perform a failover to a secondary region by using Site Recovery | 8 | 2 | 2 |
| AZ104-5.2.7 Configure and interpret reports and alerts for backups | 7 | 1 | 2 |

## 6. Mock examinations

Five fixed exams of 50 questions and 100 minutes (configurable per question), each weighted like the outline:
identity 12, storage 9, compute 12, networking 10, monitoring 7. All 82 objectives appear in the mock pool. Reserved
questions never appear in lessons, practice, search, review or mistake history (tested). After an exam the learner
sees the overall score, score per domain and per objective, the weakest concepts, every explanation, the lessons
and sandbox labs to study, and a day-by-day revision plan; the page states that a percentage is not Microsoft's
scaled score. The readiness check counts only the first attempt at each mock exam.

Limit: the repository is public, so a determined learner can read the mock questions on GitHub.

## 7. Practical labs

| | Count | Execution status |
|---|---|---|
| Sandbox labs (simulated, auto-graded; guided, challenge, troubleshoot and exam modes) | 10 | Graded by the simulator; reference solutions tested |
| Real-Azure labs (one per lesson) with permissions, licences, tiers, region/quota, expected results, failures, cleanup | 47 | **Not executed** (`executionVerified: false`, enforced by tests) |
| Independent challenges (outcome only) | 47 | Not executed |
| Real-Azure troubleshooting challenges | 16 | Not executed |

## 8. Readiness assessment

Six recommended criteria on the Analytics page: all objectives studied; 80% mastery in every domain; 90% of
independent labs passed; 85% in three different unseen mock exams (first try); 80% of case studies at 75%+; 80% on
CLI/PowerShell/ARM/Bicep questions. Finished lessons alone never count. Microsoft's official Practice Assessment is
recommended as the final independent check. Progress isn't stored on the read-only GitHub Pages site, so readiness
works only when the app runs with its backend.

## 9. Automated test results (1 December 2026)

| Suite | Result |
|---|---|
| Frontend unit and quality tests (Vitest) | 1,070 passed, 43 files |
| Backend tests (pytest) | 11 passed |
| End-to-end tests (Playwright, built site + isolated backend) | 7 passed |
| TypeScript type check | Passed |
| Coverage validator | AZ-104 82/82 objectives complete |
| Content build | Stable on repeat runs |
| Production build and GitHub Pages deploy | Passed; live site checked (12 routes, phone width, no layout overflow) |
| Documentation link check | Runs weekly in GitHub Actions (Microsoft Learn rate-limits the local machine); a fresh run was started with this commit |

The end-to-end tests had two stale expectations from the first commit (all tracks shown; 81 objectives); the test
setup now builds with all tracks and expects 82.

Automated checks now cover: objective coverage, A–K sections, prerequisites, examples, traps, practical and
troubleshooting exercises, documentation, near-duplicate questions, invalid answer references, unexplained wrong
answers, question types, objective mapping, domain balance of mock exams, mock leakage, simulation correctness
(every scenario and challenge round), routes (end-to-end), lab honesty flags. **Not automated:** accessibility
audits and responsive-layout regressions (checked by hand only), conceptual duplicates (found by the reviewer pass).

## 10. Outstanding human-review requirements

1. The 7 evidence claims marked needs-human-review in evidence.json.
2. The 6 open items in REVIEW-STAGE9.md (conflicting Microsoft pages: Storage TLS default, App Service backup
   frequency, Ultra Disk from snapshot, large file shares, NAT gateway IPs in Resource Graph, three stage 4 facts).
3. Simulator points in AUDIT.md §14 (lock data-plane model, storage `dfs` endpoint, `Internet` tag and the probe
   address, Advisor simplification).
4. Every real-Azure lab: run once end to end and set `executionVerified: true` with the date.
5. A human expert read-through of a sample of lessons and of each mock exam before relying on them.

## 11. Remaining limitations

- AI-authored and AI-reviewed throughout; errors are still possible, especially in rarely documented limits and in
  exact CLI parameter names inside wrong options.
- Microsoft changes Azure often; facts are verified as of 30 Nov – 1 Dec 2026 and need periodic re-checking.
- Real-Azure labs are not executed; costs are estimates.
- Public repository: content, including mock questions, is readable by anyone. Login was deferred (GitHub Pages
  can't password-protect a site).
- Progress tracking needs the local backend; the public site is read-only.
- Accessibility has not been audited with assistive technology.
- Difficulty and the brief's five cognitive categories are not tagged per question.

## 12. File-level changes (79b7bd3^..HEAD)

226 files changed, about 55,000 lines added and 2,300 removed:

| Area | Change |
|---|---|
| `curriculum/az-104/lessons/` | 46 lessons corrected and extended (built from the sources below) |
| `curriculum/az-104/questions.json` | Bank from 394 to 787 questions |
| `curriculum/az-104/case-studies.json` | 22 case studies (new) |
| `curriculum/az-104/hands-on/` | 47 real-Azure lab detail files (new) |
| `curriculum/az-104/labs/` | 10 sandbox labs: real-Azure planning details |
| `scripts/content/simple/az-104/` | Plain-language lesson overlays and question rewrites (overlay supports option text, answer key, code, docs) |
| `scripts/content/data/` + `az104_stage7.py` | Stage 7 questions, case studies, mock exams, with validation |
| `scripts/audit_az104.py` | The measurement audit |
| `docs/az104-upgrade/` | Audit, evidence registry, review notes, progress checklist, stage 9 review, this report |
| `frontend/src/services/` | readiness.ts, mockReport.ts, case studies, mock exams, hands-on details loaders |
| `frontend/src/components/`, `pages/` | Readiness panel, mock report, case-study panel, lab details, practice modes |
| `frontend/src/animations/`, `simulations/` | Predict/Fix it modes, challenge panel, 11 challenge files, 3 scenarios, engine fixes |
| `frontend/src/test/`, `simulations/*.test.ts` | Quality, readiness, mock report, challenge and scenario tests |
| `backend/app/api/routes.py` | `GET /api/attempts/summary` (first and latest result per question) |

Student progress remains compatible: no question, lesson or lab id was removed or renamed, and the database schema
is unchanged. The 31 duplicate questions that were rewritten kept their ids, so earlier answers to them now count
towards the same objective but a different question text.
