# Manual MRO walkthrough

Use a disposable workspace and review the immutable plan before applying. Select the optional sample data deliberately. It creates two locations, two related active assets, a draft maintenance plan, an operational spare part and two open orders. No principal IDs, completed history or inspection approval is fabricated.

The native screens remain ordinary workspace records after installation. Record real responsibility through the user/team selector; an assignee is not automatically notified and need not be the only authorized editor.

## 1. Register and locate an asset

Create a Location with an identifier and name, then optionally choose a parent. Create an Asset with identifier, name and Location; optional serial/model text and technical files describe it. For the sample, open **Sample Training Compressor** and follow its **Sample Service Bay** location. The **Sample Training Motor** is its child.

Use Parent and native incoming Child assets/Child locations to traverse the physical structure. A record cannot parent itself, have two parents or create an indirect cycle—even when two operators race. The identifier is unique after trim/whitespace normalization/lowercasing; look up and reuse an existing record rather than disguising a duplicate with case or whitespace.

The optional technical text is fictional, not an approved operating instruction. Use native file controls for actual permitted attachments; no controlled-document release is implied.

## 2. Define and activate a plan

Create a Maintenance Plan with identifier, name, Markdown instructions and Asset. Reference operational Spare Parts if useful. Start with the sample **Sample Compressor Service** if installed.

Choose an active workspace user or a non-deleted team as Responsible, then save Active. Draft may be unassigned; Active may not. The plan does not recur, read a meter or create work orders automatically. Its current Asset is a live link, not a historical snapshot.

## 3. Assign and start a work order

Create/select an Open Work Order, recording identifier, title, instructions, Asset, due date and priority. The optional Maintenance Plan must refer to that same Asset.

For **Sample Planned Compressor Service**, choose an Assignee and enter a start date, then save In Progress. Do not jump directly from Open to Completed: the graph requires separate saves. A stale screen must be refreshed and the decision reviewed; never silently retry a status change over another operator's update.

“My maintenance work and team assignments” expands `@me` to the current caller and their teams. It is not a hard-coded user, a notification or an authorization grant. Team deletion removes membership from that search while preserving readable historical assignments.

## 4. Record actual usage

Create Part Usage from the Work Order's incoming list or its ordinary form. Choose the Work Order and operational Spare Part, enter a positive quantity, matching unit and usage date, and record notes if useful. The sample **Sample Service Seal** uses `each`; quantity `2` is illustrative.

There is no inventory balance, reservation, purchasing event, unit conversion or compatibility assertion. Two usage records are two records, not an automatically reconciled total.

## 5. Complete with evidence—or cancel with a reason

On the In Progress order, record completion date and a nonblank summary, attach appropriate native completion evidence if useful, and save Completed. Completion cannot precede the recorded start. Evidence attachments are optional; a meaningful summary is mandatory. Alternatively, cancel an Open/In Progress order with a reason.

Completed and Cancelled have no outgoing status edges. This does **not** lock the remaining record: corrections to notes, dates, relationships and files use ordinary editing and validation. No signature, second-person approval, content-bound certificate, retention hold or immutable snapshot is created.

## 6. Inspect after completion

Create an Inspection with unique identifier, inspection date, actual Inspector user/team, findings and Pass/Fail/Inconclusive outcome. Select its Asset and optionally the completed Work Order and referenced Spare Parts. The order and inspection must agree on the Asset. Upload native evidence if useful.

An inspection can occur after completion; there is no contradictory “inspection first” gate. Fail and Inconclusive produce warning findings. They do not reopen a completed order or create follow-up work; an authorized operator manually decides what to do.

## 7. Review maintenance history and live findings

Return to the Asset and open incoming Work orders and Inspections; open the order's Part usage and Inspections. The Completed queue is editable operational history, not an immutable ledger.

Inspect native rule findings for overdue unfinished work, changed linked Asset scope or part units, and inspection outcomes. Dates in samples are fixed historical illustrations; overdue evaluation uses the host's current UTC date. Correct the actual source or dependent records deliberately. A source change does not automatically cascade through the graph or repair a historical record.

The API/CLI retain codes such as `completed` and `out_of_service` in JSON; translated labels are presentation. There is no dedicated MRO export connector. For an authorized local JSON representation:

```sh
acli record get RECORD_UUID
```

## Installation recovery

Retry the original reviewed plan after an ambiguous disconnect or a recoverable failure. Do not create a new plan to reserve the same sample dataset again. Completed steps remain ordinary workspace state, and already edited records must not be reset. Do not publish a changed archive under an immutable release version; unreleased test fixtures are not production upgrade packages.
