# Capability ledger

The implementation issue is the current seed-only delivery contract; the Core domain outline (#302) is not permission to add a pack upgrade/removal manager. Proposed syntax in issues was not used as an API contract.

The authoring baseline is example `6623d58`. Vendored schemas match unmodified merged Core `45cb18a306756bcbc666f3b2f6917e6201e67907`; see [provenance](../contracts/README.md). Runtime evidence records the actual API, CLI and web revisions separately.

| Capability                              | Core tracking    | Decision and verification                                                                                                                                                                                                |
| --------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Native seed/planner/declaration archive | #166, #359       | Twelve standalone blueprints, nineteen opt-in samples, immutable original-plan retries                                                                                                                                   |
| Date comparisons                        | #335, #347, #348 | Loan, exhibition and provenance ranges; return after start; non-future acquisition, assessment, movement and return dates                                                                                                |
| Linked consistency                      | #336             | Reports and loan movements concern a loan object; a linked exhibition falls within the loan                                                                                                                              |
| Linked-state gates                      | #337             | Accessioning needs a recorded accession; outgoing activation needs a completed report; closure needs two reports and finished movements                                                                                  |
| Business identity                       | #338             | Seven normalized keys; concurrent and history probes                                                                                                                                                                     |
| Locks and correction                    | #341, #342       | Recorded, verified, completed and closed records locked across write paths; publisher-only correction edges                                                                                                              |
| Role-specific decisions                 | #342             | `records.publish` on recording, verification, activation, closure, reopening and deaccession                                                                                                                            |
| Atomic movement                         | #344             | Native batch completes a movement and updates the current location together; failures roll back                                                                                                                          |
| Access separation                       | #346             | Verified with a real member scoped to one blueprint family: objects readable; accessions, loans and reports refused, absent from incoming lists and labels, files undownloadable. No attribute-level restriction claimed |
| Rules and queues                        | #351, #352       | Five warning rules; seven literal saved searches                                                                                                                                                                         |
| Status labels                           | #358             | English lexicon references and plurals; raw codes in filters and JSON                                                                                                                                                    |

## Not adopted

- No overlap exclusion across loans: predicates cannot compare one loan with other loans of the same object.
- No hierarchical locations or classifications (#339), polymorphic subjects (#340), content-bound approvals (#343), retention holds (#345), referencing-record automation (#349/#350), DAM or document-control composition (#353), contexts/channels (#354), bundled sample files (#355) or public publishing gates (#356).
- No member assignments (#357): parties include external counterparties, and internal responsibility stays a Party until a separate decision.
- No pricing, insurance valuation, stock, import, treatment planning, signatures or notifications.
- No role or grant provisioning, ownership reconciliation, upgrade or migration delivery. An administrator can undo the installation. A manually constructed migration test fixture is not an upgrade feature.
