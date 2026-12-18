# Engineering document control

Documents, business revisions with one principal PDF, change requests, review records and transmittals of exact released revisions, with controlled release built on shipped Core controls.

| | |
| --- | --- |
| Status | Implemented, qualified and merged to `main` (merge `85ce1e5`); no immutable release published |
| Sources | [`packs/engineering-document-control/`](engineering-document-control/) |
| Domain issue | [attricat#307](https://github.com/attricat/attricat/issues/307) |
| Pack identity | `attricat.engineering-document-control` 0.1.0; standalone, no prerequisites |
| Core alignment | Aligned with Core `d1b5816` (YAML definitions); pack resources are YAML. Inspects, plans and applies with sample data on a fresh local `d1b5816` server; every post-apply check passes and every reused blueprint matches. Archive SHA-256 `8ece99a5a1788ab8aad93bca66e6936cf5c8bb0f5e8084c2ff508d004af63aca` |
| Archive SHA-256 | `e86f0944db12c054838d75008db3b17be8719866082072f5c5f9c44a6e5739d7` |

## Delivered model

| Blueprint | Records and links |
| --- | --- |
| Document | Unique number, title, type, discipline, description |
| Document Revision | Unique label per document, title, change summary, one principal PDF, acyclic same-document predecessor, optional change request, release date, unique current-release link |
| Change Request | Unique number, rationale, requester, one document, affected revisions of that document, decision notes |
| Review Record (`blueprints/approval`) | Unique number, one revision, stage, reviewer principal, decision date and comments |
| Transmittal | Unique number, purpose, one recipient, exactly one revision |

Revisions: Draft → In Review (content locked) → Approved → Released → Superseded. Approval needs `entities.publish`, a different person from the submitter (native separation of duties), an approved review and no pending one; Approved records a native content-digest approval that voids to Draft on covered changes. Released locks content and file, refuses deletion and places a ten-year retention hold. One current revision per document is a database unique key; supersession and successor release commit in one atomic batch. Change decisions are independent of the submitter; transmittals send only Released revisions. Nine queues, five warning rules, seven samples with two harmless PDFs. File policy names `application/pdf` exactly.

## Qualification

All on merged Core `45cb18a3` (API, CLI and web); the CI artifact is byte-identical to the qualified archive.

- 23 offline tests; reviewed sample plan applied 28/28; unfiltered 15 business + 8 additional host groups and 11 installation groups.
- 10/10 setup checks, composed English 375/375, two-member walkthrough on samples, nine native queue queries, five real scheduled runs, 14 inspected light/dark screenshots.
- Genuine storage-failure recovery: interrupted at 22/28, resumed in the same application to 28/28.

See the pack's [validation record](engineering-document-control/docs/validation.md).

## Boundaries

No electronic signature, certification, external delivery or acknowledgement, CAD processing, notifications, composition with other packs or upgrades. Packs cannot create roles: administrators grant publication permission. Superseding never rewrites earlier transmittals; a warning lists them.
