# Maintenance and Asset Management

Register physical assets and locations, maintain single-parent acyclic hierarchies, define maintenance plans, manually assign and execute work orders, record inspections and inspect linked maintenance history. Operational spare parts and positive part-usage records do not represent inventory, purchasing or compatibility clearance.

## Integrity and assignment

Asset, location, plan, order, inspection and part-reference identifiers are unique within their blueprint families after text normalization. Direct work-order and inspection links must agree on the asset; recorded usage units must match the part reference. Completion cannot precede the recorded start. Default-context edits keep physical structure distinct from workspace operating contexts.

Draft plans and open orders may be unassigned. Active plans need a workspace user or team; in-progress and completed work orders need an assignee and start date. New or changed assignments are membership-validated and confer no permissions or notifications. Existing assignments survive later membership changes and do not certify continuing eligibility. Inspections require an inspector assignment, date, findings and an outcome.

## Operational lifecycle

Assets start Active, can move to Out of service and back, and may retire. Plans start Draft, activate or retire, and active plans may retire. Orders start Open, move to In progress before Completed, or cancel with a reason. Completion requires a date and summary. Inspection Pass, Fail and Inconclusive are outcomes, not approvals.

Terminal statuses have no outgoing edges, but other fields remain editable under ordinary record authorization and validation. No reviewer role, signature, lock, content approval or immutable historical snapshot is installed. An inspection may be recorded after work completion; no hidden completion gate requires it first.

## Findings and boundaries

Five enabled hourly rules report overdue work and live linked-data inconsistencies. A linked source can change later without rewriting dependents: inspect findings and review affected records before further edits. Saved queues use literal filters; overdue dates are evaluated by the live rule. There is no automatic order generation, meter trigger, outbound notification, inventory balance, mobile client, context creation, controlled-document release or integration with another pack.

## Labels and files

The pack supplies English labels and context-qualified physical Asset, Location and maintenance Inspection terms. The native interface resolves labels with language fallback; filters and JSON data retain stable status codes. Workspace-authored translations survive seed application, while another seed can refresh a shared pack-origin term. Review shared vocabulary when composing catalogs.

Technical, completion and inspection files use ordinary native storage and authorization, limited to PDF, plain text, PNG, JPEG and WebP by the blueprint and a maximum of 16 MiB per file; host limits may be lower. Files and notes remain editable after completion. Attachments are not controlled-document releases or protected evidence snapshots.

## Installation and samples

Review immutable mappings, enabled rules, native file policy and sample warnings before apply. Eight optional fictional records form a small DAG and include one harmless technical text. Assets start Active, the plan Draft and orders Open; actual assignments are selected after installation and no user IDs are embedded. Retry the original plan rather than attempting to reserve the dataset again. Created resources are ordinary workspace state, with no seed upgrade or ownership controller. An administrator can undo the installation.