# Attricat Car Dealership Pack

A solution pack for a multi-brand car dealer: vehicle stock, model and brand
reference data, market pricing for Poland and Germany, and reviewed web
listings published per channel. A fixture generator in `generator/` loads a
500-vehicle demonstration catalogue into a workspace where the pack is applied.

The pack targets Attricat's shipped solution-pack v1 contract and was created
from the [template](../../template/).

## What the pack installs

| Resource | Contents |
| --- | --- |
| Blueprints | `vehicle`, `model`, `brand`, `automotive_group`, `body_type` (a tree), `fuel_type`, `paint_colour`, `equipment`, `showroom`, and the `seo` and `dimensions` mixins |
| Contexts | `pl` and `de` markets, each with a `*_web` publication channel that requires a main photo, an approved listing and a valid record |
| Rules | web listing readiness (the channel gate), photo, description, Polish meta description, inspection due, stale price, expired reservation, unique plate, sold date (enforcing), model description and model stock |
| Workflows | tag sold vehicles for handover, flag price changes, feature a vehicle (manual), tag stock of discontinued models |
| Saved searches | electric cars available, reserved, listings awaiting review, my vehicles, Polish discounts, low-mileage used cars, body style browser |
| Workspace | Explore navigation for every record blueprint and English/Polish lexicon entries, including plural forms |

Vehicles exercise most blueprint features: two status attributes (sale status
with transition conditions, permission and role requirements, a lock and file
retention; listing review with an approval, separation of duties and automatic
voiding), unique keys, JSON Schema and cross-record checks, choice lists,
contextual and channel-only values, user and team assignments, single and
multi-file attributes, mixins, a tabbed and accordion detail view, three-hop
table columns, image thumbnails and a Browse-by tree.

## Quick start

Install Node.js 24+ and pnpm (the version is pinned in `package.json`).

```sh
pnpm install --frozen-lockfile
pnpm verify   # lint, tests (including generator data tests) and build
```

The build writes `dist/attricat.car-dealership-0.1.0.tar.zst` and its
checksum. Only files the manifest template declares enter the archive; the
generator, its images and this README never do.

## Install, then load fixtures

Use a current `acli` built from Attricat, signed in as a workspace
administrator. For a local worktree, take the API port from its `.worktree`
file.

```sh
export ATTRICAT_SERVER="http://127.0.0.1:${API_PORT:?Set API_PORT first}/api"
acli solution-pack inspect --file dist/attricat.car-dealership-0.1.0.tar.zst
acli solution-pack plan create --file dist/attricat.car-dealership-0.1.0.tar.zst \
  --prefix cars --blueprint-publication publish
acli solution-pack plan get <plan-id>
acli solution-pack apply <plan-id>
```

The pack must be applied with `--blueprint-publication publish`, because its
Explore navigation and rules need published blueprints.

To install the pack and load the demonstration catalogue into a started
development worktree in one step, see [generator/README.md](generator/README.md):

```sh
pnpm fixtures --worktree ~/projects/attricat/attricat/tasks/<worktree>
```

A plan never updates an existing blueprint, so a changed pack must be applied
with a new prefix. Blueprints cannot be deleted; iterate against a disposable
workspace or throwaway prefixes such as `carsdev1`.

## Known host constraints

- Standalone rule predicates name other blueprints by their pack-local code
  (`blueprint_code = "vehicle"`), not by logical key.
- A table column through the blueprint's own hierarchy (`parent.name` on
  `body_type`) makes planning report a dependency cycle, so the body style
  table omits the parent column.
- Statuses declare only the initial values that real processes start with;
  the generator reaches `preparation` through `incoming`.

## Repository layout

```text
pack/                      Source content allowed into the archive
  solution-pack.template.json
  blueprints/              Record blueprints and mixins
  contexts/                Markets and web listing channels
  rules/                   Data-quality rules, enabled on installation
  workflows/               Event and manual workflows
  saved-searches/          Workspace saved searches
  workspace/               Explore navigation and lexicon
  setup/, checks/          Setup checklist and post-apply checks
generator/                 Fixture generator (not packaged)
  generate.mjs             Command line entry point
  lib/                     API client, runtime, dev sign-in and pack install
  scenarios/               Fixture scenarios, such as showroom
  data/                    Brands, models, vehicles and PDF builder
  assets/                  Body style images and their attribution
scripts/pack.mjs           Build and lint tool
tests/                     Packaging and generator tests
contracts/                 Pinned, unmodified upstream JSON schemas
```

## Canonical references

Contract snapshot: `attricat/attricat@683d80b1178e6215a0e44b32f47e6b1e9e5370c2`.

Pack-specific development instructions live in the
[attricat/solution-packs](https://github.com/attricat/solution-packs)
repository. The Attricat docs site covers installation and operation, not
pack authoring.

- [Solution-pack authoring reference](https://github.com/attricat/solution-packs/blob/main/docs/solution-packs.md)
- [Blueprint authoring](https://github.com/attricat/attricat/blob/main/docs/blueprints.md)

MIT; see `LICENSE`. The vendored schemas in `contracts/` are MIT-licensed too; their provenance is in `contracts/README.md`.
The generator's vehicle photos keep their own licences (CC BY-SA 4.0, one
CC0); credits are in `generator/assets/ATTRIBUTION.md`.
