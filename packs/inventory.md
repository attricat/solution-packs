# Inventory

Stock levels per product or material, kept by goods receipts (PZ), goods issues (WZ) and production orders that reserve materials on approval, with unit conversions and reversals. Built as a first step towards stock management with receiving and issuing, and as the first pack on Core balances and movements.

| | |
| --- | --- |
| Status | Version 0.4.0 implemented and pushed to `main` (`3571804`); no release published |
| Sources | [`packs/inventory/`](inventory/) |
| Implementation plan | None; Core work merged to `attricat/attricat` `main` |
| Pack ID | `attricat.inventory` |
| Core alignment | Version 0.4.0 needs Core [`3d123d29`](https://github.com/attricat/attricat/commit/3d123d29) (editable incoming relationship tables, lines settled per blueprint); 0.3.0 needs Core `56edeb78` (status-triggered movements, reservations and order lines); 0.2.0 needs Core `d72d53c3` (filters through relationships to several blueprints); `balance`, `movements`, reversals and `target_scope` are on Core `main` since [`e78f450f`](https://github.com/attricat/attricat/commit/e78f450f) and the target key lock in [`53b34ab5`](https://github.com/attricat/attricat/commit/53b34ab5). Plans and applies on a local server from that `main`; the generator's `verify` phase matched every stock level and reservation |

## Delivered model

| Blueprint | Responsibility | Links |
| --- | --- | --- |
| Unit | Unit of measure with a unique symbol, such as pcs, kg or box | — |
| Product | Item with a unique SKU and the base unit its stock is kept in | Unit |
| Material | Raw material or bulk good with a unique code and a base unit | Unit |
| Unit conversion | How many base units of an item another unit holds, such as Box (12 pcs); unique per item and unit | Item (product or material), Unit |
| Stock item | The stock level of one item (a `balance` with `min: 0` and `reserved`) and its reserved quantity, numbered `STK-00001`; unique per item | Item |
| Goods receipt | PZ document numbered `PZ/2026/00001` per year; movement `in`, creates a missing stock item | Item, Unit conversion, Stock item, Reverses |
| Goods issue | WZ document numbered `WZ/2026/00001` per year; movement `out`, needs an existing stock item | Item, Unit conversion, Stock item, Reverses |
| Production order | ZP order numbered `ZP/2026/00001` per year, with status draft → approved → completed or cancelled | — |
| Production material | A material an order uses; reserves on approval, releases and consumes on completion, releases on cancellation | Production order, Item, Unit conversion, Stock item |
| Production output | What an order makes (finished product, remnant or scrap); received on completion, creating a missing stock item | Production order, Item, Unit conversion, Stock item |

## Delivered behavior

- Receipts, issues, stock items and conversions link to an Item (Polish Towar): a product or a material, through `target_blueprints`.
- A receipt or issue changes its item's stock level by `quantity × factor` of its unit conversion in the same save, and stores the amount in base units. An issue that would take stock below zero is refused.
- The unit conversion picker offers only the selected item's conversions (`target_scope`), and a record check refuses another item's conversion.
- A stock item's item cannot change once set (`movement_target_key_immutable`), so receipts and issues always find the same stock item.
- Saved receipts and issues cannot be edited or deleted. **Reverse record** creates a reversal that moves the amount back; each document can be reversed once, and a receipt only while its goods are in stock.
- Approving a production order reserves its materials in one save; if any is short, the approval is refused and nothing is reserved. Issues cannot take reserved stock. Completing it takes the materials out of stock and receives its outputs; cancelling an approved order releases the reservation. The order page lists its material and output lines in editable tables. An approved order's material lines cannot be added, changed or removed; output lines stay open until completion.
- Four saved searches (stock levels, out of stock, latest receipts, latest issues), Explore navigation, English/Polish labels with plurals, a setup checklist and post-apply checks.

## Fixture generator

`pnpm fixtures --worktree <path>` applies the pack when the prefix is missing and loads the `warehouse` scenario: Hurtownia Kowalik, a fictional hardware wholesaler, with 8 units, 36 products and materials, their conversions and 600 receipts, issues and reversals over 90 days, then 16 production orders in every status (`--size micro`: 10 items, 80 documents, 4 orders). The history never overdraws stock or reserves more than is free, and the `verify` phase compares every stock item's level and reservation with the simulation. A `small` run takes about 30 seconds against a local worktree.

## Boundaries

- No warehouses, batches or serial numbers yet: the stock item key is the item alone. Adding them means extending the key and the movement `values`.
- No draft → posted status for receipts and issues: they move stock when created. Production orders use status-triggered movements, so a posting status could be added the same way.
- Material lines are entered by hand; there is no bill of materials that generates them yet.
- Reservations are all-or-nothing: an approval reserves every material or none.
- Conversions are per item; there are no global conversions such as kg ↔ g.
- Table views have no item column: a table path cannot pass through a relationship to several blueprints.
