# Materials sustainability

Structured material composition and environmental declarations with
provenance, validity, and uncertainty, reviewed through dated assessments
before a material is used in a product.

| | |
| --- | --- |
| Status | Implemented, qualified and merged to `main` (merge `e49f0db`), including the PDF file-policy fix `7f8a15d` requalified on a fresh disposable instance; no immutable release published |
| Archive SHA-256 | `957dac89e653d072929eb4666c8ea1656af1b1d1bf0d89f8e95ca3b9026b68e6` (after the PDF fix) |
| Sources | [`packs/materials-sustainability/`](materials-sustainability/) |
| Domain issue | [attricat#305](https://github.com/attricat/attricat/issues/305) |
| Pack ID/version | `attricat.materials-sustainability` 0.1.0 |
| Core alignment | Aligned with Core `d1b5816` (YAML definitions); pack resources are YAML. Inspects, plans and applies with sample data on a fresh local `d1b5816` server; every post-apply check passes and every reused blueprint matches. Archive SHA-256 `56c258d6166799df5169ad176d047d9a2af560918fcee6b6768b107dcfe98c5a` |

The initial slice adopts applicable delivered integrity/review contracts. Native
conditional status UI needs [Core PR #378](https://github.com/attricat/attricat/pull/378);
exact CLI mappings of valid hyphenated codes need
[Core PR #380](https://github.com/attricat/attricat/pull/380).

## Initial blueprints

| Blueprint | Records | Links to |
| --- | --- | --- |
| Material | Name, reference, description | — |
| Substance | Constituent identity, without regulatory classification | — |
| Supplier | Minimal supplier identity | — |
| Material Specification | Supplier-specific revision, composition basis, reference quantity, provenance, lifecycle | Material, Supplier |
| Composition | One constituent line: amount, unit, basis, source | Material Specification, Substance; optional declaration |
| Environmental Declaration | Issuer, methodology, boundary, geography and period, declared quantity, validity, assumptions, uncertainty | Material Specification |
| Material Assessment | Intended use, date, review outcomes, rationale, limitations | Material Specification, selected declarations |

Material and Supplier are coordinated with the PLM and Supplier & compliance
packs. The pack does not introduce its own Product blueprint.

## Delivered for review

- Five local blueprints and exact PLM Material/Supplier prerequisite reuse;
  native views, incoming lists, URL/Markdown controls and complete English labels.
- Positive amount/mode/unit/basis checks, ordered dates, unique constituents and
  specification revisions, linked evidence/specification agreement and necessary
  comparison-profile equality before a compatible review.
- Editable ordinary-permission technical reviews with local content digests;
  direct selected-evidence workflow invalidates affected reviews, never a cascade.
- Five informational rules, five saved searches and sixteen fictional opt-in records.
  No extension or sample attachment.
- Manual constituent summation with explicit zero-tolerance reported-total checks;
  composition/file/new/deleted evidence impact and scientific comparability remain
  reviewer responsibilities. No unsupported aggregation or certification claim.
- 17 offline tests, 12 primary and 5 additional real-host groups, prerequisite and
  installation robustness tests, 14/14 setup checks and light/dark browser evidence.

## Core dependencies

The plan was written on 2026-10-02, when these Core capabilities were still
open. All of them were completed in `attricat/attricat` between 2026-10-03 and
2026-10-05 (see [Core dependencies](core-dependencies.md)), so the manual
workarounds in the original plan have been replaced where supported. The PR's
capability matrix explicitly resolves the remaining aggregate/propagation limits.

| Capability | Core issues |
| --- | --- |
| Validity date ordering; evidence and specification consistency | [attricat#335](https://github.com/attricat/attricat/issues/335), [attricat#336](https://github.com/attricat/attricat/issues/336) (on [attricat#347](https://github.com/attricat/attricat/issues/347), [attricat#348](https://github.com/attricat/attricat/issues/348)) |
| Gate the Reviewed state on linked data | [attricat#337](https://github.com/attricat/attricat/issues/337) |
| Unique references and constituents per specification | [attricat#338](https://github.com/attricat/attricat/issues/338) |
| Missing, expired, or inconsistent evidence findings | [attricat#347](https://github.com/attricat/attricat/issues/347), [attricat#348](https://github.com/attricat/attricat/issues/348), [attricat#351](https://github.com/attricat/attricat/issues/351) |
| Reopen assessments when declarations change | [attricat#349](https://github.com/attricat/attricat/issues/349), [attricat#350](https://github.com/attricat/attricat/issues/350) |
| Seeded review queues | [attricat#352](https://github.com/attricat/attricat/issues/352) |
| Share Material, Supplier, and Product with other packs | [attricat#353](https://github.com/attricat/attricat/issues/353) |
| Translated status labels | [attricat#358](https://github.com/attricat/attricat/issues/358) |

Not covered by any Core issue yet: composition totals and tolerance,
propagating composition changes to assessments, and general comparability of
declarations.

## Out of scope

BOM impact rollups, automated footprint claims or rankings, external
sustainability integrations, regulatory certification, supplier portals, and
pack upgrades.

## PDF file-policy fix

The originally qualified archive declared a `document` MIME group, which Core never matches, so PDF evidence uploads were refused with 415. The fix names `application/pdf`. The fixed archive was requalified on a fresh disposable instance on merged Core `45cb18a3`: all host suites unfiltered, a new real PDF/text/image upload regression suite and all setup checks passed. Scheduled rule runs were not repeated because the hosts were stopped first; rule definitions did not change. See the pack's `docs/evidence/requalification.json`.
