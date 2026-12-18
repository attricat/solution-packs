# Attricat Inventory Pack

A solution pack for stock levels: products counted in a base unit, unit
conversions such as a box of 12, goods receipts (PZ), goods issues (WZ),
internal receipts (PW) and internal issues (RW) with several lines that change
stock levels when they are posted, and production orders
that reserve materials on approval and post them, with the finished goods, on
completion. A fixture generator in `generator/` loads a fictional
wholesaler's catalogue, three months of multi-line receipts and issues, and
production orders in every status.

The pack needs an Attricat host with balances and movements (the core
`stock-movements` work): a balance attribute only movements change, movements
on receipt and issue lines, relationship target scopes, and status-triggered
movements, including line triggers, with reservations (`apply_on`,
`requires`, `balance.reserved`), and signed movement quantities for
corrections (`signed: true`), and unit suffixes on number fields and table
columns (`suffix`). It requires Stock Valuation 0.3.0 or later.

## What the pack installs

| Resource | Contents |
| --- | --- |
| Blueprints | `unit`, `product`, `material`, `unit_conversion`, `stock_item` (the balances), `goods_receipt`, `goods_issue`, `internal_receipt` and `internal_issue` documents and the `goods_receipt_correction` and `goods_issue_correction` corrections, each with its `_line` blueprint (the movements), `production_order` with `production_material` and `production_output` lines, and the `stock_line` mixin whose `item`, `quantity`, `conversion`, `stock_item` and `base_quantity` all these lines select |
| Saved searches | stock levels (lowest first), out of stock, latest receipts, latest issues |
| Workspace | Explore navigation for every blueprint and English/Polish lexicon entries, including plural forms |

- Receipt and issue lines, stock items and conversions link to an `item`: a
  product or a material (`target_blueprints`).
- Receipts and issues go from draft to posted, or are cancelled as drafts.
  Posting applies every line's movement in one save (a line trigger on the
  document's `status`): a receipt line adds `quantity × factor` of its unit
  conversion to the item's stock item and creates the stock item on the
  item's first receipt; an issue line subtracts it. If any issue line would
  take a stock level below zero, the whole posting is refused. A posted
  document's lines cannot be added, changed or removed, except for receipt
  line prices. The document page lists its lines in an editable table.
- Quantities show their unit (`suffix`, read when shown, never stored): a
  line quantity in its unit conversion's unit, or the item's base unit
  without one; base quantities and stock levels in the base unit. Line
  tables declare the units, so the documents' and stock items' line tables
  show them too.
- The conversion picker on a receipt or issue line offers only the selected
  item's conversions (`target_scope`); a record check refuses another
  item's conversion on save.
- A production order goes from draft to approved, then completed or
  cancelled. Approval reserves each material line's quantity on its stock
  item, and fails without changing anything if a material is short.
  Completion releases the reservation, takes the materials out of stock and
  receives the output lines (finished product, remnant, scrap). Cancelling an
  approved order releases the reservation. Issues cannot take reserved stock,
  an approved order's material lines cannot change, and output lines stay
  open until completion. The order page lists both kinds of line in
  editable tables.
- Goods receipt and issue corrections (PZk, WZk) link to the corrected
  document and, per line, to the corrected line. A line's `quantity_change`
  is a signed movement (`signed: true`): positive receives or issues more,
  negative takes back, and a PZk line may only carry a corrected
  `unit_price_net`. Checks keep a line's item and unit conversion the
  corrected line's.
- Internal receipts and issues (PW, RW) work like goods receipts and issues
  with a `purpose` instead of a supplier or recipient; a PW line's
  `unit_price_net` is optional and valued at zero when missing.
- Receipts and issues are numbered `PZ/2026/00001`, `WZ/2026/00001`,
  `PW/2026/00001` and `RW/2026/00001`, per year. A posted document is corrected by posting another; stock valuation
  values the lines, and **Recalculate valuation** is listed on the lines.

The document model (headers with lines posted by status, signed correction
lines, the Stock Valuation configuration) and the pitfalls met building it
are described in [docs/stock-documents.md](docs/stock-documents.md), with a
checklist for applying the same model to another pack.

## Quick start

Install Node.js 24+ and pnpm (the version is pinned in `package.json`).

```sh
pnpm install --frozen-lockfile
pnpm verify   # lint, tests (including generator data tests) and build
```

The build writes `dist/attricat.inventory-0.8.0.tar.zst` and its checksum.
Only files the manifest template declares enter the archive.

## Try it out

With an Attricat worktree running (`just setup`, then `just dev`), one command
builds and applies the pack, then loads the fixtures:

```sh
pnpm fixtures --worktree ~/projects/attricat/attricat/main --size micro
```

`micro` loads 10 items and 80 documents in a few seconds; `small` (the
default) loads 36 items (products and materials) and 600 documents. The last phase checks every
stock level against the simulated history. See
[generator/README.md](generator/README.md).

To apply the pack by hand:

```sh
export ATTRICAT_SERVER="http://127.0.0.1:${API_PORT:?Set API_PORT first}/api"
acli solution-pack plan create --file dist/attricat.inventory-0.8.0.tar.zst \
  --prefix inv --blueprint-publication publish
acli solution-pack apply <plan-id>
```

Apply with `--blueprint-publication publish`: publishing a receipt or issue
blueprint checks its stock item and unit conversion blueprints, and the plan
publishes those first. A plan never updates an existing blueprint, so a
changed pack needs a new prefix, or, in a workspace without data worth
keeping, a catalog reset first (`acli workspace reset-catalog --confirm
<login-identifier>`, with the server in setup mode). The reset also removes
the Polish translations the pack supplied; applying the pack again restores
them.

## Repository layout

```text
pack/                      Source content allowed into the archive
  solution-pack.template.json
  blueprints/              Units, products, materials, conversions, stock items, documents and their lines
  saved-searches/          Workspace saved searches
  workspace/               Explore navigation and lexicon
  setup/, checks/          Setup checklist and post-apply checks
generator/                 Fixture generator (not packaged)
  generate.mjs             Command line entry point
  lib/                     API client, runtime, dev sign-in and pack install
  scenarios/warehouse.mjs  The default scenario
  data/warehouse.mjs       Catalogue and deterministic document history
docs/stock-documents.md    How the stock documents and corrections are modelled (not packaged)
scripts/pack.mjs           Build and lint tool
tests/                     Packaging, lexicon and generator tests
contracts/                 Pinned, unmodified upstream JSON schemas
```

The tooling and contracts come from the car dealership pack. Pack-specific
development instructions live in the
[attricat/solution-packs](https://github.com/attricat/solution-packs)
repository.

MIT; see `LICENSE`. The vendored schemas in `contracts/` are MIT-licensed too; their provenance is in `contracts/README.md`.
