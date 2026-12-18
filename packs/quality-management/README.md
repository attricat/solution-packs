# Quality Management solution pack

A native Quality Management seed: one numeric characteristic per specification revision, recorded inspections and test results, nonconformance review and corrective-action closure with evidence. It reuses the PLM pack's Product, Product Revision and Supplier (with their BOM, BOM Item and Material closure). No extension, laboratory connector or sampling engine is installed.

## Delivered model

Five local blueprints provide native detail/edit/table layouts, Markdown evidence fields and incoming traceability lists. Eight shared review queues, seven hourly/manual warning rules, informational setup checks and an English lexicon accompany them. Eight fictional records are **optional**.

- Six PLM definitions are reused **unchanged** through the `attricat.plm` prerequisite (`>=0.1.0, <0.2.0`); install and qualify PLM first. The web install adds a missing PLM pack automatically.
- Specification code/revision-label pairs and inspection, result, nonconformance and action codes use normalized, concurrency-safe uniqueness.
- Limits are ordered and bounded. A Pass lies within both inclusive copied limits; a Fail lies strictly outside them. Results copy the selected specification's code, revision, method, unit and limits exactly.
- Inspections, results and nonconformances must agree on specification, Product Revision, Supplier and inspection. Nonconformances list only recorded failures from their own inspection.
- Explicit status graphs with completeness gates: an inspection starts only against an Active specification and completes only when every result is Recorded; a nonconformance resolves only when every corrective action is Closed; closure needs a non-future date.
- Active/Superseded specifications, Completed inspections, Recorded results, Resolved nonconformances and Closed actions are locked. Activation, completion, resolution, closure and every correction edge require `records.publish`.
- Membership-validated user/team inspector, reviewer and responsible fields replace free-text labels. No user IDs are shipped; the sample action starts unassigned.

This is not a certification, regulated electronic signature, content-bound approval, retention guarantee, automatic result calculation or cross-record orchestration. Named reviewers route work; they are not exclusive authorizers. Later edits to still-editable linked records produce live findings rather than rewriting dependents.

## Build

Use Node.js 24+ and the pinned pnpm version in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm verify
```

Output: `dist/attricat.quality-management-0.1.0.tar.zst` and its SHA-256 sidecar. Packaging is deterministic; the archive contains declarations only, not authoring instructions, scripts, tests or credentials.

## Review and apply

Use an authorized **disposable** workspace for qualification with a compatible PLM installation. Configure CLI authentication privately; never commit session/token files.

```sh
acli solution-pack inspect --file dist/attricat.quality-management-0.1.0.tar.zst
acli solution-pack plan create --file dist/attricat.quality-management-0.1.0.tar.zst \
  --prefix quality --blueprint-publication publish
# Opt in explicitly with --include-sample-data if wanted.
# Review the immutable plan: six prerequisite maps, five creates, warnings and rules.
acli solution-pack apply PLAN_UUID
acli solution-pack checks list APPLICATION_UUID
```

Prerequisite mappings are host-authoritative and cannot be overridden explicitly; a missing or incompatible PLM installation blocks the plan. Exact-compatible mapping of the five local blueprints is supported. Retry the **original plan** after interruption. Sample codes reserve identities in the shared PLM masters; a different prefix does not reset them. Created resources are ordinary workspace state: no upgrade, ownership reconciliation or migration delivery controller is provided. An administrator can undo the installation.

## Documentation

- [Domain model, lifecycle and authority](docs/domain-model.md)
- [Capabilities and deliberately omitted follow-ons](docs/capabilities.md)
- [Manual native walkthrough](docs/walkthrough.md)
- [Verification and reproducible acceptance](docs/validation.md)
- [Shared PLM definition hashes](docs/shared-blueprints.json)
- [Vendored contract provenance](contracts/README.md)

Authoring/tooling baseline: example `6623d58`. Qualification pins and evidence are recorded separately from these authoring references. No immutable release is published by this review change.
