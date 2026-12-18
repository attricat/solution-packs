# DAM — Digital Asset Management

A standalone Attricat seed for registering media, recording license terms, organizing collections and conducting controlled review. **Recorded rights are not legal clearance.** Approval is not a promise that a proposed use is permitted.

## Included

- Five native blueprints: Digital Asset, Collection, License, Rights Holder and Rendition.
- General-media Core files, searchable metadata, reusable licenses and incoming relationship views.
- Independent, permissioned asset approval; locked approved content; content-bound license review and rendition registration.
- Six warning rules, six shared searches and one bounded license-change workflow.
- English labels, ten informational setup checks, and twelve opt-in fictional records with one harmless bundled text file.

No extension, prerequisite pack, external connector, custom rights calculator, rendition generator, retention hold or license-based download restriction is installed. Rights and lifecycle facts are default-context-only. A business Rendition is an existing file registered against its source, not a Core processing variant.

## Build and inspect

Use Node.js 24+ and the pinned pnpm version in `package.json`:

```sh
pnpm install --frozen-lockfile
pnpm verify
acli solution-pack inspect --file dist/attricat.dam-0.1.0.tar.zst
acli solution-pack plan create --file dist/attricat.dam-0.1.0.tar.zst \
  --prefix dam --blueprint-publication publish
```

Review the returned immutable plan, enabled automation, mappings, conflicts and file policies before applying its ID. Add `--include-sample-data` only for an explicitly disposable demonstration. Credentials belong in the CLI environment/session file, never this repository or archive.

This is an initial-install seed. It does not upgrade, reconcile or own the ordinary resources it creates. An administrator can undo the installation. Retry the original plan after interruption; a new plan cannot reserve the same sample dataset again. See [validation](docs/validation.md) for tested installation and recovery behavior.

## Documentation

- [Domain model, lifecycle and composition](docs/domain-model.md)
- [Capabilities and boundaries](docs/capabilities.md)
- [Registration-to-recorded-use walkthrough](docs/walkthrough.md)
- [Verification and test evidence](docs/validation.md)

The declaration-only archive is built from `pack/`. Tests, host acceptance utilities and screenshots stay outside it. Authoring policy lives in the [solution-packs guide](https://github.com/attricat/solution-packs/blob/main/docs/solution-packs.md); vendored schema provenance is in [contracts/README.md](contracts/README.md).
