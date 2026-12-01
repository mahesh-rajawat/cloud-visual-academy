# Stage 9: independent review (1 December 2026)

Six reviewer agents that had not written the content checked every AZ-104 lesson, all 787 questions (practice,
case-study and reserved mock) and the 22 case studies against current Microsoft documentation. They only reported
problems, each with a documentation source. Five separate fixer agents then checked the evidence again and applied
the fixes. This is still an AI review: nothing here is human-verified.

## Findings

| Area | wrong-answer | factual-error | outdated | misleading | ambiguous | syntax | duplicate | check | Total |
|---|---|---|---|---|---|---|---|---|---|
| Identity and governance | 1 | 3 | 0 | 6 | 0 | 0 | 4 | 0 | 14 |
| Storage | 0 | 1 | 7 | 3 | 0 | 1 | 7 | 2 | 21 |
| Compute: templates and VMs | 0 | 0 | 0 | 5 | 0 | 0 | 6 | 1 | 12 |
| Compute: containers and App Service | 0 | 1 | 4 | 4 | 2 | 0 | 2 | 1 | 14 |
| Networking | 1 | 1 | 1 | 2 | 0 | 1 | 8 | 2 | 16 |
| Monitoring and backup | 0 | 2 | 1 | 4 | 1 | 1 | 4 | 1 | 14 |
| **All** | **2** | **8** | **13** | **24** | **3** | **3** | **31** | **7** | **91** |

All findings were applied except 5 rejected or blocked parts (each explained in the fixer notes; the blocked
text was then fixed by hand). Duplicates: the older question was kept and the newer one rewritten to test a different
point, so no question was deleted and every objective still has 6 or more practice questions.

## Most important corrections

- **App Service backups**: new custom backups can no longer include a linked database (MySQL/PostgreSQL removed
  November 2025, Azure SQL April 2026); existing ones keep it until 31 March 2028. Lessons and three questions taught
  the old way. Source: manage-backup.
- **Wrong answers fixed**: s7-d4-048 (Azure SQL Redirect needs ports 11000–11999, so the answer is No); s7-d1-014
  (B2B guests can't sign in to Windows VMs with Microsoft Entra ID; the case study now uses member users).
- **Private endpoint DNS**: on-premises DNS forwards the public zone (blob.core.windows.net) to Private Resolver,
  not the privatelink zone (x-129, net-21, lesson).
- **SSPR**: without password writeback, a synced user's reset is refused; it does not succeed 'in the cloud only'.
- **Azure Storage TLS**: only TLS 1.2 and 1.3 are accepted now.
- **Azure Files**: Microsoft Entra Kerberos supports cloud-only identities too (the earlier 'needs human review'
  item was wrong and is corrected).
- **Limits**: 1,000 routes per route table (was 400); Enhanced VM backup snapshots 17 days at 4-hourly and 22 days
  at 6-hourly; Advisor CPU setting is a filter with values 5/10/15/20%.
- **Code samples**: peering CLI order (hub with gateway transit first), `az storage account keys renew --key
  primary`, object replication policy on both accounts, PowerShell restore with `-TargetResourceGroupName`.
- **Others**: Floating IP (not HA ports) for SQL listeners; Container Apps internal ingress; version-5 VM sizes
  encrypt the temp disk; premium page blob accounts are LRS only; lifecycle deletes are free; default tier can be
  Cold; Backup reports include Policy adherence; storage Transactions has no Count aggregation.

## Still for a human expert

Resolved during this stage (no longer open): Entra Kerberos cloud-only support, Premium v3/v4 30 instances, daily
retention 7–9999 days, Backup reports tabs, the Virtual Network Manager "1,000 spokes" figure (removed), public IP
"non-zonal" wording, and the doc links of rewritten questions.

Open, because Microsoft's own pages disagree or a page couldn't be read:

1. **Azure Storage TLS**: the TLS page says only 1.2 and 1.3 are accepted, but still says an account with no minimum
   TLS setting accepts 1.0 or later. The lessons teach 1.2/1.3 only.
2. **App Service backup frequency**: the backup page says every 2 hours (12 a day); the limits table allows hourly
   (50 a day) on Premium and Isolated. The lesson keeps the backup page's figure.
3. **Ultra Disk from a snapshot**: the disk-types page says Ultra disks are always created empty; the snapshots page
   says snapshots can create them. The lesson no longer states either.
4. **Large file shares can't be turned off**: only the SDK reference says this; the concept pages call the setting
   legacy.
5. **s7-d4-036**: public IPs used by a NAT gateway have no ipConfiguration (schema suggests so; the Resource Graph
   sample page wasn't read).
6. From stage 4: "you pay for an App Service plan even with no apps"; the KQL example's deallocate operation name;
   the DNS lesson's statement that autoregistration creates no PTR records.
