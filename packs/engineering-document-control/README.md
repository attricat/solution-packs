# Engineering Document Control solution pack

A native, standalone document-control seed: documents, business revisions with one principal PDF, change requests, review records and transmittals of exact released revisions. No extension, CAD processor, delivery service or electronic signature is installed.

## Delivered model

Five blueprints provide native detail/edit/table layouts, Markdown notes and incoming history lists. Nine shared queues, five hourly/manual warning rules, informational setup checks and an English lexicon accompany them. Seven fictional records and two harmless PDFs are **optional**.

- Document numbers, revision labels per document, and request, review-record and transmittal numbers use normalized, concurrency-safe uniqueness. Predecessor history is acyclic and stays within one document.
- Revisions move Draft → In Review → Approved → Released → Superseded. Approval needs record publication permission, a different person from the submitter, an approved review record and no pending one.
- Approval records a native content digest; a later change to the approved content voids it back to Draft in the same transaction.
- Released revisions lock content and file, cannot be deleted, and hold the file for ten years. Only one revision per document can be current, enforced by a database unique key; supersession and successor release can commit in one atomic batch.
- Change-request decisions are independent of the submitter; implementation needs a released revision. Transmittals send only Released revisions and lock when sent.
- Reviewers and requesters are membership-validated user/team principals. No user IDs are shipped.

This is not an electronic signature, certification, legal hold policy, external delivery or acknowledgement, or a notification system. Packs cannot create roles: administrators decide who holds publication permission. Superseding a revision never rewrites earlier transmittals; a warning finding lists them.

## Build

Use Node.js 24+ and the pinned pnpm version in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm verify
```

Output: `dist/attricat.engineering-document-control-0.1.0.tar.zst` and its SHA-256 sidecar. Packaging is deterministic; the archive contains declarations and the two optional sample PDFs, not authoring instructions, scripts, tests or credentials.

## Review and apply

Use an authorized **disposable** workspace for qualification. Configure CLI authentication privately; never commit session/token files.

```sh
acli solution-pack inspect --file dist/attricat.engineering-document-control-0.1.0.tar.zst
acli solution-pack plan create --file dist/attricat.engineering-document-control-0.1.0.tar.zst \
  --prefix documents --blueprint-publication publish
# Opt in explicitly with --include-sample-data if wanted.
# Review the immutable plan, warnings and enabled rules.
acli solution-pack apply PLAN_UUID
acli solution-pack checks list APPLICATION_UUID
```

There are no prerequisites, implicit extension grants or operating contexts. Exact-compatible blueprint mapping is supported. Retry the **original plan** after interruption. A different prefix does not reset sample reservations. Created resources are ordinary workspace state: no upgrade, ownership reconciliation or migration delivery controller is provided. An administrator can undo the installation.

## Documentation

- [Domain model, lifecycle and authority](docs/domain-model.md)
- [Capabilities and deliberately omitted follow-ons](docs/capabilities.md)
- [Manual native walkthrough](docs/walkthrough.md)
- [Verification and reproducible acceptance](docs/validation.md)
- [Vendored contract provenance](contracts/README.md)

Authoring/tooling baseline: example `6623d58`. Qualification pins and evidence are recorded separately from these authoring references. No immutable release is published by this review change.
