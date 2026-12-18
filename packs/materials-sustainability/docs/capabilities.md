# Capabilities and limits

| Requirement | Delivered behavior |
| --- | --- |
| Structured constituent amounts | Positive scalars, bounded fractions/percentages, exact mode/unit/basis checks, source references |
| Unique identities | Canonical master keys, substance code, supplier/specification/revision, specification/constituent and declaration-version keys |
| Evidence scope | One-hop specification agreement; typed native relationships |
| Validity and period ordering | Synchronous comparison predicates, including append/restore paths |
| Dated pre-use review | Local review metadata, separate composition/evidence/comparison findings, conditional review entry |
| Known comparison mismatch | All selected declarations must match the entered profile before a compatible review |
| Missing/incomplete/unsupported findings | Five informational rules and five saved searches; real findings tested |
| Current expiry | Scheduled date-relative declaration findings, not update-age staleness |
| Changed selected evidence | Enabled bounded workflow flags referencing assessments; local review digest invalidates to Draft |
| Shared masters | Exact preinstalled PLM Material/Supplier reuse; only the web install adds a missing PLM pack |
| Native UI | Detail/edit/table views, incoming lists, URL and Markdown controls, English labels/plurals/statuses |

## Deliberately manual, not silently automated

**Totals:** no delivered predicate aggregates constituent values. The record's
reported total is human-entered, with zero-tolerance consistency checks; it is
not recomputed on line changes. No pack-specific extension is needed for the
initial reviewer-operated scope. An automated calculator would require separate
scope, permission review and host qualification; no executable is hidden here.

**Composition impact:** a line points to a specification, not the reverse.
`referencing_records_update` cannot imply line → specification → assessment
propagation. Operators must enumerate affected assessments when lines are edited,
added or deleted, set Review required, then recalculate/re-review. The host tests
exercise this manual path rather than pretending a cascade occurred.

**Comparability:** exact profile equality rejects known dimensional/scope
mismatches, but it is not a scientific equivalence solver. Complete reviews can
conclude incompatible, missing or incomplete. Neither Reviewed nor a valid local
content digest grants product-use permission or an environmental claim.

## Workflow operational contract

The workflow watches relevant scalar/record/relationship changes and migrations.
It directly targets `sustainability_specification` and
`sustainability_declarations` incoming relationships, at most 100 targets per
action. Each target commits separately, failures are inspectable/retryable, and
workflow writes do not trigger cascading workflows. Check target outcomes before
assuming all affected assessments were reopened.

It does not handle source-file edits, source deletion, unselected evidence or
constituent changes. Native files may be attached, but file changes need manual
impact review. Scheduled expiry findings do not rewrite historical as-of findings.
A local approval covers local facts and selected IDs, not immutable linked content.
No event, aggregation or ownership contract is invented to hide these limits.

No BOM impact rollup, footprint ranking, external sustainability integration,
regulatory classification/certification, supplier portal, custom UI, automatic
renewal, field-level confidentiality, file holds or upgrade is claimed.
These boundaries follow the explicit initial/follow-on decisions in issue #1.
