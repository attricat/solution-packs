# Manual Quality walkthrough

Use a disposable workspace with a qualified PLM installation, and review the immutable plan before applying. Select the optional sample data deliberately. It creates **Sample Bracket**, its **Sample Bracket Revision A**, **Sample Fabrication Supplier**, a Draft width specification (9.8–10.2 mm), a Planned inspection, a Draft failed result (10.6 mm), an Open nonconformance and an Open, **unassigned** corrective action. No principal IDs, completed history or approval is fabricated.

Each step below is a separate ordinary save. Saves are not one atomic business transaction; if a save is rejected, fix the named fact and save again. A stale screen must be refreshed and the decision reviewed; never silently retry a status change over another operator's update.

## 1. Activate the specification

Open **Sample bracket width** (`QMS-WIDTH-100`, revision `A`). Review its method, unit, inclusive lower/upper limits and Product Revision, then save **Active**. Activation requires record publication permission; it freezes this business revision. It does not publish the record, certify the method or calibrate any gauge.

To change an Active specification, create a new business revision (same code, new revision label) and later save the old one **Superseded**. Existing inspections and results keep pointing at the revision they used.

## 2. Start the inspection

Open **QMS-INSP-100**. Choose a real workspace user or non-deleted team as Inspector, then save **In Progress**. Starting requires an inspector and an Active specification. In Progress locks the code, Product Revision, Supplier, lot reference, specification and inspection date.

## 3. Record the result

Open **QMS-RESULT-100**. Its specification code, revision, method, unit and both limits must match the selected specification **exactly**; the sample already carries the copies and single-line evidence. For a new result, copy them yourself. Save **Recorded**. A Fail must lie strictly outside the copied limits (10.6 > 10.2); a Pass must lie within both inclusive limits; an Inconclusive result needs an explanation instead of a measurement.

The pack validates the outcome you record. It does not calculate or populate it, round, expand tolerances, convert units or model measurement uncertainty. Recorded results are locked.

## 4. Complete the inspection

Add any further results, record each one, then on the inspection enter a completion date (not before the inspection date) and review notes, and save **Completed**. Completion requires at least one result, every result Recorded, and publication permission.

## 5. Review the nonconformance

Open **QMS-NC-100**. Its failed-results list may contain only Recorded Fail results from the same inspection, and its Product Revision and Supplier must match the inspection. Choose a Reviewer and save **Under Review**. The reviewer is routing information, not an exclusive authorizer.

## 6. Progress and close the corrective action

Open **QMS-ACT-100**. The **Quality: unassigned actions** queue lists it because Responsible is not set. Assign a real user or team as Responsible and save **In Progress**; the action now appears in **Quality: my assigned actions** for that user or team members.

When the work is done, record root cause, action taken, closure evidence and a Reviewer, then save **Ready For Review**. A publisher records a closure date (not in the future, not before opening) and saves **Closed**. A publisher can instead return the action to In Progress.

## 7. Resolve the nonconformance

Once every linked action is Closed, record the disposition and review notes and save **Resolved** (publication permission required). Resolved records are locked. Native comments supplement, but do not replace, the required evidence fields.

## Corrections

Leaving a locked status is a **pure status change**; edit content in a later save. Correct in dependency order:

- Reopen a Resolved nonconformance to Open before reopening or adding its actions.
- Return reviewed nonconformances to Open before returning their Recorded results to Draft.
- Reopen a Completed inspection to In Progress before adding or correcting draft results; replan it only after its results are back in Draft.

Each correction edge needs publication permission. These locks reduce accidental drift; they are not an immutable audit snapshot or certificate.

## Findings and queues

Seven warning rules run hourly (UTC) and on demand: overdue actions, inspection scope, completed-inspection result sets, result traceability, nonconformance evidence, resolved-action consistency and recorded failures awaiting review. Findings never change status, create records or replace enforcing checks. Review them and correct the actual source deliberately; nothing cascades automatically.

`@me` in queues expands to the current caller and their teams. It is not stored, does not notify and does not grant access. Deleting a team keeps readable historical assignments but removes them from `@me`.

The API/CLI keep raw codes such as `under_review` in JSON; translated labels are presentation. For an authorized local JSON representation:

```sh
acli record get RECORD_UUID
```

## Installation recovery

Retry the original reviewed plan after an ambiguous disconnect or a recoverable failure. Do not create a new plan to reserve the same sample dataset again. Completed steps remain ordinary workspace state, and already edited records are not reset.
