# Parts compatibility

Which parts fit which equipment: manufacturer parts and specifications,
fitment assertions, and directional substitutes, each reviewed against
evidence.

| | |
| --- | --- |
| Status | Implemented, qualified and merged to `main` (merge `fdf43f1`); no immutable release published |
| Sources | [`packs/parts-compatibility/`](parts-compatibility/) |
| Domain issue | [attricat#300](https://github.com/attricat/attricat/issues/300) |
| Pack ID/version | `attricat.parts-compatibility` 0.1.0 |
| Core alignment | Aligned with Core `d1b5816` (YAML definitions); pack resources are YAML. Inspects, plans and applies with sample data on a fresh local `d1b5816` server; every post-apply check passes and every reused blueprint matches. Archive SHA-256 `1560b28c14750dc4a228746a436bf6086803ff945cee128f5bcb9be01fbe6d6c` |

The PR implements the initial scope with applicable shipped controls. Its
capability matrix and qualification scripts record actual host behavior.
Native conditional status controls require
[Core PR #378](https://github.com/attricat/attricat/pull/378).

## Initial blueprints

| Blueprint | Records | Links to |
| --- | --- | --- |
| Manufacturer | Name, reference, description | — |
| Part | Manufacturer part number, name, description, lifecycle | Manufacturer |
| Part Specification | Specification code, typed value, unit, evidence | Part |
| Equipment Model | Model identifier, name | Manufacturer |
| Application | Use of a model: position, variant, operating qualifiers | Equipment Model |
| Fitment | Qualification status, scope, evidence, review date | Part, Application |
| Substitute | Relation kind, status, qualifiers, evidence | Original Part, candidate Part, Application |

A substitute A → B means B may replace A in the recorded scope only; it is
never automatically reciprocal or transitive. Validation is not a safety
guarantee.

## Delivered for review

- Seven native blueprints, normalized unique keys, exclusive numeric/text
  specifications, linked ownership/model/scope checks and self-replacement rejection.
- Permissioned validation, local content approvals, locked reviewed fields and
  status-only withdrawal before correction. Cross references cannot validate.
- Enabled direct-reference workflow flags affected assertions and voids approvals
  after watched source changes, including scalar append and history restore.
  It is bounded/asynchronous, never a transitive compatibility algorithm.
- Three findings rules and review searches, complete English labels, eighteen
  fictional opt-in records; no extension required.
- 17 offline tests, 12 real-host groups, installation mapping/conflict/retry
  tests, 14/14 setup checks and light/dark browser qualification.
- Manufacturer/Part are canonical standalone resources for downstream exact reuse.
  New/unlinked/deleted evidence still requires manual impact review; workflow
  writes do not cascade and approvals do not snapshot live linked contents.

## Core dependencies

The plan was written on 2026-10-02, when these Core capabilities were still
open. All of them were completed in `attricat/attricat` between 2026-10-03 and
2026-10-05 (see [Core dependencies](core-dependencies.md)), so the manual
workarounds in the original plan have been replaced by applicable delivered
contracts, with remaining bounded automation limitations documented explicitly.

| Capability | Core issues |
| --- | --- |
| Reject a part substituting for itself | [attricat#335](https://github.com/attricat/attricat/issues/335) (on [attricat#347](https://github.com/attricat/attricat/issues/347), [attricat#348](https://github.com/attricat/attricat/issues/348)) |
| Check linked scope and status consistency | [attricat#336](https://github.com/attricat/attricat/issues/336) |
| Gate validation on supporting fitments | [attricat#337](https://github.com/attricat/attricat/issues/337) |
| Unique part numbers and specification codes | [attricat#338](https://github.com/attricat/attricat/issues/338) |
| Lock validated assertions; reviewer-only transitions | [attricat#341](https://github.com/attricat/attricat/issues/341), [attricat#342](https://github.com/attricat/attricat/issues/342), [attricat#343](https://github.com/attricat/attricat/issues/343) |
| Re-review assertions after technical changes | [attricat#349](https://github.com/attricat/attricat/issues/349), [attricat#350](https://github.com/attricat/attricat/issues/350) |
| Seed rules and review queues | [attricat#351](https://github.com/attricat/attricat/issues/351), [attricat#352](https://github.com/attricat/attricat/issues/352) |
| Share Part definitions with MRO, PIM, or Supplier packs | [attricat#353](https://github.com/attricat/attricat/issues/353) |
| Translated status labels | [attricat#358](https://github.com/attricat/attricat/issues/358) |

## Out of scope

Bulk supplier imports, external connectors, inventory, safety certification,
and pack upgrades.
