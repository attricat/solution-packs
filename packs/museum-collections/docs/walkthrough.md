# Manual collections walkthrough

Use a disposable workspace and review the immutable plan before applying. Select the optional sample data deliberately. It creates a fictional museum team, a borrowing gallery, a private lender and a donor estate; two locations; a classification; two creators; Draft accession `ACC-26-001`; owned object **Sample Glazed Vase** (`2026.1.1`) with two competing Possible attributions and one draft provenance event; borrowed object **Sample Lent Bowl** without an accession; Draft exhibition `EXH-100`; Draft outgoing loan `LN-100`; Draft incoming loan `LN-101`; and Draft condition report `CND-26-001`. No contacts, files or member IDs are included.

Each step is a separate ordinary save unless stated. Refresh and review after a stale-screen error rather than retrying blindly. Recording, verifying, activating, closing, reopening and deaccessioning need record publication permission.

## 1. Accession the vase

Open `ACC-26-001`, record the acquisition date and evidence, and save **Recorded**. Then open the vase and save **Accessioned**; only owned objects with a recorded accession can be accessioned. The bowl stays Registered: it is borrowed through `LN-101` and has no accession.

## 2. Record provenance and attribution

Open the provenance event, add evidence, confirm date precision and certainty, and save **Verified**. Review the two attributions: they remain separate assertions. Mark one **Disputed** with rationale, date and assessor if the evidence conflicts; the disputed-attributions finding lists it for curatorial review.

## 3. Check condition before the loan

Open `CND-26-001`, record the assessment date, assessor and findings, and save **Completed**. It is linked to `LN-100`, so it must concern an object in that loan.

## 4. Schedule the exhibition and activate the loan

Schedule `EXH-100`. On `LN-100`, check the dates (the exhibition must fall inside the loan period) and save **Scheduled**, then **Active** — activation of an outgoing loan needs the completed report. Search the vase's incoming loans first: overlapping loans are not prevented automatically.

## 5. Dispatch

Create a movement of the vase from Store Room A to the gallery hall linked to `LN-100`. Complete it and update the vase's current location in one native batch:

```sh
acli record batch --operations dispatch.json
```

Without the batch, save the movement Completed and then the object's location, and check the unlocated-objects finding.

## 6. Return and close

After the exhibition closes, record the return movement the same way, complete a return condition report linked to the loan, then save `LN-100` **Returned** with the actual return date and **Closed**. Closure needs two completed linked reports and no unfinished linked movement. Closed loans lock.

## Corrections and access

Publishers may correct recorded accessions and verified provenance back to Draft and reopen completed reports; leave the locked state first, then edit. Completed movements and closed loans have no way back: record a new movement or loan. Anyone who can read a record reads all of its fields and files; keep restricted information in separately granted blueprints.

## Installation recovery

Retry the original reviewed plan after an ambiguous disconnect or recoverable failure. Do not create a new plan to reserve the same sample dataset again; already edited records are not reset.
