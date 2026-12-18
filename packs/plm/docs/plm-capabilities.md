# Capability audit

Reviewed and qualified against Core `683d80b1178e6215a0e44b32f47e6b1e9e5370c2`
and example `6623d58`. The old plan was written before Core #359 shipped;
this is not the old manual-only scaffold.

| Plan area | Delivered contract / decision |
| --- | --- |
| #335 local comparisons | Assessed versus target cost finding; primitive bounds and ranges in scalar schemas |
| #336 linked integrity | BOM currency against revision, snapshots against masters on release, parent openness on child writes |
| #337 release gates | Required line snapshots and supplier/cost; nonempty fully released BOM; revision with exactly one released BOM |
| #338 uniqueness | Product/material/supplier/BOM codes, product/revision and BOM/line composite keys |
| #341/#342 locks/authorization | Released local records locked against edits/deletion, explicit status-only correction, publication permission, submit/release separation |
| #343 approvals | Local content digest for released lines/BOM/revision; live linked targets are not embedded snapshots |
| #344 atomic commands | Ordinary ordered record batch for at most 50 release operations; failed operations roll back earlier ones |
| #347/#348/#351 quality | Three enabled informational rules; critical invariants in record schemas and transition conditions instead of optional rule enablement |
| #352 queues | Draft revisions, revisions awaiting independent release, draft lines |
| #353 composition | Canonical Product/Material/Supplier definitions for exact downstream reuse; this root seed has no prerequisite |
| #357 assignment | Real user/team reviewer annotation; no fake principals in samples, no actor-equals-assignee guarantee |
| #358 localization | English labels and complete noun plurals, translated status-label references, no unreviewed extra languages |
| #339/#340 | No recursive component/previous-revision graph or mixed Material/Component reference in this bounded initial slice |
| #345/#354/#355/#356 | No files, non-default contexts or publication channels needed; business release is not channel publication |
| #346 confidentiality | No field-level security is shipped by Core; use ordinary whole-record permissions and do not store mixed-access sensitive content |
| #349/#350 | No dependent mutation workflow needed: locked snapshots are intentional historical facts, not synchronized master copies |

The initial six-blueprint scope expressly defers Variant, Collection, Season,
Component, Specification, Sample, the eight-stage business lifecycle, automatic
cloning and calculated rollups. Core's comparison engine is not a sum/rounding
engine, and record approvals do not hash an arbitrary relationship graph.
No generic gap is invented or treated as shipped: these are documented
follow-on scopes in [Core #298](https://github.com/attricat/attricat/issues/298)
and repository #1, not missing baseline pack syntax.

Current Core enforces the generic validators across API, CLI, workflows,
restores, migrations and extension writes. Pack qualification exercises its
chosen definitions on real API paths and atomic batches; it does not claim
that running local JSON Schema lint independently proves every Core writer.
The pack introduces no custom writer, executable validator, extension or UI.
