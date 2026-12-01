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
| Fewer than 3 exam traps (misconceptions) | 23 (0 after stage 4) |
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

## 5. Batch 2 (30 November 2026): identity and governance

Expert review against the documentation of the remaining seven identity and governance lessons (all 16 domain-1
lessons are now reviewed). Corrections:

| Lesson | Finding | Evidence |
|---|---|---|
| rbac | "A few minutes" → up to 10 minutes; several hours for data roles at management group scope; about 24 h for managed identities in groups | azure-docs `role-based-access-control/troubleshooting.md` |
| policy-tags | Effect order completed (Manual, AuditIfNotExists, DenyAction last); assignment takes ~5 min, 24 h cycle, ~15 min per resource; Tag Contributor can tag only subscriptions in the portal | `effect-basics.md`, `get-compliance-data.md`, `tag-resources.md` |
| resource-locks | ReadOnly on a storage account blocks role assignments on it | `lock-resources.md` |
| resource-groups-subscriptions | The move lock can last up to four hours; resources keep running | `move-resource-group-and-subscription.md` |
| cost-management | Budgets evaluated every 24 h, emails within an hour, new subscriptions up to 48 h; unverified Advisor CPU menu removed; lookback values confirmed | `tutorial-acm-create-budgets.md`; Microsoft Learn (Advisor) |
| entra-licensing-guests | Tenant-location fallback can fail with "usage location not allowed" | Microsoft Learn (group-based licensing) |
| management-groups | No change needed: all limits confirmed | `management-groups/overview.md` |

Question bank, identity domain:
- All 28 identity questions with weak or short explanations were rewritten: each wrong answer now says why it fails,
  hard ones reason in steps, and each has a memory rule.
- One factual fix: q-x-010 implied SSPR reset needs P1 only; Microsoft 365 Business Standard also includes it.
- Explanations now show "Study: <lesson>" with the objective ID, and an optional "Remember" rule.
- The duplicate check now compares stem, code and correct answer. The earlier 29 "near-duplicates" were mostly
  different commands under the same "What does this command do?" stem; 1 real pair remains (/27 vs /28, a deliberate
  variant). Conceptual duplicates with different wording (e.g. two "budget reaches 100%" questions) need the
  reviewer pass.
- Reserved mock-exam pool: questions with `pool: "mock"` are excluded from lessons, practice, search and review
  (`mockQuestions` in `services/curriculum.ts`; leak test in `src/test/quality.test.ts`). The pool is empty until mock
  exams are written.

## 6. Batch 3 (30 November 2026): storage

All 10 storage lessons are now reviewed. Corrections, each checked against `MicrosoftDocs/azure-docs/articles/storage`:

| Lesson | Finding |
|---|---|
| storage-keys-sas | User delegation SAS is **not blob-only**: Blob (incl. Data Lake), Queue, Table and Azure Files. A SAS longer than 7 days still stops after 7 days |
| tiers-lifecycle | Default tier can be Hot, Cool **or Cold**; Archive can't be the default; new **smart tier**; priority rehydration limited to 10 GiB per account per hour |
| object-replication | Archived blobs (source or destination) make replication **fail** for that blob; destination writes fail with 409 but tier changes are allowed; only new blobs by default; cross-tenant blocked by default for accounts from 15 Dec 2023 |
| containers-shares | Azure Files now has four billing models (SSD/HDD provisioned v2, SSD provisioned v1, HDD pay-as-you-go), 256 TiB shares on v2, NFS on SSD (HDD preview). Rewritten; the 5 TiB large-file-shares rule kept for older accounts but flagged for human review |
| storage-accounts | Queue/Table data uses your key only if chosen at creation; infrastructure encryption only on GPv2, premium block blob, premium page blob |
| storage-redundancy | ZRS uses three **or more** zones |
| data-protection | Share snapshots kept up to 10 years; blob and container soft delete have separate retention |
| files-identity, azcopy-explorer | No factual change; cloud-only Entra Kerberos support needs human review |

Questions: all 49 storage questions with issues rewritten (wrong answers explained, memory rules), including fixes from
the corrections above (q-x-033 user delegation SAS scope; NFS answers use SSD file shares; q-share-01 qualified).
Storage now has no structural question issues.

## 7. Batch 4 (30 November 2026): compute

All 10 compute lessons are now reviewed. Sources: `MicrosoftDocs/azure-docs` and `azure-compute-docs` (disks, availability
sets, scale sets, Container Apps, App Service).

| Lesson | Finding |
|---|---|
| vm-disks-encryption | Premium SSD v2 / Ultra: performance set separately, not OS disks, no host caching on v2; Standard HDD OS disks retire 8 Sep 2028 |
| vm-availability | Fault/update domain counts fixed at creation; sets give lower latency than zones |
| container-scaling | Max replicas can be raised to 1,000 |
| app-service-plans | Premium v3 and v4 scale to 30 instances (v4 marked needs human review) |
| app-service-ops | Backup limits 10 GB / 4 GB database, linked-database end 31 Mar 2028; integration subnet /26; swap with preview not with site authentication |
| app-service-domains | No CNAME at the root, Azure DNS alias records, TXT asuid; DigiCert CAA record |
| containers | ACR tiers: included storage, Premium-only features, zone redundancy default, downgrade needs geo-replications removed; ACI Never restart nuance |
| vm-create, vmss | No factual change |

Questions: all 96 compute questions with issues rewritten, plus q-aso-05 (backup limits: 10 GB, database at most 4 GB).
ACR pull questions (q-cont-acr-02, q-x-088) now name Container Registry Repository Reader for registries in ABAC mode.

## 8. Batch 5 (30 November 2026): networking

All 10 networking lessons are now reviewed against `MicrosoftDocs/azure-docs` (virtual-network, load-balancer, bastion,
dns, private-link, network-watcher).

| Lesson | Finding |
|---|---|
| vnet-subnets | Added RFC 6598 (100.64.0.0/10) as private space; default outbound tied to API versions after 31 Mar 2026 (older API versions keep the old default) |
| vnet-peering | Peerings per VNet 500 → 650 (limits include); gateway transit works over global peering; spoke pays peering charges for gateway-transit traffic |
| public-ip | Standard IPs created without a zone are now zone-redundant in zone regions; Standard v2 SKU added; prefix sizes /28–/31 and NAT gateway 16-IP limit |
| network-troubleshooting | Connection troubleshoot is now agentless (packet capture still needs the agent); NSG flow logs retire 30 Sep 2027; IP flow verify TCP/UDP only, NSG diagnostics for ICMP; connection troubleshoot sources/destinations |
| nsg-asg | Rule changes don't interrupt existing connections; 2,000 rules per NSG (was 1,000); IP flow verify TCP/UDP only |
| bastion | SKUs split one per line: Developer has no peering and one VM at a time; Basic 2 fixed instances; Standard 2–50, Linux RDP/Windows SSH, file transfer; public IP must be Standard + static |
| service-private-endpoints | Service endpoints per subnet incl. peered VNets, DNS unchanged, open connections reset; private endpoint same region/subscription as VNet; network policies off by default, /32 route override rule |
| azure-dns | DS/TLSA with DNSSEC; alias targets (Standard public IP, Traffic Manager, CDN, Front Door, record set); autoregistration only for VMs, no PTR |
| load-balancer | Gateway Load Balancer SKU and Global tier added; internal VNet traffic to an internal LB allowed by default; no cross-subscription move |

Questions: all 66 flagged networking questions rewritten. q-x-116's stem now says the public IP is zonal, because an IP
created without a zone is now zone-redundant in regions with zones. Needs human review: the new limits (650 peerings,
2,000 NSG rules) may differ from older exam material.

## 9. Batch 6 (30 November 2026): monitor and maintain

All 8 domain-5 lessons are now reviewed against `MicrosoftDocs/azure-monitor-docs` and `azure-docs` (backup,
site-recovery, network-watcher).

| Lesson | Finding |
|---|---|
| alerts | Added stateful vs stateless (activity log alerts always stateless; metric alerts stateful by default); suppression beats apply-action-group; processing rules don't affect Service Health alerts; Service Health action groups must be Global; alerts kept 30 days |
| kql | `take` returns any N rows in no fixed order (was 'the first N'); `top` added; new misconception |
| insights-network-watcher | VM insights Map + Dependency agent deprecated (retire 30 Jun 2028, no new portal onboarding since 30 Sep 2025); NSG flow logs retire 30 Sep 2027, no new ones; Connection Monitor on-premises sources need Azure Arc + AMA; OpenTelemetry option mentioned |
| backup-vaults | Soft delete is always on in public regions (14–180 days) — old 'can be turned off' myth replaced; CRR irreversible and up to 48 h; immutability Enabled vs Enabled-and-locked, not for operational backups (example fixed); ASR vault any region except source; role limits; Business Continuity Center → Resiliency |
| backup-policy-restore | Standard also weekly (snapshots fixed 5 days); Enhanced can't go back to Standard, lower snapshot max with more backups/day; restore details (same region, pre-replace snapshot, cross-subscription/zonal); SQL log backups kept up to 35 days; example uses 12-hour backups |
| site-recovery | Vault in any region except the source (was 'target region'); policy defaults (1 day, app-consistent off, crash-consistent every 5 min); source down → Latest processed; Custom single-VM only; commit deletes recovery points |
| backup-reports | Security (Sev0, can't disable) vs job-failure (Sev1) built-in alerts; classic alerts deprecated 31 Mar 2026; full-UTC-day reports, ~2 days after setup; workspace retention; Resiliency rename |

Questions: all 60 flagged monitoring questions rewritten; explanations of q-mon-29, q-mon-23, q-x-148 and q-mon-14
corrected. Needs human review: the daily retention range (7–9999 days) and the Backup reports tab list were not found on
a fetched page; the vault-creation article still describes turning soft delete off, which conflicts with the newer
secure-by-default article (the lessons follow the newer one).

After batches 4–6: all 47 lessons expert-reviewed (AI), and the audit finds **0 questions** with unexplained wrong
answers or short explanations (was 328 of 394). 86 evidence claims, 7 marked needs-human-review.

## 10. Stage 7 (30 November 2026): question bank, case studies, mock exams

New content is authored as JSON in `scripts/content/data/az104_s7_d<domain>.json` and loaded by
`scripts/content/az104_stage7.py`, which rejects a question if a wrong answer isn't explained, the explanation is short,
the memory rule is missing or a doc link isn't on learn.microsoft.com.

| | Before | After |
|---|---|---|
| Practice questions | 394 | 537 |
| Objectives with fewer than 6 practice questions | 67 | 0 |
| Case studies (4 questions each) | 0 | 22 |
| Reserved mock-exam questions | 0 | 250 (5 exams × 50) |
| Total questions | 394 | 787 |

- **Mock exams**: 50 questions and 100 minutes each, weighted like the outline (identity 12, storage 9, compute 12,
  networking 10, monitoring 7). Every objective appears in at least one mock exam. Mock questions never appear in
  lessons, practice, search or review (tested). Results show a score per domain.
- **Case studies**: 4–5 per domain, each with an overview, current environment, requirements and constraints, shown above
  every linked question. New practice mode "Case studies".
- **Formats added**: Yes/No "does this meet the goal" items, PowerShell, Bicep/ARM, KQL, matching and ordering.
- **Difficulty** (whole bank): 115 easy, 528 medium, 144 hard.
- **Lesson correction found while writing**: app-service-domains said to give Key Vault Secrets User to the app's
  identity for Key Vault certificates. Microsoft's docs (configure-ssl-certificate) give **Key Vault Certificate User to
  the App Service resource provider** (Microsoft.Azure.WebSites). Fixed.
- **Needs human review** (written from memory, not checked against a fetched page): exact parameter names in some wrong
  CLI/PowerShell options (`az network lb`, `az monitor metrics alert create`, `Test-AzNetworkWatcherIPFlow`,
  `az ad group create --mail-nickname`, `Get-AzVMUsage`); the stored access policy limits (5 per container, up to 30
  seconds to apply); the "backend IP address" dimension of the Health Probe Status metric; group-based licensing
  details (that article moved out of the entra-docs repository).

## 11. Stage 4 (1 December 2026): teaching structure

Every lesson now meets the measured A–K structure:

| Gap | Before | After |
|---|---|---|
| Fewer than 3 exam traps | 23 lessons | 0 |
| Only one worked example | 11 | 0 |
| Fewer than 2 comparisons | 2 | 0 |
| Abbreviations never expanded | 36 | 0 |
| Concept section too short (Bastion) | 1 | 0 |

- About 60 new exam traps (myth → reality), 11 second worked examples and 3 comparisons, written in plain English and
  kept to facts already reviewed in batches 1–6. Abbreviations are written in full at first use, for example
  "network security group (NSG)".
- Not checked against a fetched page during this stage: "you pay for an App Service plan even with no apps", the
  Windows default of blocking ping, and the KQL example's operation name for deallocation. The DNS lesson's statement
  that autoregistration creates no PTR records should be confirmed in the reviewer pass.

## 12. Stage 9 (1 December 2026): independent review

Six independent reviewer agents checked all lessons, 787 questions and 22 case studies; 91 findings (2 wrong answers,
8 factual errors, 13 outdated, 24 misleading, 3 ambiguous, 3 syntax, 31 duplicates, 7 to check). Five fixer agents
re-checked the evidence and applied them; duplicates were rewritten to test new points. Full report, main
corrections and the remaining open items: [REVIEW-STAGE9.md](REVIEW-STAGE9.md).

## 13. Stage 8 (1 December 2026): labs and readiness

**Readiness** (Analytics page, `frontend/src/services/readiness.ts`): six recommended criteria from the brief, each
with its status and links to what to do next. Finished lessons alone never count as ready.

| Criterion | Measured from |
|---|---|
| All objectives studied | Completed lessons |
| 80%+ mastery in every domain (at least half its objectives assessed) | Mastery per objective |
| 90%+ of independent sandbox labs passed | Lab results in challenge, troubleshooting or exam mode (guided isn't counted) |
| 85%+ in 3 different mock exams | First try only (a retake is no longer unseen); new `/api/attempts/summary` |
| 80% of case studies at 75%+ | Latest answers to each case study's questions |
| 80%+ on CLI, PowerShell, ARM and Bicep questions (20+ answered) | Command and code questions |

It also lists the weakest objectives with re-study and practice links, and points to Microsoft's free official
Practice Assessment as the final independent check. The criteria are study targets, not a prediction.

**Labs**: every real-Azure lab (47) now has a details file (`curriculum/az-104/hands-on/`) with the learning
objective, least-privilege permissions, subscription and licence needs, tiers, region and quota limits, expected
results, common failures, an **independent challenge** (outcome only) and, in 16 lessons, a **troubleshooting
challenge**. The 10 sandbox labs got the same planning details in `realAzure`. Every lab is marked **not yet run in
real Azure** (`executionVerified: false`); tests enforce that no lab claims a run that hasn't happened.

Not confirmed from a fetched page: some CLI query paths in success criteria (not executed), a few price figures
reused from the lessons, the group-licensing P1 rule (article moved), and that an ASG must be in the VM's region.
New finding for the backup lab: new Ubuntu VMs are Trusted Launch, so the portal may offer only the Enhanced policy;
added as a failure with its fix.

## 14. Stage 5 (1 December 2026): animations and break-and-fix

Existing simulators were improved rather than replaced. Against the brief's feature list:

| Feature | Scenario simulators (10, 35 flow scenarios) | Hand-built simulators (11) |
|---|---|---|
| Play, pause, replay, step | Already present | Already present in most |
| Explanation of each event, editable settings | Already present | Already present |
| Success and failure, where it fails, why | Already present (failing stage highlighted with reason) | Already present |
| Reset | Already present | Present in most |
| **Prediction before running** | **New: Predict mode** (result hidden until you guess "works" or the failing step; scored) | **New: challenge rounds** (predict the result) |
| **Exam-style challenge** | **New: random exam rounds with a score** | **New: 126 challenge rounds**, answers computed by each simulator's own engine |
| **Break-and-fix** | **New: Fix it mode** (starts from a broken setup; shows which settings you changed) | **New: "fix" rounds** (which single change makes it work) |

New scenarios for topics the brief lists that were missing: outbound internet connectivity (route to firewall, NAT
gateway, instance public IP, load balancer outbound rules, default outbound access and private subnets for new
VNets after 31 March 2026), diagnostic settings (destinations, 5-per-resource limit, region rules, tables), and Site
Recovery fail back (re-protect, shut down the old VM, commit, re-protect again).

Tests: every flow scenario is checked for consistent prediction answers, broken setups that really fail and at least
one working setup; every challenge round's answer and explanation come from the engine and are pinned by tests.
Total frontend tests: 1,068.

Engine corrections: a misaligned range (10.0.1.5/24) is now rejected as invalid CIDR notation (it said Azure stores it
as 10.0.1.0/24); duplicate role names removed from RBAC explanations; Site Recovery vault wording ("another region,
for example the target region").

Open points for a human: governance has no data-plane model for locks (taught in lessons and the sandbox instead);
whether the storage `dfs` endpoint is listed for all general-purpose v2 accounts; whether the `Internet` service tag
matches the load balancer probe address 168.63.129.16; the Advisor shut-down vs right-size split in the budget
simulator is a stated simplification.

## 15. What this audit does not show

- The expert review and all new questions are AI-written against fetched documentation. No human expert has checked
  them, and mock-exam scores are a rough guide, not a prediction of the official result.
- Real-Azure lab steps have not been executed by us in a subscription.
- No human subject-matter expert has reviewed any of this.
