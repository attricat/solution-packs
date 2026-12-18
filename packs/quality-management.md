# Quality management

One numeric characteristic per specification revision, recorded inspections and test results, nonconformance review and corrective-action closure with evidence. Validation of recorded outcomes — not certification, calculation or regulated approval.

| | |
| --- | --- |
| Status | Implemented, qualified and merged to `main` (merge `081b4fb`); no immutable release published |
| Sources | [`packs/quality-management/`](quality-management/) |
| Domain issue | [attricat#306](https://github.com/attricat/attricat/issues/306) |
| Pack identity | `attricat.quality-management` 0.1.0; requires `attricat.plm` `>=0.1.0, <0.2.0` |
| Core alignment | Aligned with Core `d1b5816` (YAML definitions); pack resources are YAML. Inspects, plans and applies with sample data on a fresh local `d1b5816` server; every post-apply check passes and every reused blueprint matches. Archive SHA-256 `0890dff47d05eea7d923349a165e8c97765ed9c50684ef6a473fde5da5d23647` |
| Archive SHA-256 | `065b2b9646b5615db8fbcdb68b34ef7c0bda6edb230bbc15dd8b74198e6819d9` |

## Delivered model

| Blueprint | Records and links |
| --- | --- |
| Specification | Unique code/revision-label pair, method, unit, ordered bounded limits; one Product Revision |
| Inspection | Unique code, lot reference, date, real inspector, completion facts; one Specification, Product Revision and Supplier |
| Test Result | Unique code, measurement, outcome, evidence, exact copied specification snapshot; one Inspection and Specification |
| Nonconformance | Unique code, severity, description, reviewer, disposition; one Inspection, Product Revision and Supplier, up to 200 recorded failures from that inspection |
| Corrective Action | Unique code, responsible and reviewer principals, opening/due/closure dates, root cause, action taken, closure evidence; one Nonconformance |

The six PLM definitions (Product, Product Revision, BOM, BOM Item, Material, Supplier) are reused unchanged through host-authoritative prerequisite mapping; explicit overrides and missing or incompatible PLM installations block the plan.

Pass lies within both inclusive copied limits and Fail strictly outside; the pack validates, never calculates, outcomes. Starting an inspection needs an Active specification; completion needs every result Recorded; resolution needs every corrective action Closed. Active/Superseded specifications, Completed inspections, Recorded results, Resolved nonconformances and Closed actions are locked across all write paths. Activation, completion, resolution, closure and every correction edge require `entities.publish`; named reviewers route work but are not exclusive authorizers.

Outcome is a plain choice rather than a status control because the host forbids samples from setting status attributes and the required sample result is a Fail. Eight literal and principal queues include an unassigned-actions queue using the generic `is_set` filter ([attricat#384](https://github.com/attricat/attricat/pull/384)). Seven manual/hourly UTC warnings never change records. Eight opt-in fictional samples contain no principal IDs or files.

## Qualification

- 26 offline tests and byte-identical rebuild; CI artifact matches the qualified archive.
- Reviewed sample plan applied 37/37 on merged Core `45cb18a3` (API, CLI and web).
- Unfiltered 13 business + 9 additional host groups: identities and races, limits/snapshots/outcomes, scope, gates, locks across append/batch/history/deletion, permissioned and second-member decisions, teams, migration-target probe, drift findings, authorization.
- 14 installation groups including prerequisite-specific failures, collisions, stale plans, disconnect/concurrent retries, sample reservation and lexicon composition.
- 22/22 setup checks, composed English 335/335, walkthrough executed on samples, eight native saved-view queries, seven real scheduled runs, twelve inspected light/dark screenshots including English fallback in a Polish shell.
- Storage fault (all object-store GETs 503, positive control confirmed): a no-sample apply still completed; this file-less pack does not read storage during installation.

See the pack's [validation record](quality-management/docs/validation.md), [model](quality-management/docs/domain-model.md) and [walkthrough](quality-management/docs/walkthrough.md).

## Boundaries

No certification or compliance claim, laboratory integration, sampling engine, statistical trends, electronic signature, content-bound approval, retention guarantee, automatic cross-record orchestration or upgrades. Locks protect each record's own content, not an immutable snapshot of linked records; Draft-source drift is reported by findings.
