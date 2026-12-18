# Fixture generator

The generator loads fixture data into a workspace where this pack is applied.
It writes through the public Attricat API, like any other client, so every
receipt and issue changes stock levels exactly as one saved in the web app. It
is development tooling: it is not part of the pack archive.

Use it on a disposable development workspace. It refuses non-local targets
unless `ALLOW_NON_LOCAL_GENERATOR_TARGET=1` is set.

## Run it

```sh
pnpm fixtures --worktree ~/projects/attricat/attricat/main --size micro
```

- `--worktree` reads the API port from the worktree's `.worktree` file. Use
  `ATTRICAT_SERVER=http://127.0.0.1:<port>/api` instead to name a server.
- Without `ATTRICAT_TOKEN`, the generator signs in with the server's sample
  owner account (`ATTRICAT_SAMPLE_ACCOUNTS`) and creates a seven-day
  `fixture-generator` token, cached in `.generator-state/`.
- `pnpm fixtures` passes `--install`: when the prefix is not installed, it
  builds `dist/` and applies the pack with published blueprints.
- The default prefix is `inv`. Product SKUs are unique keys and do not depend
  on the seed, so a second dataset needs another `--prefix`.

The run is checkpointed under `.generator-state/`. Rerun with `--resume` after
an interruption; `--status` shows the checkpoint and `--dry-run` the planned
counts.

With your own token, give it `blueprints.read`, `records.read` and
`records.write` (plus `solution_packs.manage` for `--install`).

## Scenarios

### `warehouse` (default)

Hurtownia Kowalik, a fictional hardware wholesaler. Profiles: `micro` (10
items, 80 documents) and `small` (36 items, 600 documents, the default).

- 8 units (pcs, kg, m, l, box, pack, roll, pallet), products from four
  families (screws, bolts, nuts, hinges) and materials from four (wire, cable,
  glue, cement), spread evenly, each with one or two unit conversions.
- Receipts and issues have one to four lines, each a different item. About
  one in seven later documents is internal (PW or RW) with a purpose instead
  of a supplier or recipient; PW lines are priced like receipts. Opening
  receipts bring every item in a pack, which creates its stock item.
  Receipts, in packs or base units, and issues then follow over 90 days. An
  issue line never takes more than the simulated stock; weights and lengths
  use one decimal.
- Every receipt has a net unit price per unit of its quantity: the item's
  price per base unit, within 10% either way, times the pack size. Prices come
  from their own seeded stream, so they never change the history. Materials
  have a scrap price per base unit.
- About one in twelve later documents corrects a posted goods receipt or
  issue: one or two of its lines change their quantity up or down, never
  below nothing or below the stock, and some receipt correction lines only
  change the price.
- Each document is created as a draft, its lines are added, and most are
  then posted; about three in a hundred stay drafts and as many are
  cancelled, so they move nothing.
- Documents are written in order, a document's lines concurrently.
- Production orders follow, one at a time: each uses one or two materials,
  never more than is free, and makes a product and sometimes a remnant. Most
  are completed; others stay approved (reserving stock), stay drafts, or are
  cancelled before or after approval.
- The `verify` phase compares every stock item with the simulated stock level
  and reservation and fails on any difference.

## Tests

`pnpm test` checks the history without a server: stock never goes negative,
documents have distinct items per line, drafts and cancellations move
nothing, quantities suit their unit, output is
deterministic per seed, and generated values exist in the blueprints.
