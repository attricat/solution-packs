# Manual document-control walkthrough

Use a disposable workspace and review the immutable plan before applying. Select the optional sample data deliberately. It creates **Sample Pump Guard** (`DOC-100`) with Draft revisions A and B (each with a fictional PDF), Open change request `CR-100` against A, two Pending, unassigned review records for B (`REV-100`, `REV-101`) and Draft transmittal `TR-100` of B to Sample Assembly Team. No principal IDs or completed history are fabricated.

Two workspace members are needed: the person who submits a revision cannot approve it. Approval, release, change decisions and sending need record publication permission. Each step is a separate ordinary save unless stated otherwise; refresh and review after a stale-screen error rather than retrying blindly.

## 1. Review and release revision A

Open revision A, check its summary and PDF, and save **In Review**. In Review freezes the content. Create a review record for A, choose a Reviewer, then a publisher records the decision date and saves **Approved** (rejection needs comments). A second member — not the submitter — saves revision A **Approved**. The native approval digest now binds its content: any later change to it returns A to Draft for re-review.

To release, record the release date, set **Current release** to Sample Pump Guard and save **Released**. Released content and file are locked, cannot be deleted, and the file receives a ten-year retention hold.

## 2. Accept the change request

Open `CR-100`, save **Under Review**, then another member records decision notes and saves **Accepted**. Accepting freezes the requested content.

## 3. Complete and review revision B

Revision B already names A as predecessor and links `CR-100`. Check its PDF and summary, and save **In Review** (this needs the accepted change request). Assign real reviewers to `REV-100` and `REV-101` — the **Documents: unassigned pending reviews** queue lists them until you do, and **Documents: my pending reviews** shows each reviewer theirs. Decide both, then a second member saves B **Approved**. Approval requires at least one approved review and no pending one.

## 4. Release B and supersede A

Only one revision per document can be current. Either save A **Superseded** (clearing its Current release) and then release B, accepting the short interval with no current revision, or submit both changes in one native atomic batch with A's supersession first:

```sh
acli record batch --operations supersede-and-release.json
```

Then save `CR-100` **Implemented**; it needs the released revision that links it.

## 5. Transmit exactly B

Open `TR-100`, record the sent date and save **Sent**. Only a Released revision can be sent; the transmittal names that exact revision, never a floating "latest". Sent transmittals lock. If a later revision supersedes B, the transmittal is not rewritten; a warning finding lists it for follow-up.

## Corrections and findings

Publishers may return In Review or reopen Approved revisions to Draft, and return change requests under review to Open. Released, Superseded, decided, sent, rejected and implemented records have no way back: issue a new revision, review record, request or transmittal. Warning rules report stalled and orphaned reviews, unreleased draft transmittals, superseded sent transmittals and unimplemented accepted changes; they never change records.

## Installation recovery

Retry the original reviewed plan after an ambiguous disconnect or recoverable failure. Do not create a new plan to reserve the same sample dataset again; already edited records are not reset.
