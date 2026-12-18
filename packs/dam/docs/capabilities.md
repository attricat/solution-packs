# Capability audit

Reviewed against implementation issue #1 and Core #303. The older issue's “wait until” notes are historical: this implementation uses the shipped contracts rather than retaining those workarounds. The current seed contract supersedes the early proposal's upgrade/removal expectations.

| Capability | Delivery and evidence boundary |
| --- | --- |
| Native registration/discovery | Five blueprint layouts, Explore navigation, Markdown descriptions, typed relationships and native file fields; actual metadata/collection search and browser queues tested |
| Local validation (#335) | Nonblank/enumerated values, cardinalities, perpetual/date shape and inclusive date comparison; ordinary updates, appends and history restoration reject invalid dates |
| Linked readiness and conditional transitions (#336/#337) | Asset approval checks reviewed linked licenses/evidence; rendition registration checks approved source; missing native file references reject transitions on the host |
| Controlled records (#341–#343) | Permission gates, independent asset approver, content/file locks and local digests; correction is explicit; raw appends, restoration, upload/reference mutations, deletion and migration bypasses tested |
| Direct re-review (#349–#351) | Installable bounded workflow; scalar, value-history and relationship paths tested. The flag voids asset approval. Not atomic, transitive, deletion-driven or file-event-driven |
| Findings (#347/#348/#351) | Six enabled warning rules with manual and hourly UTC triggers; actual expired, future, missing-evidence and changed-source findings tested. No external notification or rights decision |
| Shared searches (#352) | Pending review, re-review, approved assets, dated-license candidates, revoked licenses and draft renditions. Native browser queries verified |
| Optional media (#355) | Twelve explicitly selected fictional records and one bundled text payload, using ordinary Core attachments and Sample badges |
| Labels (#358) | English lexicon references, contextual Collection label, status labels and blueprint plurals; host coverage checked |
| Informational checks | Ten blueprint-publication/navigation checks plus manual setup guidance. These are not permission or rights assertions |

## Rule and query semantics

- **License not expired:** perpetual, or end date on/after today. Dated schemas separately require both endpoints.
- **License started:** a recorded start on/before today.
- **License evidence:** recorded summary and at least one supporting file.
- **Asset license review:** an approved asset's linked licenses remain reviewed with evidence.
- **Asset review flag:** no unacknowledged direct license changes.
- **Rendition source:** a Ready rendition's source remains approved without a review flag.

Rules run independently of approval; a historical Reviewed license may correctly have an expiry finding. Warnings do not revoke licenses, change dates, prevent downloads or certify legal eligibility. Asset approval requires all linked licenses reviewed, while a proposed use must select one independently applicable license.

Saved-search v1 stores literal filter values, not a moving “today” operand or rule-finding filter. The dated-license queue is therefore explicitly a candidate queue. Use its dates and the live expiry findings for the expired-evidence review; do not present the queue as expired-only or store an `eligible_now` flag. No custom calculator is necessary for the selected manual initial slice.

## Deliberately not installed

No contexts or publication channels, controlled publication integration, unique business keys, hierarchy, polymorphic targets, assignment field, retention holds, per-field sensitive-data policy, custom UI, extensions, prerequisite installer, media conversion, rendition generation, delivery connector, external expiry notification, legal interpretation or license-based file access control.

Coarse workspace/record/file authorization must fit the deployment. Keep sensitive terms in appropriately restricted records; no attribute-level redaction is claimed. A caller lacking read access gets denial, not evidence of permission to use the asset. The pack installs no role or implicit grant.

Future integration is separate design work, not a hidden dependency or a reason to weaken current controls. Existing workspace resources remain ordinary resources; the seed neither reconciles them nor orchestrates revisions, removals or upgrades.
