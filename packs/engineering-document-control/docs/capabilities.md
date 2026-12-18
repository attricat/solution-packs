# Capability ledger

The implementation issue is the current seed-only delivery contract; the Core domain outline (#307) is not permission to add a pack upgrade/removal manager. Proposed syntax in issues was not used as an API contract.

The authoring baseline is example `6623d58`. Vendored schemas match unmodified merged Core `45cb18a306756bcbc666f3b2f6917e6201e67907`; see [provenance](../contracts/README.md). Runtime evidence records the actual API, CLI and web revisions separately.

| Capability                              | Core tracking    | Decision and verification                                                                                                                                                |
| --------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Native seed/planner/declaration archive | #166, #359       | Five standalone blueprints, explicit samples with two PDFs, immutable original-plan retries                                                                              |
| Date comparisons                        | #335, #347, #348 | Non-future release, sent, decision and request dates                                                                                                                     |
| Linked consistency                      | #336             | Predecessor, change request, affected revisions and current release belong to the same document; sending needs a Released revision                                       |
| Linked-state gates                      | #337             | Approval needs decided reviews; implementation needs a released revision; decisions need an In Review revision                                                           |
| Business identity                       | #338             | Five normalized keys including document/label; concurrent and append/history probes                                                                                      |
| Acyclic history                         | #339             | Native acyclic predecessor link                                                                                                                                          |
| Locks and correction                    | #341, #342       | In Review, Released, Superseded, decided, sent and closed requests are locked across PUT, append, batch, history, file and deletion paths; edges need `records.publish` |
| Separation of duties                    | #342             | Revision approval and change decisions refused for the submitter                                                                                                         |
| Content-bound approval                  | #343             | Native approval digest over seven content fields; covered changes void to Draft in the same transaction                                                                  |
| Atomic change                           | #344             | Native batch supersedes the predecessor and releases the successor together; single-current is a database unique key                                                     |
| File retention                          | #345             | Releasing places a ten-year native hold on the principal file                                                                                                            |
| Rules and queues                        | #351, #352       | Five warning rules; nine native saved searches including presence (#384) and caller-relative review queues                                                               |
| Sample files                            | #355             | Two harmless fictional PDFs, opt-in                                                                                                                                      |
| Assignments                             | #357             | Reviewer and requester are membership-validated user/team principals                                                                                                     |
| Status labels                           | #358             | English lexicon references and plurals; raw codes in filters and JSON                                                                                                    |

## Not adopted

- No electronic signature, regulated certification, external delivery/acknowledgement, CAD processing, change board workflow or automatic notification.
- No composition with PLM, MRO, Quality or DAM (#353, #340); Document is standalone.
- No referencing-record automation (#349/#350), field-level confidentiality (#346), contexts/channels (#354) or channel publication gates (#356). Business release is not channel publication.
- No role or grant provisioning, extension grant, ownership reconciliation, upgrade or migration delivery. An administrator can undo the installation. A manually constructed migration test fixture is not an upgrade feature.

## Trust and authorization boundaries

`records.publish` and the native separation-of-duties check decide who may approve, release and send; administrators grant that permission. Reviewer and requester assignments route work, not access. Retention protects the released file bytes from reclamation for the held period; it is not a legal hold policy. The approval digest proves which content was approved by which actor, not who reviewed off-system.
