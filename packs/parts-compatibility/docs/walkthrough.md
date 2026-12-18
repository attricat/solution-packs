# Qualified fitment and directional replacement

Use a disposable workspace, inspect the archive, select samples explicitly,
review the immutable plan including the enabled workflow, then apply that ID.
The eighteen synthetic records are two manufacturers, two models/applications,
three parts, four specifications, three fitments and two directional assertions.
All assessments begin unverified; no samples bypass production review controls.

1. Explore Parts and inspect Sample Seal A/B/C. Equal diameter for A/B is only
   a recorded measurement. C's different diameter is not itself proof of
   incompatibility either: qualifiers and reviewed evidence determine the
   assertion. The material specification demonstrates a text value; storing
   both text/numeric values or a numeric value without units is rejected.
2. Open Sample fitment B. Review its Part B, Pump A Inlet application, model,
   recorded diameter specification, operating qualifiers, evidence and review
   date. As a person with record publication permission, clear Review required
   after inspecting any source changes and validate it. Missing evidence or an
   inactive Part blocks validation. Native status updates carry the saved
   timestamp; stale writes require refresh/review, not blind retry.
3. Open Sample scoped A to B replacement. Its candidate B fitment must already
   be validated and have the same application. The original and candidate must
   differ; wrong supporting fitment, model or specification ownership is
   rejected. Review both directly attached diameter records and validate.
4. Open the Validated directional replacements shared search. A → B is included
   only when validated and not flagged. Do not infer B → A, compatibility in
   Pump B or any multi-step substitution. The A → C cross reference stays in
   the separate discovery search; attempting to validate it is rejected.
5. Try editing or deleting a validated assertion: locked content is protected.
   For manual correction, withdraw it with publication permission, then return
   to unverified and edit separately. Read local approval history for actor,
   timestamp and content digest; it does not retain linked record contents.
6. Change B's directly attached numeric diameter. Observe the ordinary workflow
   run and its bounded targets. Fitment B and A → B are directly flagged; their
   local approvals become content_changed and statuses return to unverified.
   Scalar value append and history restore paths also trigger direct review.
7. Re-review the fitment, then replacement after pending workflow targets settle.
   Clearing a flag is an explicit human decision, not a compatibility algorithm.
   Newly added/unlinked specifications and source deletion still require manual
   impact review; workflow-authored changes do not cascade to another hop.
8. Use native incoming lists to see assertions affected by the application and
   supporting fitment. They intentionally include rejected/unverified records;
   do not treat an incoming list as a validated-only compatibility result.

Do not put real customer records, contacts, URLs or identifiers in reusable
samples. Samples run ordinary audit/automation and their values may remain in
history. Same-release sample identity is reserved: retry the original plan to
resume, never create a new plan expecting a reset. To remove the installation,
undo it.
