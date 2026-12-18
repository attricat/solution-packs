# Maintenance and Asset Management solution pack

A native, standalone MRO seed: physical assets and locations, manually assigned maintenance work, inspections, operational spare-part references and recorded usage. No extension or recurring-work generator is installed.

## Delivered model

Seven blueprints provide native detail/edit/table layouts, Markdown instructions/findings and incoming maintenance-history lists. Six shared queues, five hourly/manual warning rules, fourteen informational setup checks and an English lexicon accompany them. Eight fictional records and one harmless technical text are **optional**.

- Asset and Location parents are single-parent acyclic trees, including concurrent writes.
- Six business identifiers use normalized, blueprint-family uniqueness.
- Work Order → Plan and Inspection → Work Order must agree on the Asset. Completion cannot precede the recorded start; usage quantities must be positive and units must agree with the operational part reference.
- Membership-validated user/team assignments replace free-text responsibility. Active plans require responsibility; starting/completing work requires an assignee and start date. No user IDs are shipped.
- Completion and cancellation require their respective facts. Terminal statuses cannot reopen, but **other fields and files remain editable**. Inspection outcomes are not approvals; an inspection can follow completion.

This is not inventory accounting, fitment clearance, controlled-document release, regulated approval, immutable history, a notification system or a scheduling engine. Recorded assignments do not grant access or guarantee ongoing membership. Later linked-record changes produce live findings rather than rewriting dependents.

## Build

Use Node.js 24+ and the pinned pnpm version in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm verify
```

Output: `dist/attricat.mro-0.1.0.tar.zst` and its SHA-256 sidecar. Packaging is deterministic; the archive contains declarations and the optional synthetic attachment, not authoring instructions, scripts, tests or credentials.

## Review and apply

Use an authorized **disposable** workspace for qualification. Configure CLI authentication privately; never commit session/token files.

```sh
acli solution-pack inspect --file dist/attricat.mro-0.1.0.tar.zst
acli solution-pack plan create --file dist/attricat.mro-0.1.0.tar.zst \
  --prefix mro --blueprint-publication publish
# Opt in explicitly with --include-sample-data if wanted.
# Review the returned immutable plan, mappings, warnings and enabled rules.
acli solution-pack apply PLAN_UUID
acli solution-pack checks list APPLICATION_UUID
```

There are no prerequisites, implicit extension grants or operating contexts. Exact-compatible blueprint mapping is supported, including self-references and hyphenated codes; matching names or version numbers alone do not establish compatibility. Retry the **original plan** after interruption. A different prefix does not reset sample reservations. Created resources are ordinary workspace state: no upgrade, ownership reconciliation or migration delivery controller is provided. An administrator can undo the installation.

## Qualification

After fixing a file policy that refused PDFs, the exact review archive was requalified on a fresh disposable instance: 25 offline tests, 12 business and 10 additional host groups, a real PDF/text/image upload regression suite, 11 installation groups, all 14 setup checks and a repeated storage-failure recovery. Native queues, scheduled findings, partial-storage-failure recovery and light/dark UI evidence are recorded in [verification](docs/validation.md). Final screenshots use the supporting generic [Core date-label fix #382](https://github.com/attricat/attricat/pull/382); runtime pins are explicit rather than implied by the pack version.

## Documentation

- [Domain model and shared boundaries](docs/domain-model.md)
- [Capabilities and deliberately omitted follow-ons](docs/capabilities.md)
- [Manual native walkthrough](docs/walkthrough.md)
- [Verification and reproducible acceptance](docs/validation.md)
- [Vendored contract provenance](contracts/README.md)

Authoring/tooling baseline: example `6623d58`; private guide/index reviewed at `5fc6169`. Qualification pins and evidence are recorded separately from these authoring references. No immutable release is published by this review change.
