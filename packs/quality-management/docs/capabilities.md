# Capability ledger

The implementation issue is the current seed-only delivery contract; the older Core domain outline (#306) is not permission to add a pack upgrade/removal manager. Proposed syntax in issues was not used as an API contract.

The authoring baseline is example `6623d58`. Vendored schemas match unmodified merged Core `45cb18a306756bcbc666f3b2f6917e6201e67907`; see [provenance](../contracts/README.md). Runtime evidence records the actual API, CLI and web revisions separately. The broad `host_api` range is not feature attestation for an arbitrary old host.

| Capability                                            | Core tracking    | Quality decision and verification                                                                                                |
| ----------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Native seed/planner/declaration archive               | #166, #359       | Five local blueprints; plan/apply, explicit samples and immutable original-plan retries                                          |
| Shared prerequisite reuse                             | #353             | Exact six-definition PLM closure, host-authoritative maps; missing/incompatible prerequisites and explicit overrides block       |
| Numeric/date comparisons and outcome consistency      | #335, #347, #348 | Ordered bounded limits, exact snapshot copies, inclusive Pass/strict Fail, completion/due/closure chronology, non-future closure |
| Linked consistency                                    | #336, #347, #348 | Bounded one-hop specification/Product Revision/Supplier/inspection agreement; Draft-source drift reported by warnings            |
| Linked-state transition prerequisites                 | #337             | Active specification to start; all results Recorded to complete; all actions Closed to resolve; ordered correction gates         |
| Business identity                                     | #338             | Code/revision pair and four record codes; normalized, concurrent, append/history probes                                          |
| Final-record locks and permissioned review/correction | #342, #341       | Locks on fixed/final statuses across PUT, append, batch, history and deletion; `records.publish` on review and correction edges |
| Workspace responsibility                              | #357             | User/team inspector, reviewer and responsible; caller/team `@me`, membership change and deleted-team behavior                    |
| Missing-value queues                                  | #383 / #384      | Native boolean `is_set` presence filter for the unassigned-actions queue                                                         |
| Shared queues                                         | #352             | Eight native saved searches, including presence and caller/team assignment filters                                               |
| Rules and findings                                    | #347, #351       | Seven enabled hourly UTC/manual warnings; findings never change records                                                          |
| Status labels                                         | #358             | English lexicon references and plurals, native fallback, raw codes in filters and JSON                                           |
| Native date controls                                  | #382             | Generic empty-date label fix used by the native editor                                                                           |

## Not adopted

- No content-bound formal approval, electronic signature or second-person requirement (#343). Named reviewers route work; any publisher may decide.
- No retention guarantee or required evidence files (#345); evidence is structured text and samples contain no files.
- No field-level confidentiality (#346), referencing-record automation (#349/#350), atomic multi-record commands (#344), multi-type inspected objects (#340), contexts/channels (#354), bundled sample files (#355) or publication gates (#356).
- No automatic result calculation, sampling plan, laboratory integration, statistical trend, notification, recurring inspection or automatic nonconformance/action creation.
- No extension grant, catalog ownership reconciliation, seed upgrade or migration delivery. Only the web install adds a missing PLM prerequisite automatically. An administrator can undo the installation. A manually constructed migration **test fixture** is not an upgrade feature.

## Trust and authorization boundaries

`records.publish` is reused as the generic authority for review and correction edges. It does not publish the record or certify content. Assignment is recorded responsibility, not an access-control list, notification or proof of continuing membership.

Locks and correction gates protect each record's own content. They do not capture an immutable snapshot of linked records. Draft specifications remain editable; enforcing checks reject an invalid dependent write, and warning rules report drift that a separate source edit introduces. Operators review findings and correct the actual records; the pack never repairs business data automatically.

The native controls use existing Attricat components. No extension code, custom renderer, credentials or authoring instructions are embedded in the archive.
