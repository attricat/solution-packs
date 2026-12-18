# Capability audit and limits

Reviewed Core `683d80b1178e6215a0e44b32f47e6b1e9e5370c2`; native status UI additionally
needs [Core #378](https://github.com/attricat/attricat/pull/378), found during pack
qualification. This is the seven-blueprint initial scope, with applicable
shipped enforcement rather than the pre-#359 manual-only plan.

| Core issue / need | Implementation |
| --- | --- |
| #335/#336 integrity | Relationship disjointness, application/model agreement, specification ownership, candidate-fitment scope checks |
| #337 transition conditions | Required evidence and dates, active parts, validated supporting fitment, acknowledged review flag |
| #338 identity | Manufacturer/part and part/specification composites, scoped model/application/fitment/assertion identities |
| #341/#342 controlled records | Explicit validated-field locks, deletion protection, publication-permission review and status-only withdrawal |
| #343 approvals | Local content digest; changing the unlocked review flag voids the approval and returns to unverified |
| #347/#348/#351 rules | Three enabled informational findings; business write blockers remain intrinsic schemas/conditions, not optional findings |
| #349/#350/#351 propagation | Enabled direct-reference workflow, fixed review flag, seven namespaced target fields, 100-target action bound |
| #352 searches | Unverified fitments, validated directional replacements with clear review flag, discovery-only cross references |
| #353 composition | Canonical standalone Manufacturer/Part definitions ready for exact downstream reuse |
| #358 labels | Full English lexicon/plurals and status-label references |

Workflow triggers cover ordinary record updates, scalar appends, value restores,
relationship changes and migrations. The first four use documented changed-field
filters; migration lacks facts and is intentionally unfiltered before the
namespaced direct-reference lookup. No workflow code, network effect, extension,
user IDs or physical blueprint codes are embedded.

## Do not infer stronger guarantees

- Core workflows do not fan out from workflow-authored writes. This is **not**
  automatic Part Specification → Part → Fitment → Substitute propagation.
  Direct specification references on both assertions are deliberate; the
  applying operator must record all reviewed dependencies.
- The event contract does not support record-deletion workflow triggers, and
  file-reference writes emit no matching attribute facts. This pack bundles no
  files; source deletion, new specifications, unlinked sources, other fields and
  bulk model changes require manual impact review. Restrict deletion using
  ordinary roles until that review is complete.
- A changed technical source is not rejected by its dependents' checks. The
  source commits first; direct targets are flagged asynchronously, separately.
  Review workflow runs/target failures before relying on validation after a
  technical change. The seeded search is not a transactionally current global
  compatibility query.
- A target limit or failed write creates ordinary retryable workflow evidence;
  successful targets are not written again on retry. No unbounded fan-out or
  all-or-nothing graph rewrite is promised.
- Approval over linked IDs is not a retained technical-content snapshot. No
  file holds, signatures, safety certification or legal conclusion.
- No inventory, supplier import, external connector, transitive search,
  contexts/channels or publication gate is needed for this initial slice.
  These remain explicit follow-on scopes in Core #300/repository #1.

These are limits of the delivered generic APIs, not reasons to weaken server
validation or invent unsupported seed syntax. The pack does not implement new
Core write paths. All API/CLI/restore/workflow writers still use the platform's
common type, status, lock and integrity enforcement.
