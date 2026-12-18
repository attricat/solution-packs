# MRO domain model

All operational facts are default-context editable. Locations are physical records, not workspace contexts. Forward links are stored once; native incoming lists provide children and maintenance history.

| Blueprint        | Identity and required information                                                                                             | Relationships                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Location         | Normalized `location_code`, name                                                                                              | Optional single-parent `parent` Location tree                  |
| Asset            | Normalized `asset_code`, name, operational state; optional serial/model and technical files                                   | Required Location; optional single-parent `parent` Asset tree  |
| Maintenance Plan | Normalized `plan_code`, name, Markdown instructions, state; responsibility when Active                                        | Required Asset; optional referenced Spare Parts                |
| Work Order       | Normalized `order_code`, title, instructions, due date, priority, state; conditional execution/completion/cancellation fields | Required Asset; optional Maintenance Plan                      |
| Inspection       | Normalized `inspection_code`, date, inspector, outcome, Markdown findings; optional evidence                                  | Required Asset; optional Work Order and referenced Spare Parts |
| Spare Part       | Normalized `part_reference`, name, unit; optional description                                                                 | Incoming usage                                                 |
| Part Usage       | Positive quantity up to 1,000,000, unit, usage date; optional notes                                                           | Required Work Order and Spare Part                             |

Identifiers trim surrounding whitespace, collapse internal whitespace and lowercase text. Uniqueness is within the blueprint family, including its revisions, not across unrelated families. Serial numbers are descriptive, not a second unique identifier. Duplicate usage rows are not automatically deduplicated or treated as inventory transactions.

Units are `each`, `kg`, `litre`, `metre`. Quantities may be fractional. Usage unit must equal the linked part reference unit; there is no conversion, reservation, stock balance, availability check or fitment guarantee. Dates are calendar dates, not meter readings or elapsed-time accounting.

## Native lifecycle

- Asset: absent → Active; Active ↔ Out of Service; either → Retired.
- Plan: absent → Draft; Draft → Active/Retired; Active → Retired.
- Work Order: absent → Open; Open → In Progress/Cancelled; In Progress → Completed/Cancelled.
- Inspection: Pass, Fail or Inconclusive outcomes; no transition graph or approval semantics.

The stored codes are lowercase (`out_of_service`, `in_progress`, etc.). Initial edges are deliberate; imports cannot create a Completed order. Separate saves traverse separate edges. Status changes need the record's current `expected_updated_at`; missing and stale preconditions return 428 and 409.

Active plans require a responsible workspace user/team. In-progress and completed orders require an assignee and recorded start. Completed orders require completion date and nonblank summary; cancellation requires a reason. Inspection requires an inspector. There is no assignee-only authorization: ordinary `records.write` permits these operations, without `records.publish` or a second approver.

Principal validation applies to new/changed assignments. Deleted teams and inactive members can remain on historical records; these references do not certify current eligibility. The `@me` search token means the caller and their current teams, not a portable value to store as an assignment. Membership changes do not send notifications or rewrite work orders.

Terminal states have no outgoing edges, **not record locks**. Instructions, completion notes, dates, links and files remain editable subject to normal validation. There is no correction approval, content digest, retention hold, required-inspection completion gate or immutable historical snapshot. A post-completion inspection is explicitly supported.

## Live integrity and findings

Synchronous checks enforce:

1. Work Order's linked Plan refers to the same Asset.
2. Inspection's linked Work Order refers to the same Asset.
3. Completion is on/after start whenever both dates are recorded.
4. Usage unit agrees with its Spare Part.
5. Both parent relationships are single-parent and acyclic, including concurrent writes.

Required relationship arrays cannot be empty; target types and cardinality also apply. Native uniqueness, record checks and hierarchy checks apply on ordinary updates, append/history paths and Core's transactional write paths—not a separate MRO validator.

Checks validate the record being written. A later source change is not an atomic update of its incoming records. Five enabled hourly/manual warning rules report overdue unfinished orders, Plan/Order asset drift, Inspection/Order asset drift, usage-unit drift and non-Pass inspection outcomes. Source correction can resolve a finding; no rule silently rewrites history or creates new work. Direct links only: no transitive inference, cascading updates or recurring scheduling.

The six queues are Open, In Progress, My work (including team assignments), Completed, Failed inspections and Inconclusive inspections. They are literal native filters. The overdue rule—not a misleading static “overdue” saved search—evaluates today's UTC date. Completed and Cancelled orders are excluded from overdue findings.

## Files, terminology and composition

Technical, completion and evidence attachments use Core's native file controls and authorization. The blueprint permits PDF/TXT/PNG/JPG/JPEG/WebP with the exact `application/pdf` type and the `text` and `image` MIME families and at most 16 MiB per file; lower host limits still apply. No thumbnail attribute, rendition service, technical-document release policy or legal download restriction is claimed. The sample is a harmless fictional text, not an operating or safety instruction.

This model is standalone. Its operational Spare Part is **not** the Parts & Compatibility Part master; maintenance Inspection is not a Quality inspection protocol; physical Location is not a Warehouse inventory location model; an attachment is not Engineering Document Control. No shared-resource compatibility or prerequisite is inferred from a name. Future composition needs an explicitly agreed exact definition and bounded migration/integration proposal outside this seed.

The English lexicon qualifies `Asset|mro`, `Location|mro` and `Inspection|mro`. Blueprint plurals are deliberate, including “Part usage records”. Status labels resolve through the native lexicon; stored/filter/export values remain stable codes. English-only pack labels fall back when the shell language has no matching dictionary. Workspace-authored entries survive seed application; another seed can refresh the same pack-origin key/context/language/plural tuple. There is no continuing ownership controller.
