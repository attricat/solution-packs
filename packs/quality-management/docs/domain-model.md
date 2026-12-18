# Quality Management model

This pack records one numeric characteristic per specification revision. It is not a quality certification, laboratory system or formal approval process.

## Shared definitions

The five quality blueprints reuse six **unchanged** PLM definitions: Product, Product Revision, BOM, BOM Item, Material and Supplier. Product Revision's existing incoming views require that dependency closure; BOM, BOM Item and Material remain prerequisite concepts, not new quality workflows. `shared-blueprints.json` records canonical source hashes.

Install and qualify a compatible `attricat.plm` prerequisite first (`>=0.1.0, <0.2.0`). Prerequisite mappings are host-authoritative; equality of version labels alone is insufficient. Planning this archive does not install prerequisites; the web install adds a missing PLM pack first. The pack does not introduce competing masters. It does not modify PLM lifecycle policies or require a Product Revision to be released. Shared-definition stewardship is not continuing ownership of workspace records.

## Owned records

| Record             | Identity and purpose                                                                                                                                                        |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Specification      | Unique specification code/revision-label pair; one Product Revision, method, unit and inclusive numeric limits. A business revision is a record, not a blueprint revision. |
| Quality inspection | Unique inspection code; one specification, Product Revision and Supplier, lot/object reference, inspection date and real inspector principal.                               |
| Test result        | Unique result code; one inspection and its specification, optional draft measurement, explicit outcome, copied specification fields and recorded evidence.                  |
| Nonconformance     | Unique code; one inspection and matching Product Revision/Supplier; up to 200 failed results from that inspection, severity, description, reviewer and disposition.         |
| Corrective action  | Unique action code; one nonconformance, responsible/reviewer principals, opening/due/closure dates, root cause, action taken and closure evidence.                          |

Native family uniqueness uses the host's default text normalization, including Unicode normalization, trimming, whitespace normalization and lowercasing. Lowercasing is not Unicode case-folding. Operational facts and relationships are default-context-only. There are no new contexts, workflows, extensions or declared file attributes.

Required single-target relationships and checks establish scope at each write. Incoming lists expose results/nonconformances on inspections, inspections/results on specifications, and actions on nonconformances; no stored reverse links are maintained. Shared master views remain unchanged.

## Lifecycle and authority

- **Specification:** Draft → Active → Superseded. Activation and supersession require `records.publish`. Active/Superseded content is locked. Correct a fixed specification by creating another business revision, not by silently editing history. Supersession does not move existing inspections to a new revision.
- **Inspection:** Planned → In Progress → Completed. Starting requires an inspector and an Active specification. In Progress locks identity, scope, lot and inspection date. Completion requires at least one result, every result Recorded, completion date and review notes, and `records.publish`. A publisher may correct Completed → In Progress; replanning requires recorded results to be returned to Draft and reviewed nonconformances to Open.
- **Test result:** Draft → Recorded. Recording requires the exact copied specification code, revision, method, unit and limits, plus evidence. Pass/Fail needs a measurement; Inconclusive needs an explanation. The inspection must be In Progress; its fixed specification may since have become Superseded. Recorded content locks. A publisher can return it to Draft only after linked reviewed/resolved nonconformances are returned to Open and the completed inspection is reopened.
- **Nonconformance:** Open → Under Review → Resolved. Review needs a reviewer and Recorded failed results. Resolution requires disposition, notes, no unfinished related action, and `records.publish`; resolved content locks. A publisher may return review to Open or reopen a resolved record.
- **Corrective action:** Open → In Progress → Ready for Review → Closed. Work requires a responsible principal; submission requires reviewer, root cause, action taken and closure evidence. Closure additionally needs a closure date and `records.publish`. Closed content locks; a publisher can return review to In Progress or reopen a closed action. Reopen its resolved nonconformance first.

These are explicit initial/progression/correction edges: creation cannot skip to final states and required statuses cannot be cleared. Native optimistic preconditions protect status changes. Leaving a locked status is a **pure status change**; edit content in a subsequent save. Native locks also cover alternate writes, history restoration, reusable attachments, files, migration and deletion. Comments are not required structured evidence.

`records.publish` is an existing generic permission used to authorize selected edges. It does not publish a record, create an approval digest or certify content. Named reviewers are routing information, not exclusive authorizers; there is no required second actor or electronic signature. User/team assignment neither grants permissions nor sends notifications, and does not promise continuing membership.

## Numeric and temporal policy

Lower ≤ upper; Pass is within both inclusive limits; Fail is strictly below or above them. The pack validates the recorded outcome; it does not calculate or populate it. Measurements and limits are bounded to ±1,000,000,000,000. There is no rounding, tolerance expansion, unit conversion, calibration validation or measurement-uncertainty model. Snapshot strings must match the selected specification exactly.

Inspection completion cannot precede inspection date; action due/closure dates cannot precede opening. Completion and closure transitions reject future recorded dates. These are human-supplied business dates, not trusted timestamps. Draft result snapshots may be incomplete; Recorded requires the complete snapshot and outcome-specific evidence.

## Consistency boundary

Each save validates that record and its bounded declared linked predicates. Saves are separate transactions, not one atomic business process. No controller propagates corrections, moves links, generates actions or repairs dependent records. Direct incoming checks are bounded by Core's supported evaluation limits and fail rather than pretending an incomplete scan is authoritative.

Locks and permissioned correction paths reduce accidental drift but are not immutable certification. Privileged configuration changes, dependent changes or deletion of unlocked records can still require review. Seven warning rules provide manual/hourly findings for overdue actions, inspection scope/result state, result traceability, nonconformance evidence, resolved-action consistency and failed results. Findings do not change status or replace enforcing write checks.
