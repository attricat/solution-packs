# Attricat Solution Packs

Attricat's public solution packs, the starter template they are copied from,
and the pack-authoring documentation. Everything here is MIT licensed, except
the third-party material listed in [`LICENSE`](LICENSE).
**Keep Core generic. Make Solution Packs opinionated.**

## Layout

| Folder | Contents |
| --- | --- |
| [`template/`](template/) | The starter pack every pack is copied from: Node.js build, lint, tests and pinned schemas |
| `packs/<name>/` | Domain and demonstration packs, each a self-contained pnpm project |
| `packs/<name>.md` | One page per pack: status, plan, blueprints, Core dependencies |
| [`docs/`](docs/) | Authoring guides |

## Building a pack

Each pack folder builds on its own with Node.js 24 and pnpm:

```sh
cd packs/plm
pnpm install
pnpm verify
```

`pnpm verify` lints the pack, runs its tests and writes the archive to
`dist/<id>-<version>.tar.zst`. CI runs `pnpm verify` for every pack a change
touches and uploads the built archive.

## Releases

Each pack is released on its own, from a tag named `<folder>-v<version>`, such
as `plm-v0.1.0` for `packs/plm` version 0.1.0:

1. Bump `version` in the pack's `package.json` and in
   `pack/solution-pack.template.json`, and update `pack/RELEASE_NOTES.md`.
2. Run `pnpm verify` in the pack folder and merge the change to `main`.
3. Tag the merge commit and push the tag:
   `git tag plm-v0.1.0 && git push origin plm-v0.1.0`.

The [release workflow](.github/workflows/release.yml) checks that the folder
exists and that its `package.json` version matches the tag, runs `pnpm verify`,
and creates a GitHub release with the `.tar.zst` archive attached. The
archive's SHA-256 is in the release notes and the job summary; registry entries
refer to the release by tag, asset name and that digest.

Attricat's web install picks packs from the registry, installs any
prerequisite packs first and can undo an installation. A built archive can also
be uploaded directly with `acli`.

## Packs

All eleven domain packs are implemented and qualified against Attricat Core;
none has a published release yet. Each page records the pack's status,
blueprints, delivered or planned controls, Core dependencies and boundaries,
with links to its domain issue in `attricat/attricat`.

The plans were written on 2026-10-02 against open Core issues under
[attricat#359](https://github.com/attricat/attricat/issues/359). Those issues
were all completed by 2026-10-05; see [Core dependencies](packs/core-dependencies.md).

**Product and engineering**

- [PLM](packs/plm.md): product revisions, each with its own bill of materials.
- [PIM](packs/pim.md): products and variants enriched per channel and market, with readiness review and JSON export.
- [Parts compatibility](packs/parts-compatibility.md): which parts fit which equipment, and reviewed substitutes.
- [Engineering document control](packs/engineering-document-control.md): document revisions, change requests, approvals, and transmittals.

**Supply chain and compliance**

- [Supplier & compliance](packs/supplier-compliance.md): supplier qualification from certificates, declarations, and recorded assessments.
- [Materials sustainability](packs/materials-sustainability.md): material composition and environmental declarations, reviewed before use.
- [Quality management](packs/quality-management.md): inspections, test results, nonconformances, and corrective actions.

**Operations**

- [MRO](packs/mro.md): assets, locations, maintenance plans, work orders, inspections, and spare-part usage.
- [Software & service catalog](packs/software-service-catalog.md): applications, services, and APIs with owners, licenses, and dependencies.

**Media and collections**

- [DAM](packs/dam.md): digital assets, collections, renditions, and license-reviewed approval.
- [Museum & collections](packs/museum-collections.md): accessions, attribution, provenance, movements, loans, exhibitions, and condition.

**Demonstration**

- [Car dealership](packs/car-dealership.md): vehicle stock, models and brands, market pricing and reviewed web listings, with the reference fixture generator.
- [Inventory](packs/inventory.md): stock levels per product kept by goods receipts (PZ), goods issues (WZ) and production orders that reserve materials on approval, with unit conversions, reversals and a fixture generator.
- [Cutting demo](packs/cutting-demo/): a fictional workshop cutting steel profiles and plates, for developing and testing the cutting planner extension.

**Template**

- [`template/`](template/):
  the starting point for every pack (`attricat.solution-pack-example` 0.1.0,
  [attricat#166](https://github.com/attricat/attricat/issues/166)). It ships
  Item and Category blueprints, the Node.js build and lint tooling and pinned
  schemas.

### Adding a pack

Copy `template/` to `packs/<name>/`, record its domain issue in
`attricat/attricat` and its implementation plan as an issue in this
repository, then add a page under `packs/` following the existing pages and
link it above. Update the page when the plan changes, and record the version
when the pack ships a release.

Give the pack a 48×48 `icon.svg` in its folder, in the style of the others:
a rounded square in its category's colour with a white line glyph. The
registry entry names it as `packs/<name>/icon.svg`. It is not packaged.

## Authoring documentation

Pack-authoring documentation lives in this repository. The Attricat docs site
covers installing and operating packs, not authoring them.

- [Solution-pack authoring reference](docs/solution-packs.md)
- [Sample-data authoring and trust contract](docs/solution-pack-sample-data.md)
- [Fixture generators](docs/solution-pack-fixture-generators.md): loading demonstration and test data into a running instance
- [Future design ideas — not implemented](docs/solution-packs-future.md)
- [Documentation boundaries and provenance](docs/README.md)
- [Blueprint authoring](https://github.com/attricat/attricat/blob/d1b5816f08b3c0016ed20e5206c2420cb35545b0/docs/blueprints.md)
- [Working template and build tooling](template/)

The guides track the JSON schemas pinned in the template's
[`contracts/`](template/contracts/README.md)
directory, which records the exact Core revision of each schema.

## License

MIT; see [`LICENSE`](LICENSE), which also lists the third-party material that
keeps its own licence.
