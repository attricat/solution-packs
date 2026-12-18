# Museum and Collections model

This standalone pack records collection objects and the evidence around them for internal collections management. It is not public collection publishing, commercial valuation, an electronic-signature system or a notification service.

## Records

| Record              | Identity and purpose                                                                                                                                                                                     |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Collection object   | Unique object number; title, name, materials, technique, dimensions, description, custody (owned or borrowed), classifications, optional accession, current location summary and image-only photographs. |
| Accession           | Unique accession number; acquisition date and method, legal basis, evidence text and files, source and responsible parties.                                                                              |
| Creator             | Person, workshop, collective or organization with uncertain active dates as text.                                                                                                                        |
| Attribution         | One object and creator; role, assessment, rationale, date, assessor and evidence. Competing assertions are separate records.                                                                             |
| Classification      | Unique term code in a flat vocabulary.                                                                                                                                                                   |
| Provenance event    | One object, event type, narrative, date text with optional earliest/latest dates, precision, certainty, evidence and optional from/to parties.                                                           |
| Party               | Lender, borrower, source, custodian or assessor; distinct from creators and from workspace membership.                                                                                                   |
| Collection location | Unique location code; storage, gallery, conservation, external or in-transit kind. Flat.                                                                                                                 |
| Movement            | One object, origin and destination, optional loan, time, responsible party, reason and receipt evidence.                                                                                                 |
| Exhibition          | Unique code, dates, venue, organizer and up to 500 objects.                                                                                                                                              |
| Loan                | Unique number, incoming or outgoing, 1–200 objects, lender, borrower, responsible party, destination, optional exhibition, expected period and actual return.                                            |
| Condition report    | Unique number, one object, assessment date, assessor, grade, findings, conservation notes, recommendations, optional loan and location, image-only photographs.                                          |

All facts, relationships and files are default-context only. Relationships point from evidence to objects; incoming lists show attributions, provenance, movements, reports, loans and exhibitions on each object. There are no prerequisites, contexts, workflows or extensions.

## Lifecycle and authority

- **Accession:** Draft → Recorded, or Draft → Cancelled with a note. Recording needs record publication permission, legal basis, evidence, source, responsible party and a non-future acquisition date; Recorded locks. A publisher may correct it back to Draft.
- **Collection object:** Registered → Accessioned → Deaccessioned. Only owned objects whose accession is Recorded are accessioned; borrowed objects cannot link an accession. Both steps need publication permission; deaccession needs a reason and freezes the number, accession and reason while other descriptive fields stay editable.
- **Attribution assessment:** Possible, Probable, Established, Disputed or Rejected, freely changeable; firm or disputed assessments need rationale, date and assessor. Assessment is presentation, not a workflow.
- **Provenance event:** Draft → Verified (publication permission, evidence, date precision and certainty); Verified locks and a publisher may correct it. Earliest must not follow latest; from and to parties differ.
- **Exhibition:** Draft → Scheduled → Open → Closed, or cancelled before opening. Scheduling needs dates, venue and organizer; opening cannot precede the start date.
- **Loan:** Draft → Scheduled → Active → Returned → Closed, or cancelled before activation. Activation needs publication permission and, for outgoing loans, a completed condition report linked to the loan. Return needs a non-future actual return on or after the start. Closure needs publication permission, two completed linked condition reports and no unfinished linked movement. Scheduled freezes the parties and objects; Active and Returned freeze the agreed terms; Closed locks. Lender and borrower differ; a linked exhibition must fall within the loan period.
- **Movement:** Planned → Completed (time, responsible party and receipt evidence) or Cancelled; both lock. Origin and destination differ, and a loan-linked movement must concern one of the loan's objects.
- **Condition report:** Draft → Completed (assessment date, assessor, grade, findings); Completed locks and a publisher may reopen it. A loan-linked report must concern one of the loan's objects.

Status changes need native optimistic preconditions; creation cannot skip to later states and statuses cannot be cleared. `records.publish` is an existing generic permission; it does not publish anything. Packs cannot create roles or grants.

## Current location and movements

A movement is the historical record; the object's current location is a summary. Complete the movement and update the location together in one native atomic batch, or in two saves followed by review of the unlocated-objects finding. Core does not derive the location from movements.

## Access and sensitivity

Core has no attribute-level read restriction (investigation in attricat/attricat#346; follow-ups #366–#369). Anyone who can read a record reads all its attributes, history, files and display labels. Keep sensitive facts in whole records and restrict their blueprints with blueprint-family grants: a member granted only Collection object sees objects but not accessions, loans or reports, including through incoming lists, labels and file downloads. Blueprint-family grants cannot use search, facets or saved searches, which need a workspace grant. Display labels never include evidence, notes or legal text.

## Consistency boundary

Each save validates its own record and bounded one-hop linked predicates. Overlapping loans of one object across different loans are not prevented; check the object's incoming loans before scheduling. Five warning rules run hourly (UTC) and on demand: overdue active loans, owned objects without a recorded accession, objects without a location, condition reports in draft for over 30 days and disputed attributions. Findings never change records.
