# Azure sandbox labs: implementation progress

This is the living record of the interactive lab platform. Update it whenever a phase moves, a design decision
changes, or a lab is added. Rule-by-rule documentation checks are in
[sandbox-verification.md](sandbox-verification.md).

Last updated: 30 November 2026

## Where it lives

| Part | Location | Notes |
|---|---|---|
| Engine (no lesson content) | `frontend/src/sandbox/engine/` | Resource catalogue, RBAC with data plane, locks, Policy, Resource Manager pipeline, evaluators, lab setup, browser storage |
| Terminal | `frontend/src/sandbox/terminal/` | Simulated `az` and Azure PowerShell over the same engine calls as the portal |
| Lab format and grading | `frontend/src/sandbox/labs/schema.ts`, `validate.ts` | Versioned format (`schemaVersion: 1`); checks grade the configuration and behaviour, never clicks |
| Lab content | `curriculum/az-104/labs/*.json` | Next to lessons and questions, loaded by `services/curriculum.ts` like them |
| UI | `frontend/src/sandbox/ui/` | `/sandbox` (catalogue) and `/sandbox/lab/:id` (workspace); loaded as a separate chunk |
| Tests | `frontend/src/sandbox/**/*.test.ts(x)`, `backend/tests/test_api.py` | Engine, terminal, every lab, alternative solutions, UI |

## Design decisions (and why)

- **One content registry.** Labs are JSON in `curriculum/<exam>/labs/` and loaded by `services/curriculum.ts`, the
  same place lessons, questions and animations come from. Lessons don't list labs; each lab lists its `lessonIds` and
  `objectiveIds`, and the app derives the reverse links (`labsForLesson`, `labsForObjective`). One direction only, so
  there is nothing to keep in sync.
- **Engine independent of content.** Nothing in `src/sandbox/engine` or `src/sandbox/terminal` imports curriculum
  files. Lab files are data; a new lab needs a JSON file, not code.
- **One progress system.** Lab results are recorded through the existing `/api/attempts` endpoint with
  `mode: "lab"` and `question_id: "lab:<lab id>"`, one attempt per objective, correct only at 100%. They feed the same
  mastery, weak-area and review rules as questions. Guided mode isn't recorded (it is learning, not evidence).
  IndexedDB (`cva-sandbox`) only holds each lab's simulated environment and open session (mode, hints, exam timer),
  so a half-done lab survives a reload. It is not a progress record.
- **Cross-references.** Lab → lessons (`lessonIds`) → each lesson's animation; lab → objectives → practice questions
  (`/practice?scope=<skill>`); lesson → labs (derived, shown as "Practise it without a subscription").
- **No duplicate explanations.** Lab text explains only what the task proves and links to the lesson for the concept.
  When the content audit changes a fact, the lab's `explanation`/`wrapUp` is the only other place to check, and
  `labs.test.ts` fails if a lab's IDs stop matching the curriculum.
- **Behaviour over clicks.** Checks ask "does the request get through?", "can Ana restart the VM?", "is the account
  reachable from the internet?". Any design that meets the requirement passes; tests prove alternatives (assignment per
  VM, NIC-level NSG, manual DNS record, GZRS).
- **Honest limits.** Unsimulated services are listed in the portal as "Not simulated yet"; unknown commands say they
  aren't supported; flows that hit an unmodelled next hop are marked "not checked" instead of passing.
- **Separate URL.** `/sandbox` is its own section with its own engine (requested), linked from lessons and the sidebar.

## Ready for the content audit (next phase)

The audit of lesson language, examples, accuracy and questions can include labs without changing the architecture:

- Lab wording is plain JSON beside lessons, so the same review can read and edit it.
- Facts the engine enforces are listed with their source in `sandbox-verification.md`; a corrected fact means one
  change in the engine plus its test, and every lab using it is re-proved by `labs.test.ts`.
- IDs are validated by tests, so renaming or splitting lessons and objectives can't leave a lab pointing nowhere.
- Question-bank growth needs no lab change: labs link to questions through objectives.
- Readiness assessment can use lab evidence immediately, because it is stored as attempts per objective.

## Phases

| Phase | Status | Notes |
|---|---|---|
| 1. Inspect repository, design shared architecture | Done | Reuses `simulations/nsg.ts`, `subnet.ts`, `rbac.ts` (operation matching), `RichText`, progress API |
| 2. Resource engine, portal shell, validation | Done | 12 resource types; RBAC (Actions/DataActions), locks, Policy (4 built-ins), dependencies, activity log |
| 3. 10 pilot labs across 5 domains | Done | See the table below |
| 4. Test behaviours, validation, alternatives | Done | 61 sandbox engine/lab tests, 3 UI tests, 1 backend test |
| 5. Simulated CLI and PowerShell | Done (core set) | 40+ `az` command groups, 18 cmdlets; same state as the portal |
| 6. Expand to the full catalogue (~100 labs) | Not started | Only after the pilot is reviewed. Needs more resource types first (see backlog) |
| 7. Integrated troubleshooting and exam challenges | Partly | 2 troubleshooting labs; every lab has an exam mode. Target: 10+ multi-service troubleshooting labs |
| 8. Mastery and lesson integration | Done (first pass) | Attempts with mode `lab`; lesson pages link to labs; labs link to lessons and questions |
| 9. Review, accessibility and browser testing | Partly | Checked in the browser at desktop and 375px phone width; keyboard-usable forms; full accessibility audit still to do |

## Pilot labs

| Lab | Domain | Kind | Objectives | Proven by test |
|---|---|---|---|---|
| rbac-ops-team | Identity and governance | Build | 1.2.1, 1.2.2, 1.2.3 | Reference solution 100%; per-VM alternative; Contributor rejected |
| governance-guardrails | Identity and governance | Build | 1.3.1, 1.3.2, 1.3.4 | Reference solution 100% |
| tshoot-storage-team | Identity and governance | Troubleshoot | 1.2.3, 1.3.2, 2.2.1 | Reference solution 100% |
| storage-private-endpoint | Storage | Build | 4.2.5, 2.1.1, 4.3.1 | 100%; manual A record alternative; "no DNS" explained |
| storage-secure-account | Storage | Build | 2.2.1, 2.2.2, 2.3.7 | 100%; GZRS accepted, GRS rejected |
| vm-zones | Compute | Build | 3.2.1, 3.2.4, 3.2.6 | 100%; size policy denial |
| vmss-autoscale | Compute | Build | 3.2.7 | 100% |
| nsg-web-tier | Networking | Build | 4.2.1, 4.2.2, 4.1.3 | 100%; NIC-level NSG alternative |
| tshoot-hub-spoke | Networking | Troubleshoot | 4.1.2, 4.1.4, 4.1.5 | 100%; direct spoke peering rejected |
| monitor-backup | Monitoring and recovery | Build | 5.1.2, 5.2.1, 5.2.3 | 100% |

## Backlog before expanding

- Resource types still missing for full coverage: load balancer, Application Gateway (out of AZ-104 scope; skip),
  App Service (plans, slots, networking), container registry/instances/apps, Backup vault (DataProtection), alerts and
  action groups, Bastion, VPN gateway (as a next hop), DNS public zones, management group creation, Entra user/group
  creation and dynamic membership, SAS and stored access policies, file shares, object replication, VM disks.
- Return-path routing (asymmetric routing) isn't modelled; traces check the forward path.
- Real-Azure lab execution status: none of the pilot labs' real-Azure steps have been run by us in a subscription yet.
- Accessibility: run an automated audit (axe) and a screen-reader pass over the workspace.
