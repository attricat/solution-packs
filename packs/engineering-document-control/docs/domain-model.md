# Engineering Document Control model

This standalone pack records documents, their business revisions, change requests, review decisions and transmittals of exact revisions. It is not an electronic-signature system, certification, CAD processor or delivery service.

## Records

| Record                                | Identity and purpose                                                                                                                                                                                      |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Document                              | Unique document number; title, type, discipline and description. Identity is separate from content.                                                                                                       |
| Document revision                     | Unique label per document; title, change summary, one principal PDF, optional predecessor revision and change request. A business revision is a record, not a blueprint revision or channel publication. |
| Change request                        | Unique request number; one document, up to 50 affected revisions of that document, rationale, request date, optional requester and decision notes.                                                        |
| Review record (`blueprints/approval`) | Unique record number; one revision, a stage, a reviewer principal, decision date and comments.                                                                                                            |
| Transmittal                           | Unique number; purpose, one recipient/destination description and exactly one revision. Several recipients use several transmittals.                                                                      |

Native family uniqueness uses the host's default text normalization (trimming, whitespace collapsing and lowercasing). All facts, relationships and files are default-context only. There are no prerequisites, contexts, workflows or extensions. Predecessors are acyclic; incoming lists show revisions, successors, review records, change requests and transmittals instead of stored reverse links.

## Lifecycle and authority

- **Revision:** Draft → In Review → Approved → Released → Superseded.
  - Submitting needs the principal PDF, a change summary and, if linked, an Accepted or Implemented change request of the same document. In Review locks the reviewed content.
  - Approval needs `records.publish`, a different person from the one who submitted (native separation of duties), at least one Approved review record and no Pending review record. Publishers may return In Review or reopen Approved to Draft.
  - Approved records a native content-bound approval over label, title, change summary, document, predecessor, change request and principal file. Any write that changes that content — including appends, history restoration, batches and file changes — ends the approval and returns the revision to Draft in the same transaction.
  - Release needs `records.publish`, a non-future release date and the **current release** link to the revision's own document. Released locks content and file and places a native ten-year retention hold on the file. Released revisions cannot be deleted or returned; Superseded is final.
- **Single current release:** the current-release link is unique per document and present exactly while Released. Two current revisions for one document are rejected by the database, including concurrent releases. Supersede the current revision first: in two separate saves, or atomically in one native batch with the supersession before the successor's release.
- **Change request:** Open → Under Review → Accepted or Rejected; Accepted → Implemented. Acceptance and rejection need `records.publish`, decision notes and a different person from the submitter. Implementation needs a Released or Superseded revision that links the request. Accepting freezes the requested content; Rejected and Implemented lock all.
- **Review record:** Pending → Approved or Rejected, by a publisher, only while the revision is In Review, with a reviewer and non-future decision date; rejection needs comments. Decided records lock. A rework cycle records new review records.
- **Transmittal:** Draft → Sent or Cancelled. Sending needs `records.publish`, a non-future sent date and a Released revision. Sent and Cancelled lock all; cancelling needs a reason.

Every status uses explicit initial and progression edges; creation cannot skip to later states and statuses cannot be cleared. Native optimistic preconditions protect status changes. Leaving a locked status is a pure status change.

`records.publish` is an existing generic permission; it does not publish the record. Packs cannot create roles or grants, so administrators decide who holds it. Named reviewers route work and record who reviewed; they are not exclusive authorizers, and assignment neither grants permission nor notifies. The native approval records the approving actor and a digest of the covered content; it is not an electronic signature.

## Consistency boundary

Each save validates its own record and bounded one-hop linked predicates. Review records counted by the approval gate are not re-dated: approved records from an earlier review cycle still count after a revision returns to Draft, so reviewers should decide fresh records after rework. Earlier transmittals are never rewritten when a revision is superseded; a warning finding lists sent transmittals whose revision is no longer current.

Five warning rules run hourly (UTC) and on demand: superseded sent transmittals, draft transmittals of unreleased revisions, pending reviews whose revision is not In Review, revisions In Review for more than 14 days and accepted changes without a released implementation. Findings never change status or replace enforcing checks.
