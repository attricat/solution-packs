# Capability ledger

The implementation issue is the current seed-only delivery contract; the older Core domain outline is not permission to add a pack upgrade/removal manager. Proposed syntax in issues was not used as an API contract.

The authoring baseline is example `6623d58` and private guide/index `5fc6169`. Vendored schemas match unmodified Core `77ccaf175d8374c7a2d951e882784727d5134ebb`; see [provenance](../contracts/README.md). Runtime evidence records the actual API, CLI and web revisions separately. The broad `host_api` range is not feature attestation for an arbitrary old host.

| Capability                              | Core tracking    | MRO decision and verification                                                                                                 |
| --------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Native seed/planner/declaration archive | #166, #359       | Seven blueprints; early real planner/apply proof of self-reference and incoming views; explicit samples and immutable retries |
| Completion chronology                   | #335, #347, #348 | Synchronous compare with attribute-level violations; ordinary, append/history, batch and migration-target probes              |
| Linked scope agreement                  | #336, #347, #348 | Bounded one-hop Plan/Order/Inspection Asset checks; later source changes reported by live warnings                            |
| Business identity                       | #338             | Required keys, native lowercase/whitespace normalization; concurrent duplicate registration, append/history checks            |
| Physical hierarchy                      | #339             | Default-only single-parent trees; direct/indirect/concurrent cycle and multiple-parent rejection, append/history probes       |
| Workspace responsibility                | #357             | Native user/team annotations, no sample IDs; assignment validation, caller/team `@me` expansion, deletion/history behavior    |
| Shared queues                           | #352             | Six native saved searches, including caller/team assignments; no fake moving-date filter                                      |
| Rules and findings                      | #347, #351       | Five enabled hourly UTC/manual warnings; overdue excludes Completed/Cancelled; source changes do not rewrite dependents       |
| Status labels                           | #358             | English lexicon references, qualified MRO concepts, native fallback, raw codes in filters and JSON representations            |
| Synthetic files                         | #355             | One optional harmless text attached through native file policy; real native uploads/downloads and authorization probes        |
| Composition                             | #353 conditional | No prerequisites chosen. Exact mappings only; physical and operational concepts are not advertised as richer shared catalogs  |

## Not adopted

- No cross-record completion gate (#337): the walkthrough deliberately records an inspection **after** completion.
- No controlled completion/independent approval, finalized-record lock, content digest or retention (#341–#345). Ordinary edit permissions apply and non-status fields remain editable.
- No domain-specific atomic multi-record workflow (#344). A negative test of Core's ordinary batch endpoint is an integrity-bypass probe, not a shipped MRO batch application.
- No multi-type relationship registry (#340), field-restricted evidence policy (#346), referencing-record workflow (#349/#350), operating-context provisioning (#354) or record publication gates (#356).
- No recurring/meter-triggered order creation, mobile/offline client, notification, purchasing/accounting, stock reservation, fitment engine, controlled-document release or external connector.
- No extension grant, catalog ownership reconciliation, seed upgrade or migration delivery. An administrator can undo the installation. A manually constructed migration **test fixture** is not an upgrade feature.

## Trust and authorization boundaries

Assignment is a recorded responsibility, not an access-control list, notification or proof that a principal remains active. Inspection outcomes are not approvals. Completion is not generic record publication, legal evidence certification or immutable historical truth.

Existing resources can drift after installation. Direct linked checks block a dependent's invalid write but do not retroactively prevent every source change or capture a historical snapshot. Operators must review findings and correct the actual scope, unit or source facts; the pack never fabricates a conversion or repairs business data automatically.

The native controls use existing Attricat components. No extension code, custom renderer, credentials or authoring instructions are embedded in the archive. Light/dark and localization evidence cover those native surfaces, not a separate application.
