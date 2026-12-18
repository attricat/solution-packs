# Model and release decisions

This implements the six-blueprint initial slice of repository issue #1. Schema
revisions version blueprints; Product Revision **records** version business
products. They are not interchangeable.

| Blueprint | Identity | Relationships / policy |
| --- | --- | --- |
| Product | product_code | Canonical name and description |
| Material | material_code | Canonical name and description |
| Supplier | supplier_code | Canonical name, description, active/inactive operational status |
| Product Revision | (product, revision_code) | Exactly one Product; target/assessed cost, currency, change summary, optional member/team reviewer |
| BOM | bom_code | Exactly one Product Revision; target cardinality one enforces one BOM per revision; currency matches revision |
| BOM Item | (bom, line_number) | Exactly one BOM and Material; optional Supplier while drafting; quantity, unit, waste, cost, copied material/supplier codes and names |

Codes are trimmed, whitespace-collapsed and case-insensitive under Core's
workspace-scoped unique keys. All identity operands are required. Relationships
are required arrays with a minimum of one as well as cardinality one.
Structural facts edit only in the default context. Currency is USD, EUR or GBP;
line unit_cost is in its BOM's currency, target/assessed cost in the revision's.
Amounts are nonnegative Core numbers, not a decimal-accounting calculation.
Quantities must be positive, line numbers positive integers, waste 0–100
(default zero); units are each, kg, m, m2 and l. No conversion, summation or
rounding is performed. An assessed cost above target produces a finding, not a
hard commercial-policy veto.

## Controlled records

Revision: initial DRAFT → REVIEW → RELEASED → SUPERSEDED; REVIEW → DRAFT returns
for editing. RELEASED → DRAFT is an authorized correction. SUPERSEDED is terminal
and locked. No initial release, clearing, or multi-edge traversal in one save.

Lines and BOMs: initial DRAFT → RELEASED, with an authorized correction back to
DRAFT. All release/correction/supersede edges require `records.publish`.
The revision's reviewer must differ from the latest submitter (`separate_from`);
its optional assignment is membership-validated responsibility, **not authority**
or a requirement that the actor equal the assigned person.

Line release requires supplier/cost and copied material/supplier codes and names
that match the current linked masters. BOM release requires at least one line
and no unreleased lines. Revision release requires target cost, currency and
exactly one released BOM. Native incoming lists expose revision → BOM → lines;
shared master views deliberately do not depend on PLM-only blueprints. Use
Explore's Product relationship filter to find revisions of a product.

Released line, BOM and revision content is locked and has a local content-bound
approval. New draft lines cannot join a released BOM; new draft BOMs cannot
join a released/superseded revision. Existing released membership cannot be
changed or deleted while locked. Correction is top-down: unlock revision, BOM,
then lines, as separate status-only operations. Child correction conditions
require its parent to be draft. Final edits can accompany entry into release,
never exit from a lock. Every status-targeting update needs the last observed
`expected_updated_at`.

Approvals cover the local record and copied scalar snapshot, **not the future
contents of linked master records**. Masters remain live and editable. Changing
a material name does not rewrite historical line snapshots. Business copying is
manual; new revisions receive their own BOM and line records. Native batches
provide all-or-nothing release, not an automatic clone UI or graph calculation.
The bounded predicate engine allows at most 1000 incoming records; atomic
batches permit at most 50 operations/1000 values. Larger releases require
separate reviewed saves and must not be described as atomic.

## Composition

This seed has no prerequisites. Its Product, Material and Supplier definitions
are canonical 0.1.0 shared resources. Downstream packs ship exact copies and
use explicit prerequisite reuse of `attricat.plm` in range `>=0.1.0, <0.2.0`.
Shared masters deliberately have no incoming views referring to PLM objects,
so reusing a master does not require duplicating the whole PLM model. A pack
that needs domain-specific enrichment links another record to the master;
it must not silently change the exact shared schema or create another master.

Authoring stewardship does not imply ongoing workspace ownership. Existing
published exact definitions may also be explicitly mapped at initial planning.
Missing or incompatible prerequisite applications block the plan; only the web
install adds a missing PLM pack first. Applied resources remain ordinary
workspace data. No resource upgrades, reconciliation, graph migration or
automatic adoption.
