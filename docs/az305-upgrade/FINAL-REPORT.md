# AZ-305 upgrade: final report

Date: 1 December 2026. The same quality upgrade as AZ-104 ([AZ-104 report](../az104-upgrade/FINAL-REPORT.md)),
applied to AZ-305 (Designing Microsoft Azure Infrastructure Solutions, outline of 17 April 2026, 49 objectives).
Records: [audit.md](audit.md), [evidence.json](evidence.json), [review-notes.json](review-notes.json),
[PROGRESS.md](PROGRESS.md).

**Read this first.** All writing, review and correction was done by AI (Claude) against fetched Microsoft
documentation, followed by a separate AI review pass. **No human expert has reviewed it and no lab has been run in a
real Azure subscription.** Passing tests prove structure and consistency, not technical correctness. Nothing here
guarantees an exam result. AZ-305 stays hidden on the public site until the CVA_EXAMS repository variable includes
az-305.

## 1. Before and after

| Measure | Before (1 Dec, start) | After |
|---|---|---|
| Lessons | 20 | 20 (all improved in place; none retained unchanged; none regenerated) |
| Lessons missing an A–K section (all lacked 3+ exam traps) | 20 | 0 |
| Lessons with unexplained abbreviations | 19 | 0 |
| Average words per sentence | 13.5 | 10.0 |
| Questions | 147 | 544 (294 practice + 250 reserved mock) |
| Practice questions per objective | 3 | 6–6 |
| Questions with a wrong answer not explained or a short explanation | 117 | 0 |
| Case studies | 0 | 22 (88 questions) |
| Mock exams | 0 | 5 × 50 |
| Real-Azure lab detail files | 0 | 8 (every lesson with a lab) |
| Evidence claims | 0 | 123 (103 verified against docs, 20 need a human) |

## 2. Technical corrections (selection)

From the lesson review:
- **Retirements**: Azure Deployment Environments (22 Feb 2027; one question's answer changed to Bicep templates in
  pipelines), Azure Blueprints (31 Jan 2027; use template specs and deployment stacks), Azure Cache for Redis tiers,
  Cosmos DB for PostgreSQL (no longer recommended for new projects), Data Box Heavy, Azure Data Studio.
- **Renamed**: Azure Migrate → Azure Catalyst; Cosmos DB for MongoDB vCore → Azure DocumentDB; Azure Stack HCI →
  Azure Local.
- **Current guidance**: Key Vault RBAC is the default from API 2026-02-01; Functions Flex Consumption recommended
  (Linux Consumption retires 30 Sep 2028); SQL MI link failback needs SQL Server 2022; Hyperscale auto-pause is
  preview; private subnets by default for new VNets; NSG flow logs retire 30 Sep 2027; ExpressRoute Direct 400 Gbps.
- **Fixed maths**: a composite SLA example and a migration bandwidth calculation.

From the independent review (48 findings: 20 duplicate, 11 misleading, 6 outdated, 4 factual-error, 3 syntax, 2 ambiguous, 2 check):
- Role assignments per subscription: 5,000 (was 4,000).
- Azure landing zones now include Security (platform) and Local (landing zones).
- Entra ID P2 includes access reviews and basic entitlement management; only lifecycle workflows need ID Governance.
- Broken CLI commands fixed (SQL auditing to Log Analytics, policy assignment by definition ID); failover group
  samples use the recommended customer-managed policy; Database Migration Service doesn't move logins.
- API Management rate-limit window is at most 300 seconds (use quota for hourly caps).
- Case-study design gaps fixed (archived blobs aren't covered by vaulted backup; firm deadlines need some
  dedicated Batch nodes).
- 20 duplicate questions rewritten to test new points (ids kept; no question removed).

## 3. Questions

Formats: scenario 381, architecture 58, configuration 49, single 18, matching 15, troubleshooting 10, ordering 9, multiple 2, command 2; 46 "Does this solution meet the goal? Yes/No" items.
Difficulty: easy 41, medium 393, hard 110.

| Objective | Practice | of which case study | Mock |
|---|---|---|---|
| **AZ305-1 Design identity, governance, and monitoring solutions** (25–30%) | | | |
| AZ305-1.1.1 Recommend a logging solution | 6 | 2 | 6 |
| AZ305-1.1.2 Recommend a solution for routing logs | 6 | 1 | 6 |
| AZ305-1.1.3 Recommend a monitoring solution | 6 | 1 | 6 |
| AZ305-1.2.1 Recommend an authentication solution | 6 | 2 | 7 |
| AZ305-1.2.2 Recommend an identity management solution | 6 | 1 | 6 |
| AZ305-1.2.3 Recommend a solution for authorizing access to Azure resources | 6 | 2 | 7 |
| AZ305-1.2.4 Recommend a solution for authorizing access to on-premises resources | 6 | 2 | 6 |
| AZ305-1.2.5 Recommend a solution to manage secrets, certificates, and keys | 6 | 2 | 6 |
| AZ305-1.3.1 Recommend a structure for management groups, subscriptions, and resource groups, and a strategy for resource tagging | 6 | 2 | 7 |
| AZ305-1.3.2 Recommend a solution for managing compliance | 6 | 2 | 7 |
| AZ305-1.3.3 Recommend a solution for identity governance | 6 | 3 | 6 |
| **AZ305-2 Design data storage solutions** (20–25%) | | | |
| AZ305-2.1.1 Recommend a solution for storing relational data | 6 | 2 | 5 |
| AZ305-2.1.2 Recommend a database service tier and compute tier | 6 | 2 | 5 |
| AZ305-2.1.3 Recommend a solution for database scalability | 6 | 2 | 5 |
| AZ305-2.1.4 Recommend a solution for data protection | 6 | 2 | 6 |
| AZ305-2.2.1 Recommend a solution for storing semi-structured data | 6 | 2 | 6 |
| AZ305-2.2.2 Recommend a solution for storing unstructured data | 6 | 2 | 5 |
| AZ305-2.2.3 Recommend a data storage solution to balance features, performance, and costs | 6 | 2 | 6 |
| AZ305-2.2.4 Recommend a data solution for protection and durability | 6 | 2 | 6 |
| AZ305-2.3.1 Recommend a solution for data integration | 6 | 2 | 6 |
| AZ305-2.3.2 Recommend a solution for data analysis | 6 | 2 | 5 |
| **AZ305-3 Design business continuity solutions** (15–20%) | | | |
| AZ305-3.1.1 Recommend a recovery solution for Azure and hybrid workloads that meets recovery objectives | 6 | 3 | 6 |
| AZ305-3.1.2 Recommend a backup and recovery solution for compute | 6 | 1 | 6 |
| AZ305-3.1.3 Recommend a backup and recovery solution for databases | 6 | 2 | 6 |
| AZ305-3.1.4 Recommend a backup and recovery solution for unstructured data | 6 | 2 | 5 |
| AZ305-3.2.1 Recommend a high availability solution for compute | 6 | 2 | 6 |
| AZ305-3.2.2 Recommend a high availability solution for relational data | 6 | 3 | 6 |
| AZ305-3.2.3 Recommend a high availability solution for semi-structured and unstructured data | 6 | 3 | 5 |
| **AZ305-4 Design infrastructure solutions** (30–35%) | | | |
| AZ305-4.1.1 Specify components of a compute solution based on workload requirements | 6 | 1 | 5 |
| AZ305-4.1.2 Recommend a virtual machine-based solution | 6 | 1 | 4 |
| AZ305-4.1.3 Recommend a container-based solution | 6 | 1 | 4 |
| AZ305-4.1.4 Recommend a serverless-based solution | 6 | 1 | 4 |
| AZ305-4.1.5 Recommend a compute solution for batch processing | 6 | 2 | 4 |
| AZ305-4.2.1 Recommend a messaging architecture | 6 | 2 | 4 |
| AZ305-4.2.2 Recommend an event-driven architecture | 6 | 2 | 4 |
| AZ305-4.2.3 Recommend a solution for API integration | 6 | 1 | 4 |
| AZ305-4.2.4 Recommend a caching solution for applications | 6 | 2 | 4 |
| AZ305-4.2.5 Recommend an application configuration management solution | 6 | 1 | 4 |
| AZ305-4.2.6 Recommend an automated deployment solution for applications | 6 | 2 | 4 |
| AZ305-4.3.1 Evaluate a migration solution that leverages the Microsoft Cloud Adoption Framework for Azure | 6 | 1 | 4 |
| AZ305-4.3.2 Evaluate on-premises servers, data, and applications for migration | 6 | 2 | 4 |
| AZ305-4.3.3 Recommend a solution for migrating workloads to infrastructure as a service (IaaS) and platform as a service (PaaS) | 6 | 1 | 4 |
| AZ305-4.3.4 Recommend a solution for migrating databases | 6 | 2 | 5 |
| AZ305-4.3.5 Recommend a solution for migrating unstructured data | 6 | 2 | 4 |
| AZ305-4.4.1 Recommend a connectivity solution that connects Azure resources to the internet | 6 | 1 | 4 |
| AZ305-4.4.2 Recommend a connectivity solution that connects Azure resources to on-premises networks | 6 | 2 | 5 |
| AZ305-4.4.3 Recommend a solution to optimize network performance | 6 | 1 | 3 |
| AZ305-4.4.4 Recommend a solution to optimize network security | 6 | 2 | 4 |
| AZ305-4.4.5 Recommend a load-balancing and routing solution | 6 | 2 | 3 |

## 4. Mock examinations

Five fixed 50-question exams, weighted like the outline (identity/governance/monitoring 25–30%, data 20–25%,
continuity 15–20%, infrastructure 30–35%). Every objective appears in the mock pool. Reserved questions never appear
in lessons or practice. After each exam: score per domain and objective, weakest concepts, lessons to study and a
revision plan; raw percentages are not Microsoft's scaled score.

| | D1 | D2 | D3 | D4 | Total |
|---|---|---|---|---|---|
| Mock 1 | 14 | 11 | 8 | 17 | 50 |
| Mock 2 | 14 | 11 | 8 | 17 | 50 |
| Mock 3 | 14 | 11 | 8 | 17 | 50 |
| Mock 4 | 14 | 11 | 8 | 17 | 50 |
| Mock 5 | 14 | 11 | 8 | 17 | 50 |

## 5. Labs, simulators and readiness

- 8 real-Azure labs have permissions, licences, tiers, region/quota limits, expected results, failures and an
  independent challenge; **none has been executed** (executionVerified false).
- AZ-305 has no sandbox labs; its 34 design "choosers" and the composite SLA calculator remain. Flow scenarios get
  the Predict and Fix it modes added for AZ-104.
- Readiness (Analytics page) uses the criteria that apply to AZ-305: objectives studied, 80% per domain, 85% in three
  unseen mock exams, case studies. The lab and command-line criteria show as not applicable.

## 6. Tests (1 December 2026)

Frontend 1,076 passed (including AZ-305 checks: 6+ practice questions per objective, every wrong answer explained,
20+ case studies, five weighted mock exams covering every objective, lesson structure, lab details); backend 11
passed; end-to-end 7 passed (built with all exams visible); coverage 49/49 objectives; content build stable.

## 7. Needs a human expert

- The 20 evidence claims marked needs-human-review, for example:
  - Access reviews, entitlement management and lifecycle workflows require Microsoft Entra ID Governance for member users; some capabilities work with Entra ID P2; 
  - Key Vault API version 2026-02-01 makes Azure RBAC the default access model for new vaults; existing vaults keep their model; control-plane API versions before 2
  - Key Vault Premium is a FIPS 140-3 Level 3 validated multi-tenant HSM offering; Standard uses software keys (FIPS 140-2 Level 1); Managed HSM is single-tenant, F
  - Soft delete retention is 7–90 days (default 90), set only at vault creation; once enabled soft delete can't be disabled; purge protection can't be disabled once
  - Key Vault throttles secret reads at 4,000 transactions per 10 seconds per vault per region and returns HTTP 429 above it.
  - Event Hubs supports the Apache Kafka protocol.
  - Azure Cosmos DB for PostgreSQL is on a retirement path; new deployments are blocked; use elastic clusters in Azure Database for PostgreSQL.
  - vCore-based Azure Cosmos DB for MongoDB was renamed Azure DocumentDB (with MongoDB compatibility); RU-based Cosmos DB for MongoDB remains separate.
  - Cosmos DB has five consistency levels; session is the default. Hierarchical partition keys: up to three levels, API for NoSQL only, new containers only.
  - Azure Database for MySQL and PostgreSQL single server are retired; flexible server is the current deployment option.
  - Blobs under a locked time-based retention policy can still have their access tier changed (e.g. to Archive).
  - Cross Region Restore from a GRS Backup vault for vaulted blob backups.
- Cosmos DB: whether service-managed failover and multi-region writes can be on together; the 99.999% SLA.
- Whether the SQL MI link is the only online path to Business Critical.
- Batch low-priority to Spot transition; Redis "no new caches" date.
- Run each real-Azure lab once and record the result.

## 8. Limitations

AI-authored and AI-reviewed; Azure changes often (facts as of 1 Dec 2026); labs not executed; the repository is
public, so mock questions can be read on GitHub; progress tracking needs the local backend.
