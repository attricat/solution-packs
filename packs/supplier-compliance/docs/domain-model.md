# Domain model

| Record | Identity | Scope and purpose |
| --- | --- | --- |
| Supplier (PLM) | Supplier code | Canonical commercial party; never duplicate it in this pack |
| Facility | Facility code | One supplier, location description, active/inactive state |
| Requirement | Requirement code + revision label | Supplier/facility/subject scope, certificate/declaration/either evidence kind |
| Certificate | Evidence code | One requirement revision and scope; issuer, evidence type, dates, files |
| Declaration | Evidence code | Same bounded scope plus supplier's recorded statement |
| Assessment | Assessment code | Requirement, supplier, scope, selected evidence, finding, outcome, date, reviewer, rationale |

Keys use host trim/case-fold normalization and reject concurrent duplicates.
Required strings cannot be blank. One evidence assertion covers **one**
requirement revision and **one** supplier/facility/subject scope. The `requirements`
relationship has cardinality one despite its technical code. A file can support
several separate assertions; a broad certificate is not automatically evidence
for every subsidiary, facility, product or revision.

Facility must belong to the selected supplier. Subject is exactly one of the
canonical PLM Product, Product Revision or Material, or Parts Part. Subject scope
cannot also name a facility; supplier scope names neither. Empty unselected
relationship fields are allowed. Evidence and assessment scope, supplier,
facility/subject and requirement revision must match exactly. Requirement kind
must accept the selected certificate/declaration kind. Subjects describe claims;
this is not a supplier procurement authorization model.

## State and date semantics

Evidence starts draft. Activation requires an actual file and validity covering
the current host date; date ranges must always be ordered. Active evidence has
an all-content local approval, all-content lock and a 365-day file retention
policy. Active → withdrawn/superseded locks the retained record; active → draft
is an authorized, status-only correction. Never combine unlock and fact edits.
Dates and statuses are plain recorded evidence, not verified external truth.

Assessments start draft, then enter in_review. Finalization needs publication
permission, a different actor from submission, an active requirement, assigned
member/team, explicit review date, rationale, scope, outcome and acknowledged
review flag. The reviewer field assigns responsibility; the actual approving
actor is recorded separately in Core's audit/approval history.

- `current`: selected evidence must be active, file-backed and valid **on the
  assessment date**. This is not perpetual certification.
- `missing`: no certificate/declaration is selected; the missing obligation is
  explicit. Absence of an assessment cannot generate a finding.
- `expired` / `not_yet_valid`: at least one selected evidence record must have
  the corresponding date discrepancy. Mixed supporting evidence is permissible
  for a noncompliant review and is not considered wholly current.
- `compliant` outcome requires the current finding. Other final outcomes are
  noncompliant or not_applicable; pending and unchecked cannot finalize.

Finalized business fields lock. A local all-content approval covers selected
IDs and assessment facts, not an immutable traversal of their live contents.
Only the review flag remains writable to trigger approval invalidation. Human
correction returns to draft in a status-only step; then resubmit for independent
review. Data-quality findings remain informational, including on historical
noncompliant assessments; they do not rewrite the recorded outcome.

## Shared closure

All six PLM definitions plus Parts Manufacturer/Part are copied byte-for-byte
and declared as prerequisite reuse. Product Revision depends on the BOM graph,
so it is not safe to strip that dependency merely to reduce archive size.
Prerequisites must already be applied with compatible published definitions
before planning; the web install adds missing ones first.
The pack's navigation refers to these ordinary shared resources; it does not
claim ownership, duplicate them, or modify their source blueprints.
