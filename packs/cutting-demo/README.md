# Attricat cutting demo pack

A fictional workshop that cuts steel profiles on a saw and plates on a
guillotine, laser and plasma, for developing and testing the
[cutting planner extension](https://github.com/attricat/attricat-extension-cutting-planner):
customer orders and lines, products whose specification is a profile cut to
length, cut elements (with a rotation flag, and one shaped part), bars,
sheets and remnants received into stock with goods receipts, machines with
their cutting settings, and production orders with material and output
lines. Stock levels are balances: receipts raise them, and completing a
production order consumes its materials and receives its products,
remnants and scrap.

- `pack/`: the pack sources; `pnpm verify` lints, tests and builds
  `dist/attricat.cutting-demo-<version>.tar.zst`. Local lint is not
  authoritative: inspect the archive with `acli solution-pack inspect`.
- `generator/sample-data.mjs`: writes the sample records (`pnpm generate`).
- `extensions/cutting-planner.json`: the extension configuration for this
  pack when it is applied with the prefix `cut`. A pack can only require
  registry extensions, so a side-loaded planner is configured with
  `acli extension configure --configuration extensions/cutting-planner.json`.

The customer order and production order detail views list the extension's
`plan-tab` (and production orders its `cutting-sheet` action), which appear
once the extension is installed.

The tooling in `scripts/`, `contracts/` and `tests/` is copied from
the [template](../../template/).
