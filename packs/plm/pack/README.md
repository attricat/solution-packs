# Product Lifecycle Management

Create products, business revisions and a separate structured BOM for each revision. Product, Material and Supplier are shared master definitions. One BOM per revision and unique business codes are enforced.

## Release

Complete supplier, cost and copied material and supplier names and codes on every line. Release lines, then their BOM, then submit the revision for review. A different actor with record publication permission releases the revision. For an atomic release, submit first and use an ordered record batch of lines, BOM and revision, at most fifty records. Status writes require the current record timestamp.

Released content is locked. Corrections require publication permission and pure status changes, first on revision, then BOM, then lines. Approvals cover local content and copied scalar snapshots, not future master edits. Costs are entered and compared, not automatically summed. Native incoming lists show the revision structure.

## Installation and examples

Review the immutable published-blueprint plan before applying. The optional fictional dataset contains independent draft revisions A and B. B deliberately lacks supplier and cost to demonstrate drafting and release blockers. Samples can run enabled automation and remain in audit history. Retry the original plan after interruption; a fresh sample plan is not a reset.

## Boundaries

No compliance certification, automatic graph cloning, full business lifecycle, calculated rollups or field-level confidentiality. Applied resources are ordinary workspace data, with no pack-level updates or ownership. An administrator can undo the installation. Configure authorization before use; review queues and informational checks are not permission grants.