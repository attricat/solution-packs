# Museum and Collections solution pack

A native, standalone collections-management seed for internal use: collection objects, accessions, creators and competing attributions, provenance events, parties, locations, movements, exhibitions, incoming and outgoing loans and condition reports. No extension, public publishing, valuation, import, signature or notification service is installed.

## Delivered model

Twelve blueprints provide native detail/edit/table layouts, Markdown narratives, image-only photographs, evidence files and incoming object histories. Seven shared queues, five hourly/manual warning rules, informational setup checks and an English lexicon accompany them. Nineteen fictional records are **optional**.

- Object, accession, location, classification, exhibition, loan and condition-report numbers use normalized, concurrency-safe uniqueness.
- Owned objects are accessioned only after a recorded accession; borrowed objects cannot carry one. Competing attributions remain separate records; firm or disputed assessments need rationale, date and assessor.
- Provenance keeps explicit date text, ranges, precision and certainty. Loans keep ordered periods, distinct parties and any exhibition inside the loan period; reports and loan movements must concern one of the loan's objects.
- Recording accessions, verifying provenance, activating and closing loans, reopening reports and deaccessioning need record publication permission. Outgoing activation needs a completed condition report; closure needs two completed reports and finished movements. Final records lock.
- A movement and the object's current location can commit together in one atomic batch.

Overlapping loans of one object are not prevented and must be checked manually. Core has no attribute-level read restriction: anyone who can read a record reads all of it. Restrict whole blueprints with blueprint-family grants; a scoped viewer test is part of qualification.

## Build

Use Node.js 24+ and the pinned pnpm version in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm verify
```

Output: `dist/attricat.museum-collections-0.1.0.tar.zst` and its SHA-256 sidecar. Packaging is deterministic; the archive contains declarations only, not authoring instructions, scripts, tests or credentials.

## Review and apply

Use an authorized **disposable** workspace for qualification. Configure CLI authentication privately; never commit session/token files.

```sh
acli solution-pack inspect --file dist/attricat.museum-collections-0.1.0.tar.zst
acli solution-pack plan create --file dist/attricat.museum-collections-0.1.0.tar.zst \
  --prefix collections --blueprint-publication publish
# Opt in explicitly with --include-sample-data if wanted.
# Review the immutable plan, warnings and enabled rules.
acli solution-pack apply PLAN_UUID
acli solution-pack checks list APPLICATION_UUID
```

There are no prerequisites, implicit extension grants or operating contexts. Exact-compatible blueprint mapping is supported. Retry the **original plan** after interruption. Created resources are ordinary workspace state: no upgrade, ownership reconciliation or migration delivery controller is provided. An administrator can undo the installation.

## Documentation

- [Domain model, lifecycle, access and boundaries](docs/domain-model.md)
- [Capabilities and deliberately omitted follow-ons](docs/capabilities.md)
- [Manual native walkthrough](docs/walkthrough.md)
- [Verification and reproducible acceptance](docs/validation.md)
- [Vendored contract provenance](contracts/README.md)

Authoring/tooling baseline: example `6623d58`. Qualification pins and evidence are recorded separately from these authoring references. No immutable release is published by this review change.
