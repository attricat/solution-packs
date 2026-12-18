# PLM

Product lifecycle management foundation: business revisions of a product, each
with its own bill of materials and costed lines.

| | |
| --- | --- |
| Status | Implemented, qualified and merged to `main` (merge `231c9d7`); no immutable release published |
| Sources | [`packs/plm/`](plm/) |
| Domain issue | [attricat#298](https://github.com/attricat/attricat/issues/298) |
| Pack ID/version | `attricat.plm` 0.1.0 |
| Core alignment | Aligned with Core `d1b5816` (YAML definitions); pack resources are YAML. Inspects, plans and applies with sample data on a fresh local `d1b5816` server; every post-apply check passes and every reused blueprint matches. Archive SHA-256 `5060bb1e41d4319b24f41db0d6d404e372c0af62c99d8f5e451e541af8c16264` |

The implementation delivers the initial six-blueprint scope and applicable
shipped controls. Full decisions and reproducible qualification are in the
pack PR. Native conditional status UI requires
[Core PR #378](https://github.com/attricat/attricat/pull/378), discovered during
real-browser acceptance; server enforcement already works.

## Initial blueprints

| Blueprint | Records | Links to |
| --- | --- | --- |
| Product | Product code, name, description | — |
| Product Revision | Revision code, revision state, target cost, currency, change summary | Product |
| Material | Material code, name, description | — |
| Supplier | Supplier code, name, description | — |
| BOM | BOM code, currency, description | Product Revision (one BOM per revision initially) |
| BOM Item | Line number, quantity, unit, waste %, unit cost, snapshot of release-relevant values | BOM, Material; optional Supplier while drafting |

Product revisions are business entities, not blueprint revisions. Follow-on
scope from the domain issue: Variant, Collection, Season, Component,
Specification, Sample, revision-linked files, sourcing, and calculations.
Local content approvals are included in the initial controlled-release slice.

## Delivered for review

- Six native blueprints, Explore navigation, complete English lexicon, three
  enabled findings rules and three shared review queues.
- Unique business keys, one BOM per revision, linked currency checks and copied
  material/supplier snapshot checks. Positive quantities and bounded waste.
- Revision Draft → Review → Released → Superseded, independent release actor,
  publication permission, nonempty released children, content-bound approvals,
  local locks and explicit top-down status-only corrections.
- Ordered entity batches make bounded graph release atomic. Released membership
  cannot be edited/deleted; new draft children cannot enter released parents.
- Eleven opt-in fictional records; native light/dark views, full host inspection
  and application, nine runtime test groups, mapping/collision/stale/retry and
  caller-disconnect/concurrent application tests. No extension required.
- Product, Material and Supplier are canonical definitions for exact downstream
  prerequisite reuse; no PLM-specific incoming-view dependency in those masters.

## Core dependencies

The plan was written on 2026-10-02, when these Core capabilities were still
open. All of them were completed in `attricat/attricat` between 2026-10-03 and
2026-10-05 (see [Core dependencies](core-dependencies.md)), so the manual
workarounds in the original plan have been replaced by the applicable delivered
contracts. The pack's capability matrix distinguishes implemented controls from
explicit follow-on scope.

| Capability | Core issues |
| --- | --- |
| Compare fields and check linked currency, supplier, and material consistency | [attricat#335](https://github.com/attricat/attricat/issues/335), [attricat#336](https://github.com/attricat/attricat/issues/336) (on [attricat#347](https://github.com/attricat/attricat/issues/347), [attricat#348](https://github.com/attricat/attricat/issues/348)) |
| Gate Released on a non-empty, ready BOM | [attricat#337](https://github.com/attricat/attricat/issues/337) |
| Unique codes, `(product, revision_code)`, `(bom, line_number)` | [attricat#338](https://github.com/attricat/attricat/issues/338) |
| Lock released revisions and BOMs; approver-only release | [attricat#341](https://github.com/attricat/attricat/issues/341), [attricat#342](https://github.com/attricat/attricat/issues/342), [attricat#343](https://github.com/attricat/attricat/issues/343) |
| Release and supersede atomically | [attricat#344](https://github.com/attricat/attricat/issues/344) |
| Seed rules, workflows, and review queues | [attricat#351](https://github.com/attricat/attricat/issues/351), [attricat#352](https://github.com/attricat/attricat/issues/352) |
| Reuse Supplier, Material, or Product from other packs | [attricat#353](https://github.com/attricat/attricat/issues/353) |
| Translated status labels | [attricat#358](https://github.com/attricat/attricat/issues/358) |

Computed BOM cost rollups and guided graph copying remain follow-on scope.
Graph controls cover the declared bounded model and local snapshots, not a
digest of arbitrary live linked-master contents or an unbounded atomic batch.

## Out of scope

Pack upgrades, migrations, compliant release guarantees, and channel
publication.
