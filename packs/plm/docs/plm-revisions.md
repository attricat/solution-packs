# Business walkthrough

Use a disposable workspace and explicitly select samples at plan creation.
Review the plan before applying, especially enabled rules and ordinary sample
automation/audit warnings. There are eleven records: a Sample Trail Shoe, two
materials, two suppliers, revisions A/B, separate BOMs and separate lines.

1. Open Product Revisions in Explore. A and B belong to the same Product but
   have separate identities. A's BOM line has quantity 1 and cost 12 EUR; B's
   has quantity 2 and deliberately no supplier/cost. Both start DRAFT.
2. Open A, then Bills of materials, then BOM lines. Review the material,
   supplier, quantity, waste and copied material/supplier codes and names.
   Line quantity zero, waste above 100 and duplicate BOM line numbers are
   rejected by ordinary saves. Changing BOM currency away from its revision's
   currency is rejected too.
3. Try releasing B's line. It remains draft with unmet completion conditions.
   Fill supplier/cost and snapshot fields to make it releasable. The enabled
   line-complete rule reports missing information; run it manually or edit a
   record to exercise its event trigger. Findings do not replace release gates.
4. For A, submit the revision from DRAFT to REVIEW as one person. A second
   person with record publication permission reviews the exact saved content.
   Assignment alone grants no authority. The original submitter cannot perform
   final release even if they have publication permission.
5. As the second actor, release the line, then BOM, then revision. For atomic
   release, use the ordinary record batch endpoint in that order, with current
   `expected_updated_at` for each record. If any operation fails, none commit.
   The checked acceptance script contains this complete request shape. Do not
   attempt to combine DRAFT → REVIEW → RELEASED for one record in one batch.
6. Try changing a released line quantity, moving it to another BOM, deleting it,
   or adding a new draft line to the released BOM. These operations are rejected.
   Read approval history for actor, time and covered-content digest.
7. To correct A, an authorized actor first moves its revision to DRAFT, then its
   BOM, then lines. Each unlock must change only the status. Edit the line in a
   separate save. B remains unchanged; re-review/release creates new local
   approval evidence. Prefer creating a new business revision when historical
   immutability is desired rather than opening an authorized correction.
8. Costs are manually assessed. Set assessed_cost above target_cost and run the
   target-cost rule to get an informational finding. Do not mistake the field
   for a calculated BOM rollup. Workspace comments supplement structured facts,
   not approvals or snapshots.

Changing shared master facts later does not change copied released line facts.
Core validates a record's own writes, not arbitrary future linked-record edits.
The released-bom rule checks membership/readiness again on relevant events;
read it as a finding, not a cross-record write veto. Workflows are not needed
for this release design and none are installed.

Retry the same installation plan to resume or confirm completion. A new
sample-selected plan of the same archive is not a reset; the dataset identity
is reserved. To remove demonstration records, undo the installation; that also
removes everything else it created.
