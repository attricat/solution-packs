# Supplier & compliance

Supplier qualification per requirement and scope: suppliers and facilities,
certificates and declarations as dated evidence, and reviewer-recorded
assessments that map requirements to that evidence.

| | |
| --- | --- |
| Status | Implemented, qualified and merged to `main` (merge `95c906e`), including the PDF file-policy fix `f90c74b` requalified on a fresh disposable instance; no immutable release published |
| Archive SHA-256 | `548b490c8fd21495493b1ad7dc9fca3fdb1c5e91d2dd95f1146a55edcc7cab8f` (after the PDF fix) |
| Sources | [`packs/supplier-compliance/`](supplier-compliance/) |
| Domain issue | [attricat#304](https://github.com/attricat/attricat/issues/304) |
| Pack ID/version | `attricat.supplier-compliance` 0.1.0 |
| Core alignment | Aligned with Core `d1b5816` (YAML definitions); pack resources are YAML. Inspects, plans and applies with sample data on a fresh local `d1b5816` server; every post-apply check passes and every reused blueprint matches. Archive SHA-256 `c1a2a682df9d0ea03dee9948b1052d8af94b71e42a26600e080976aa491a6280` |

The initial slice now uses applicable shipped integrity/review contracts. Native
conditional-status controls require [Core PR #378](https://github.com/attricat/attricat/pull/378).
PLM and Parts must already be applied with exact compatible published definitions.

## Initial blueprints

| Blueprint | Records | Links to |
| --- | --- | --- |
| Supplier | Name, reference, description, operational status | — |
| Facility | Name, reference, location, operational status | Supplier |
| Certificate | Evidence reference, issuer, validity dates, state, supporting files | Supplier; exactly one requirement revision and supplier/facility/typed-subject scope |
| Declaration | Evidence reference, issuer, statement, validity dates, state, supporting files | Same as Certificate |
| Requirement | Reference, revision, description, scope, expected evidence, active or retired | — |
| Assessment | Scope, review state, date, outcome, evidence finding, rationale, reviewer | Requirement, Supplier; facility or subject by scope; selected evidence |

Qualification is recorded per requirement, scope, and review date, not as a
supplier-wide yes/no. Product, Material, and Part blueprints are not
duplicated; Supplier is coordinated with the PLM and Materials packs.

## Delivered for review

- Five local blueprints and eight exact prerequisite mappings: canonical Supplier
  and typed subjects, including their dependency closure. No duplicate masters.
- Normalized unique keys, ordered dates, linked supplier/facility/requirement/scope
  agreement, typed subject restrictions and conditional activation/finalization.
- Independent, permissioned review; real reviewer assignments; content-bound local
  approvals, locks, explicit corrections and illustrative 365-day file holds.
- Direct bounded asynchronous re-review voids affected assessment approvals.
  Source files must be unlocked by correcting evidence to draft first; unlinked
  or deleted evidence still needs operator impact review.
- Four informational rules including live scheduled evidence expiry, five saved
  queues, English labels, thirteen fictional opt-in records and a text attachment.
- 17 offline tests; 11 domain, 2 permission and 3 alternate-write-path host groups;
  mapping/collision/recovery/concurrency tests, 26/26 setup checks and light/dark
  browser evidence. Historical findings remain distinct from live suitability.

## Core dependencies

The plan was written on 2026-10-02, when these Core capabilities were still
open. All of them were completed in `attricat/attricat` between 2026-10-03 and
2026-10-05 (see [Core dependencies](core-dependencies.md)), so the manual
workarounds in the original plan have been replaced where supported. The PR's
capability matrix records remaining explicit bounds; it makes no certification
or continuously calculated qualification claim.

| Capability | Core issues |
| --- | --- |
| Validity date ordering; facility, supplier, and evidence agreement | [attricat#335](https://github.com/attricat/attricat/issues/335), [attricat#336](https://github.com/attricat/attricat/issues/336) (on [attricat#347](https://github.com/attricat/attricat/issues/347), [attricat#348](https://github.com/attricat/attricat/issues/348)) |
| Gate evidence activation and assessment finalization | [attricat#337](https://github.com/attricat/attricat/issues/337) |
| Unique references and assessment identity | [attricat#338](https://github.com/attricat/attricat/issues/338) |
| Restrict covered subjects to Product, Material, or Part; share blueprints | [attricat#340](https://github.com/attricat/attricat/issues/340), [attricat#353](https://github.com/attricat/attricat/issues/353) |
| Lock finalized assessments; reviewer-only transitions; content-bound review | [attricat#341](https://github.com/attricat/attricat/issues/341), [attricat#342](https://github.com/attricat/attricat/issues/342), [attricat#343](https://github.com/attricat/attricat/issues/343) |
| Retain referenced evidence files | [attricat#345](https://github.com/attricat/attricat/issues/345) |
| Live expiry findings and blocking checks | [attricat#347](https://github.com/attricat/attricat/issues/347), [attricat#348](https://github.com/attricat/attricat/issues/348), [attricat#351](https://github.com/attricat/attricat/issues/351) |
| Re-review assessments when evidence changes | [attricat#349](https://github.com/attricat/attricat/issues/349), [attricat#350](https://github.com/attricat/attricat/issues/350) |
| Seeded review queues; real reviewer assignment | [attricat#352](https://github.com/attricat/attricat/issues/352), [attricat#357](https://github.com/attricat/attricat/issues/357) |
| Translated status labels | [attricat#358](https://github.com/attricat/attricat/issues/358) |

## Out of scope

Regulatory certification or legal conclusions, supplier portals, renewal
notifications, jurisdiction-specific rule libraries, and pack upgrades.

## PDF file-policy fix

The originally qualified archive declared a `document` MIME group, which Core never matches, so PDF evidence uploads were refused with 415. The fix names `application/pdf`. The fixed archive was requalified on a fresh disposable instance on merged Core `45cb18a3`: all host suites unfiltered, a new real PDF/text/image upload regression suite and all setup checks passed. Scheduled rule runs were not repeated because the hosts were stopped first; rule definitions did not change. See the pack's `docs/evidence/requalification.json`.
