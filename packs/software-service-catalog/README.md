# Software and Service Catalog solution pack

A native, standalone catalog seed: applications, services and APIs with owning teams, repository and documentation links, license review and typed, directional dependencies with recorded evidence. No synchronization, observability, transitive impact computation, legal conclusion, approval or extension is installed.

## Delivered model

Six blueprints provide native detail/edit/table layouts, URL and Markdown controls and incoming dependency lists on every endpoint. Seven shared queues, five hourly/manual warning rules, informational setup checks and an English lexicon accompany them. Ten fictional records are **optional**.

- Catalog IDs and license identifiers use normalized, concurrency-safe uniqueness. A dependency has exactly one source and one target among applications, services and APIs, cannot point at itself and cannot be duplicated for the same type and environment.
- Ownership status and owning team, license review and licenses, and verification and evidence must agree. Addresses must be HTTP or HTTPS.
- Lifecycle is a descriptive native status: any correction is allowed, with optimistic preconditions.

Owning teams record accountability only; they are not workspace membership and grant no access. Impact is followed one step at a time through incoming dependencies.

## Build

Use Node.js 24+ and the pinned pnpm version in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm verify
```

Output: `dist/attricat.software-service-catalog-0.1.0.tar.zst` and its SHA-256 sidecar. Packaging is deterministic; the archive contains declarations only.

## Review and apply

Use an authorized **disposable** workspace for qualification. Configure CLI authentication privately; never commit session/token files.

```sh
acli solution-pack inspect --file dist/attricat.software-service-catalog-0.1.0.tar.zst
acli solution-pack plan create --file dist/attricat.software-service-catalog-0.1.0.tar.zst \
  --prefix catalog --blueprint-publication publish
# Opt in explicitly with --include-sample-data if wanted.
acli solution-pack apply PLAN_UUID
acli solution-pack checks list APPLICATION_UUID
```

There are no prerequisites, implicit extension grants or operating contexts. Exact-compatible blueprint mapping is supported. Retry the **original plan** after interruption. Created resources are ordinary workspace state: no upgrade, ownership reconciliation or migration delivery controller is provided. An administrator can undo the installation.

## Documentation

- [Domain model and consistency rules](docs/domain-model.md)
- [Capabilities and deliberately omitted follow-ons](docs/capabilities.md)
- [Manual native walkthrough](docs/walkthrough.md)
- [Verification and reproducible acceptance](docs/validation.md)
- [Vendored contract provenance](contracts/README.md)

Authoring/tooling baseline: example `6623d58`. No immutable release is published by this review change.
