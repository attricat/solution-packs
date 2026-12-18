# MRO

Physical assets and locations, manually assigned maintenance work, inspections and recorded spare-part usage. Completion records operational facts—not immutable or regulated approval.

| | |
| --- | --- |
| Status | Implemented, qualified and merged to `main` (merge `7601175`), including the PDF file-policy fix `806bc68` requalified on a fresh disposable instance; no immutable release published |
| Sources | [`packs/mro/`](mro/) |
| Domain issue | [attricat#301](https://github.com/attricat/attricat/issues/301) |
| Pack identity | `attricat.mro` 0.1.0; suggested prefix `mro` |
| Core alignment | Aligned with Core `d1b5816` (YAML definitions); pack resources are YAML. Inspects, plans and applies with sample data on a fresh local `d1b5816` server; every post-apply check passes and every reused blueprint matches. Archive SHA-256 `b1b29af5fee3ad5afb29242a504f0613901787f37a27dc0f8c6e81f2e3f27fed` |
| Archive SHA-256 | `bc2a4530aa9c74f3ccd5858e4b09aff30e3990c69224aa5f36b50233a6e4b052` (after the PDF fix) |

## Delivered model

| Blueprint | Records and links |
| --- | --- |
| Location | Normalized identifier/name and a single-parent physical Location tree |
| Asset | Normalized identifier, serial/model, operational state, technical files, Location and optional parent Asset |
| Maintenance Plan | Normalized identifier, instructions, real user/team responsibility, Asset and optional operational Spare Parts |
| Work Order | Normalized identifier, instructions, real assignment, due/start/completion dates, priority/state, completion/cancellation facts, Asset and optional Plan |
| Inspection | Normalized identifier, date, real inspector, outcome, findings/files, Asset and optional Order/Spare Parts |
| Spare Part | Normalized operational reference, name, description and unit; no stock or catalog-fitment guarantee |
| Part Usage | Positive quantity, matching unit, date/notes, Work Order and Spare Part; not an inventory transaction |

Seven native layouts provide incoming children and maintenance history. Six normalized identities and two default-context acyclic, single-parent trees are enforced, including concurrent and alternate writes. Order/Plan and Inspection/Order assets must agree. Completion cannot precede start. Quantities are positive, up to 1,000,000; fractional values are allowed. Units are `each`, `kg`, `litre`, `metre`, without conversion.

Active plans require responsibility. Starting/completing work requires assignment and a start date; completing/cancelling requires the respective facts. Initial states cannot be bypassed. Completed/Cancelled/Retired states have no outgoing edges, but other facts and native files remain editable. Inspection may follow completion; Pass/Fail/Inconclusive are outcomes, not approvals. Assignment confers no permission or continuing-membership guarantee.

Five enabled manual/hourly UTC warnings cover overdue unfinished orders, two asset-scope drift cases, usage-unit drift and non-Pass inspections. They neither rewrite dependent history nor create work. Six literal shared queues cover Open, In Progress, My work (caller/current teams), Completed, Failed and Inconclusive inspections. Moving-date overdue work is a rule, not a stale saved filter.

Eight explicitly optional fictional records and one harmless technical text contain no real user/team IDs. Native technical/completion/evidence files permit PDF/TXT/PNG/JPG/JPEG/WebP, subject to a 16 MiB per-file and any lower host limit. English labels qualify ambiguous MRO terms and supply plurals; status filters and JSON retain stable codes.

## Qualification

- 24 offline tests and byte-identical rebuild; reviewed immutable plan and successful final-artifact apply.
- Unfiltered 12 business + 10 additional host groups, including ordinary-editor end-to-end execution, membership/deletion, append/history, batch rollback, isolated migration-target checks and file/read authorization.
- 11 installation groups covering clean/exact/incompatible maps, conflicts, navigation/lexicon preservation, concurrent/disconnected retries, stale plans, permanent sample reservations and preservation of later business edits.
- Separate domain-identical unpublished storage-fault fixture: 503 interrupted 23/28 steps; the same application completed 28/28 without rewriting prior steps or sample timestamps. Normal storage restored.
- 14/14 setup checks, composed English coverage 290/290, six actual saved-view queries, all five scheduled rules completed, native principal/status save and ten inspected light/dark screenshots including English fallback in a Polish shell.

API `77ccaf17`, CLI `cc46767f`; final web evidence uses `cdf6a82f` from supporting generic [Core date-label PR #382](https://github.com/attricat/attricat/pull/382). That PR keeps empty date labels above native browser segments and has passing web, Rust and release-path CI; it was later merged into Core `main`.

See the pack's [validation record](mro/docs/validation.md), [model](mro/docs/domain-model.md) and [walkthrough](mro/docs/walkthrough.md).

## Composition and boundaries

Historical manual-only workarounds are replaced by shipped comparison, linked-check, uniqueness, hierarchy, assignment, rule/search, sample-file and lexicon contracts; see [Core dependencies](core-dependencies.md). Optional controlled completion, record locks and cross-record completion gates were deliberately not adopted.

This standalone physical/operational model does not silently reuse DAM assets, Quality inspections, warehouse locations, Engineering Document Control or the Parts catalog. No prerequisites, automatic installation, extension grants, recurring/meter-triggered orders, notifications, mobile/offline client, stock/purchasing/accounting, fitment engine, regulated signatures, retention, immutable snapshots, external connectors, upgrades or continuing ownership controller are installed. Any future shared composition requires an explicit compatible model and separate proposal.

## PDF file-policy fix

The originally qualified archive declared a `document` MIME group, which Core never matches, so PDF evidence uploads were refused with 415. The fix names `application/pdf`. The fixed archive was requalified on a fresh disposable instance on merged Core `45cb18a3`: all host suites unfiltered, a new real PDF/text/image upload regression suite and all setup checks passed, and the storage-failure recovery was repeated (23/28 → 28/28). Scheduled rule runs were not repeated because the hosts were stopped first; rule definitions did not change. See the pack's `docs/evidence/requalification.json`.
