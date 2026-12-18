# Parts & Compatibility solution pack

`attricat.parts-compatibility` **0.1.0** implements
[Core #300](https://github.com/attricat/attricat/issues/300): technical parts,
equipment uses, qualified fitments and directional replacement assertions.

Seven native blueprints, structured numeric/text specifications, unique business
keys, linked scope checks, controlled review, local content approvals/locks,
direct-dependent re-review automation, three review searches and eighteen
fictional opt-in records. No extension, custom UI or safety certification.

- [Domain model and composition](docs/domain-model.md)
- [Business walkthrough](docs/walkthrough.md)
- [Capability and automation boundaries](docs/capabilities.md)
- [Qualification and reproducible tests](docs/validation.md)

## Build and inspect

Use Node.js 24+ and pinned pnpm:

```sh
pnpm install --frozen-lockfile
pnpm verify
acli solution-pack inspect --file dist/attricat.parts-compatibility-0.1.0.tar.zst
acli solution-pack plan create --file dist/attricat.parts-compatibility-0.1.0.tar.zst \
  --prefix parts --blueprint-publication publish
acli solution-pack plan get <plan-id>
```

Review every immutable action, mapping and warning before applying the exact ID:

```sh
acli solution-pack apply <plan-id>
acli solution-pack checks list <application-id>
acli lexicon report --language en
```

Add `--include-sample-data` only to a plan for a disposable evaluation workspace.
Samples are ordinary records, can trigger automation and remain in audit/event
history. Retry the original plan to resume; creating a new sample plan is not a
reset. Archive identity/digests are generated; only declared files are packaged.
CI artifacts are for review, not a published release.

This standalone seed has no prerequisites. Manufacturer and Part definitions
are canonical for exact downstream reuse; no automatic duplicate master
creation or prerequisite installation is implied. Applied resources are ordinary
workspace data, not managed pack objects. No resource updates, schema migrations
or reconciliation. An administrator can undo the installation.

## Runtime baseline

Aligned with example `6623d58` and unmodified Core schemas at
`683d80b1178e6215a0e44b32f47e6b1e9e5370c2`. Deploy
[Core PR #378](https://github.com/attricat/attricat/pull/378) for native status
controls with conditional transitions; backend enforcement already works.

The enabled workflow is bounded, asynchronous and direct-only. It does not
calculate compatibility or discover every relevant technical dependency.
Operators must link every specification they reviewed and manually assess newly
added/unlinked evidence and deletion impacts. Read the capability boundaries
before enabling this business process. No production testing.

Generic authoring guides live in
[attricat/solution-packs](https://github.com/attricat/solution-packs).
MIT; see `LICENSE`. The vendored schemas in `contracts/` are MIT-licensed too; their provenance is in `contracts/README.md`.
