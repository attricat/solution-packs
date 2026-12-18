# Fixture generator

The generator loads fixture data into a workspace where this pack is already
applied. It writes through the public Attricat API, like any other client, so
every record passes the pack's validation, status transitions, rules and
workflows. It is development tooling: it is not part of the pack archive and
never runs during installation.

Use it on a disposable development workspace. It refuses non-local targets
unless `ALLOW_NON_LOCAL_GENERATOR_TARGET=1` is set.

## Run it against a started Attricat worktree

With the worktree running (`just setup`, then `just dev`) and this repository's
dependencies installed (`pnpm install`), one command builds and applies the
pack, then loads the fixtures:

```sh
pnpm fixtures --worktree ~/projects/attricat/attricat/tasks/<worktree>
```

- `--worktree` reads the API port from the worktree's `.worktree` file. Use
  `ATTRICAT_SERVER=http://127.0.0.1:<port>/api` instead to name a server
  directly.
- Without `ATTRICAT_TOKEN`, the generator signs in with the server's sample
  owner account (Attricat development servers enable them with
  `ATTRICAT_SAMPLE_ACCOUNTS`) and creates a seven-day `fixture-generator`
  token with only the permissions it needs. The token is cached in
  `.generator-state/` and reused.
- `pnpm fixtures` passes `--install`: when no blueprint with the prefix exists,
  it builds `dist/` and applies the pack with `--blueprint-publication publish`.
  An existing installation is used as it is; a pack change needs a new
  `--prefix` or a reset database (`just reset-db` in the worktree).
- The default prefix is `cars`. Pass `--prefix` to load another copy.

To run with your own token instead, give it these permissions (plus
`solution_packs.manage` for `--install`):

```sh
acli token create --label car-fixtures --permissions '["blueprints.read","blueprints.write","contexts.read","records.read","records.write","records.publish","rules.read","rules.manage","members.manage"]' | jq -r .secret
ATTRICAT_TOKEN=cat_pat_... node generator/generate.mjs --prefix cars --worktree <path>
```

The run is checkpointed under `.generator-state/`. Rerun with `--resume` after
an interruption or failure; `--status` shows the checkpoint and `--dry-run` the
planned counts. A second dataset in the same workspace needs another `--seed`
(VINs and stock numbers are unique keys) or another pack prefix.

## Scenarios

A scenario is a module in `scenarios/` that exports `profiles`, `plan` and an
ordered list of resumable `phases`. Add a module and register it in
`generate.mjs` to model another business situation, such as an end-of-year
clearance or a fleet sale, without changing the pack.

### `showroom` (default)

Europa Motors, a fictional dealer with showrooms in Warsaw, Kraków, Berlin and
Munich, selling ten European brands. Profiles: `micro` (50 vehicles, one per
model) and `small` (500 vehicles, the default).

- 156 reference records: 6 automotive groups, 10 brands, 54 models (4 are
  announced and have no stock yet), a 12-node body style tree, 6 fuel types,
  40 paint colours, 24 equipment items and 4 showrooms. Real brand, model and
  paint names with rounded, indicative specifications.
- Vehicles are spread evenly: 50 per brand and 10 per model. Conditions and
  sale statuses repeat in fixed ratios (40% new, 10% demonstrators, 40% used,
  10% certified; 55% available, 15% reserved, 15% sold, 10% incoming, 5% in
  preparation).
- Names and descriptions are translated in the Poland and Germany contexts,
  Polish prices are in PLN, and web headlines are written per channel.
- Body style illustrations, model brochures and inspection reports for
  certified vehicles are uploaded as files.
- Some vehicles reach their status through recorded transitions (received,
  prepared, released, reserved and sold), discounts are applied as later edits
  that start the price workflow, and some listings wait for review. The owner
  account submitted them, so only another administrator may approve them.
- Five sales teams and per-showroom managers are created, and vehicles are
  assigned to teams or users.
- Reusable attributes are attached where they apply: towing capacity, an
  extended warranty and battery health group for certified and used electric
  cars, and fleet numbers.
- Approved, available listings with photos are published to both web channels.
  Incoming vehicles have no photo or description, a duplicated registration
  plate and upcoming models produce rule findings, and every enabled rule is
  run once at the end.

## Tests

`pnpm test` checks the generator's data without a server: even distribution,
deterministic output, valid VINs, consistency with the blueprint checks and
valid PDFs.
