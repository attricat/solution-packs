# Attricat PIM solution pack

Product enrichment with two localized content contexts, native review queues and publication checks, plus an explicitly invoked, read-only JSON export companion.

## Included

- Canonical **Product** reused from PLM; a one-to-one **Product Information** record adds marketing data without changing that master.
- **Variant**, **Brand**, **Category**, **Channel** and **Market** records; apparel and drinkware attribute profiles.
- English Web US and French Catalogue France contexts; independent localized titles, Markdown descriptions and color names.
- Editable global editorial states, 26 contextual rules, six saved review queues and native publication readiness.
- A versioned, schema-validated export containing products and all their variants, with stable ordering and no partial-success output.
- Fourteen fictional sample records, installed only when explicitly selected. The tee's French description is intentionally absent.

English/French label dictionaries follow issue #1. They do **not** add French application chrome: the tested host's UI switcher offers English and Polish. Content context and UI language are independent; see [localization and lifecycle](docs/localization-lifecycle.md).

## Build and install

Requires Node.js 24+ and pnpm. Install a compatible published `attricat.plm` application (`>=0.1.0, <0.2.0`) before you plan this archive; planning does not install prerequisites. Installing from Manage → Solutions adds a missing PLM pack first.

```sh
pnpm install --frozen-lockfile
pnpm verify
acli solution-pack inspect --file dist/attricat.pim-0.1.0.tar.zst
acli solution-pack plan create --file dist/attricat.pim-0.1.0.tar.zst \
  --prefix pim --blueprint-publication publish
```

Review the immutable plan, prerequisite Product mapping, two contexts, channel policies and enabled rules before applying its ID with `acli solution-pack apply PLAN_ID`. Add `--include-sample-data` **at planning time** only for a disposable evaluation. Samples use ordinary audit/events; other workspace automation can act on them.

A new prefix does not isolate identities stored in the reused Product master. Retry the original plan after interruption. Existing resources are not overwritten or reconciled, and there is no pack upgrade lifecycle. An administrator can undo the installation. Context mappings preserve their existing metadata; review channel/market/locale associations separately.

## Readiness and export

Use this repository revision's companion outside the archive. It requires ordinary workspace-wide `records.read` and `contexts.read`, not installation or publishing permission. Authenticate against an explicitly trusted HTTPS API (loopback HTTP is allowed for disposable tests).

After applying a reviewed **sample-selected** plan:

```sh
node scripts/sample-config.mjs reviewed-plan.json runtime.json
```

This local helper writes mappings and prints the sample Product Information IDs. For real data, prepare operator-reviewed mappings using [the runtime schema](schemas/pim-runtime-v1.schema.json); do not use fictional sample mappings. Keep credentials and mappings out of source control and the archive.

```sh
export ATTRICAT_SERVER=https://attricat.example.test
# Set ATTRICAT_TOKEN securely, or ATTRICAT_SESSION_FILE for an existing session.
node scripts/pim.mjs readiness --mapping runtime.json \
  --context pim_web_en --product PRODUCT_INFORMATION_UUID
node scripts/pim.mjs export --mapping runtime.json \
  --context pim_web_en --product PRODUCT_INFORMATION_UUID --out NEW_EXPORT.json
```

Repeat `--product` for additional products. Exit codes: **0** ready/success, **2** blocked by findings, **1** configuration/credential loading or local IO failure. Existing output is never overwritten. Export reads current editable records, not published snapshots, and does not publish or deliver anything externally.

## Boundaries

Reviewed is editorial metadata, **not** certification, an immutable approval or current channel readiness. Publication checks are live and scoped to their configured blueprints/contexts; disabling or changing them changes host behavior. No workflow writes readiness or propagates publication state. The export companion independently enforces its versioned policy.

Export performs bounded, optimistic source and membership rechecks, **not** a transactional multi-record snapshot. It can still race with changes after its last check. There is no pricing/inventory engine, syndication, external publishing, DAM implementation, PLM BOM implementation, compliance approval or background integration.

## Documentation

- [Domain model and composition](docs/domain-model.md)
- [Localization and lifecycle](docs/localization-lifecycle.md)
- [Capabilities and boundaries](docs/capabilities.md)
- [Export contract and permissions](docs/export.md)
- [Two-context walkthrough](docs/walkthrough.md)
- [Qualification and visual evidence](docs/validation.md)

MIT; see `LICENSE`. The vendored schemas in `contracts/` are MIT-licensed too; their provenance is in `contracts/README.md`.
