# Domain model and decisions

| Blueprint | Identity and relationships |
| --- | --- |
| Manufacturer | Unique manufacturer_code; name/description |
| Part | Unique (manufacturer, part_number), required Manufacturer; active/discontinued lifecycle |
| Part Specification | Unique (part, specification_code); numeric value plus unit XOR text value without unit; evidence reference |
| Equipment Model | Unique (manufacturer, model_code), required Manufacturer |
| Equipment Application | Unique application_code; Equipment Model, position, variant and operating qualifiers |
| Fitment | Unique fitment_code and (part, application, qualifiers); required Part/Application/Equipment Model, reviewed specifications and evidence |
| Substitute | Unique assertion_code; directional original/candidate parts, relation kind, optional scope while drafting, supporting candidate Fitment; scoped duplicate key |

Application is an equipment use, not an asset or an Attricat context. All
technical values are default-context editable. Required relationships combine
minimum-item validation with cardinality one. Business keys use Core's trimmed,
whitespace-collapsed, case-insensitive normalization; concurrent duplicates are
rejected transactionally. Units are explicit strings: there is no automatic
conversion or inference from equal dimensions.

## Scope and review

A → B states that **B replaces A**, only in the recorded application and
qualifiers. There is no reverse or transitive inference. Cross references are
unverified discovery assertions and cannot enter validated substitution state.

Fitment and Substitute use initial `unverified`, then `validated`, `rejected`
or `withdrawn`. Validated → withdrawn is an authorized status-only correction
step; rejected/withdrawn → unverified permits another review. No direct validated
creation or clearing. Validation/withdrawal/rejection require `records.publish`;
all status updates need current `expected_updated_at`.

Validation requires evidence reference/summary, review date, qualifiers, reviewed
specifications and a cleared review flag. Parts must be active. A replacement
also requires a validated candidate fitment with the same candidate/application.
Self-replacement is forbidden. Application/model and specification/part links
are checked on every save, not only in the UI. Numeric/text specification forms
are mutually exclusive. Incoming lists explicitly show **all** assertions;
only the seeded validated-replacements search asserts validation and clear
review flag, and neither asserts safety certification.

Validated business fields are locked and a local content-bound approval is
recorded. The boolean `compatibility_review_required` is deliberately excluded
from the lock but included in approval coverage: an automatic true value voids
the approval and returns the record to unverified. Withdraw first, then return
to unverified and edit in a separate save for manual correction. Deletion while
validated is blocked. Approvals hash local content and relationship IDs, **not
an immutable snapshot of linked technical records**.

## Direct dependency model

The `compatibility_` prefix on assertion relationship codes is intentional:
workflows target relationship codes across the workspace, so they must not
write a review flag to arbitrary MRO or supplier records with a generic `part`
relationship. Fields cover part/original/candidate, application, equipment,
reviewed specifications and the supporting candidate fitment. Each assertion
links the actual specification records it reviewed. Equipment is explicit and
checked against the application so it can be watched without a second hop.

The workflow writes only the review flag on direct dependents, at most 100 per
relationship action. Source changes and affected-record writes are not atomic.
Workflow-generated changes do not cascade; therefore substitutes link their
reviewed specifications directly as well as the supporting fitment. Adding an
unlinked specification, deleting evidence or changing an unlisted dependency
still needs manual impact review. See the exact limits in capabilities.md.

## Composition

Standalone; no prerequisite packs. Manufacturer and Part are canonical 0.1.0
shared definitions for MRO/Supplier integration. They contain no assertion-only
incoming views. A dependent pack ships exact copies, includes Manufacturer when
reusing Part, and declares explicit reuse from an already-applied
`attricat.parts-compatibility` in `>=0.1.0, <0.2.0`. Never silently change those
masters or substitute semantically similar schemas for exact compatibility.

Stewardship is an authoring agreement, not continuing workspace ownership.
Existing definitions can also be mapped explicitly when exact. No automatic
prerequisite install, inventory controller, upgrade or drift repair. An
administrator can undo the installation.
