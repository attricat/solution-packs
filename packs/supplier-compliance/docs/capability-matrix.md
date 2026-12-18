# Capabilities and boundaries

The initial supplier/facility/evidence/requirement/assessment slice is complete;
controls use shipped Core contracts rather than leaving integrity to a manual
spreadsheet procedure.

| Need | Delivered enforcement or behavior |
| --- | --- |
| Distinct dated evidence | Normalized unique codes, one scoped requirement revision, ordered dates, typed subjects |
| Scope agreement | Linked predicates compare supplier, scope kind, facility/subject and requirement; evidence-kind gate |
| Missing versus expired | Explicit recorded findings; date predicates at finalization; no fabricated missing obligations |
| Retained evidence | Active approval, locked contents/files, automatic 365-day holds; ordinary correction only |
| Authorized review | Publication permission, independent actor from submit, real principal assignment, stale-write checks |
| Approved content | Locked assessment facts and selected links, content-bound local approval and separate correction |
| Source changes | Enabled direct re-review workflow voids assessment approval through an unlocked review flag |
| Live expiry | Hourly informational evidence and linked-assessment findings; no rewrite of historical outcomes |
| Work queues | In-review, re-review-required, missing, expired and assigned-to-me saved searches |
| Composition | Exact PLM/Parts prerequisite mapping; no incompatible copies of canonical masters |

## Automation is bounded

The enabled workflow watches record updates, scalar appends, history restores,
relationship changes and migrations. Three namespaced incoming relationships
lead directly to assessments: `compliance_certificates`,
`compliance_declarations`, `compliance_requirement`. Each action handles at most
100 targets; each target has a separate transaction. Inspect workflow runs and
per-target failures. Do not assume successful source editing implies every
assessment has been updated, or that multiple installed workflow copies are
harmless.

It does not traverse the entire supplier graph, cascade workflow writes, handle
unlinked/deleted evidence, or generate an assessment for every missing obligation.
New/unrecorded evidence, broad organizational changes and deleted sources need
manual impact review. Active evidence file links are locked; file changes alone
have no event trigger here, so first correct evidence to draft, confirm affected
assessments were flagged, then replace files and re-review. Retention holds do
not replace a document retention policy or restore a deleted assertion.

Scheduled rules use the host clock and queue processing; they are not a live
synchronous eligibility oracle. Historical compliant-on-date assessments can
remain finalized when time passes, while their live evidence findings warn that
reuse for a new decision requires review. Source withdrawal/correction actively
flags linked assessments. Publication should never be inferred solely from a
green finalized status.

## Not claimed

No legal compliance or certification guarantee; automatic jurisdiction or
requirement applicability solver; material composition calculation; procurement
block; third-party verifier or portal; recurring task generation; external
connector; immutable graph snapshot; transitive re-review; whole-pack transaction;
production deployment; upgrade. English labels ship and remain
workspace-overridable. Other languages use Core's untranslated-reference report.

Native conditional transition affordances require Core PR #378. Backend checks
remain authoritative even without that web fix.
