# Stock documents

How this pack models warehouse documents (PZ, WZ, PW, RW and their
corrections PZk, WZk), why, and what to copy when another pack needs the same
documents. It describes pack 0.8.0 on Attricat 1.27.0 or later (owned
records, line triggers and signed movement quantities) and Stock Valuation
0.3.0.

## The model

Every document type is two blueprints: a **header** and its **lines**. The
lines carry the stock movements; the header carries a status that posts them.

| Document | Header | Line | Number | Header party | Line extras | Line movement |
| --- | --- | --- | --- | --- | --- | --- |
| PZ goods receipt | `goods_receipt` | `goods_receipt_line` | `PZ/{yyyy}/{n:05}` | `supplier` | `unit_price_net` | `in`, `create_missing: true` |
| WZ goods issue | `goods_issue` | `goods_issue_line` | `WZ/{yyyy}/{n:05}` | `recipient` | | `out` |
| PW internal receipt | `internal_receipt` | `internal_receipt_line` | `PW/{yyyy}/{n:05}` | `purpose` | optional `unit_price_net` | `in`, `create_missing: true` |
| RW internal issue | `internal_issue` | `internal_issue_line` | `RW/{yyyy}/{n:05}` | `purpose` | | `out` |
| PZk receipt correction | `goods_receipt_correction` | `goods_receipt_correction_line` | `PZk/{yyyy}/{n:05}` | `corrected_document`, `reason` | `corrected_line`, signed `quantity_change`, corrected `unit_price_net` | `in`, `signed: true` |
| WZk issue correction | `goods_issue_correction` | `goods_issue_correction_line` | `WZk/{yyyy}/{n:05}` | `corrected_document`, `reason` | `corrected_line`, signed `quantity_change` | `out`, `signed: true` |

The production order (`production_order` with `production_material` and
`production_output`) follows the same header-and-lines pattern and predates
it.

### Header

- `number`: `generated`, reset yearly in `Europe/Warsaw`, with a unique key.
- `status`: `draft`, `posted`, `cancelled`, with `default_value: draft` so a
  new document needs no status pick. Transitions: `null → draft`,
  `draft → posted` (`post`), `draft → cancelled` (`cancel`). There is no way
  back from `posted`: a posted document is corrected by a correction
  document, not by cancelling it.
- The `posted` and `cancelled` options `lock` the header's own fields only.
  The lines lock themselves (below), and a lock on everything would stop
  Stock Valuation from writing.
- The header owns its lines through an `owned_records` attribute, `lines`
  (`blueprint: <line>`, `back_link: document`), placed in the detail view as
  a `field` block: the lines are added, edited and removed in its table on
  the document page and on the create form. Deleting the header deletes its
  lines, a line can't move to another document, and search and the Explorer
  find documents by what their lines link to (**Lines contain**). The view also lists
  `attricat-stock-valuation/recalculate-valuation`.

### Lines

- A `document` relationship (`cardinality: one`, `context_editable:
  default`, in `record_schema.required`) to the header: the back link of its
  `lines`. Its label is `{{Document}}`: a blueprint name such
  as `{{Goods issue}}` only has plural lexicon forms.
- `item`, `quantity`, `conversion`, `base_quantity`, `stock_item`,
  `unit_cost` and `value` come from the `stock_line` mixin (`from:
  line.<code>`), so every line kind is described and validated alike.
- The `conversion-of-item` record check keeps the unit conversion the
  item's, and `conversion` has `target_scope: {attribute: item, equals:
  item}` so the picker only offers the item's conversions.
- The line's `views.table` gives `quantity` (or `quantity_change`) the
  suffix `[conversion.unit.code, item.base_unit.code]` and `base_quantity`
  (or `base_quantity_change`) `[item.base_unit.code]`. The header's lines
  table takes its columns and their units from this view: its attribute
  columns, in order, without the `document.*` paths. So list every column
  the lines table edits here (`conversion` itself rather than
  `conversion.label`). The stock item's `incoming_relationship_list` tables
  take their units from these columns too.
- The movement fires on the header's status instead of on create:

  ```yaml
  movements:
    - code: stock
      direction: out
      quantity: quantity
      factor: {relationship: conversion, attribute: factor}
      result: base_quantity
      target: {relationship: stock_item, blueprint: blueprints/stock_item,
               balance: quantity, key: item, values: {item: item}}
      apply_on: [{relationship: document, attribute: status, to: posted}]
  ```

- A `detail` stack with only `extensions: [...recalculate-valuation]` keeps
  the default layout and shows the action on a line too.

### What Core guarantees

These come from line triggers (Core `docs/movements.md`, "Line triggers"):

- Posting applies every line's movement in one transaction. If one issue
  line is short of stock, the whole posting fails with
  `balance_below_minimum` and the document stays `draft`.
- Once a line of a blueprint applied, every line of that blueprint on the
  document is settled: adding, moving or deleting one fails with
  `movement_lines_locked`.
- Values a movement read or set cannot change (`movement_immutable`);
  other line attributes, such as a receipt line's price, stay editable.
- A document has at most 200 lines (`MAX_MOVEMENT_LINES`).

## Corrections

A correction document corrects one posted document; each of its lines
corrects one line of it.

- Header: `corrected_document` (required) to the PZ or WZ, and a free-text
  `reason`.
- Line: `corrected_line` to the corrected line, with `target_scope:
  {attribute: item, equals: item}` so the picker offers lines of the chosen
  item. `quantity_change` is a plain number with no minimum, so it can be
  negative. `base_quantity_change` receives the signed result. A PZk line
  also has `unit_price_net`, the corrected price per unit of the corrected
  line's quantity.
- The movement uses `signed: true` (Core `docs/movements.md`, "Signed
  quantities"): a positive change moves in `direction`, a negative one moves
  the other way, and zero or empty moves nothing and records no application.
  That is how a PZk line corrects only a price. `create_missing` is false: a
  correction never creates a stock item.
- Record checks keep a correction line's item and unit conversion the
  corrected line's (`item-of-corrected-line`,
  `conversion-of-corrected-line`), so a quantity change and a corrected price
  are in the corrected line's unit.

A comparison with a missing operand **holds** in Attricat record checks. A
plain `compare conversion eq conversion` through `corrected_line` therefore
accepts a correction line with no conversion against a line with one. The
conversion check spells out both cases instead, within the four-level
nesting limit:

```json
{"type": "any_of", "predicates": [
  {"type": "all_of", "predicates": [
    {"type": "required", "attribute_code": "conversion"},
    {"type": "linked", "relationship_code": "corrected_line", "quantifier": "any",
     "predicate": {"type": "required", "attribute_code": "conversion"}},
    {"type": "linked", "relationship_code": "corrected_line",
     "predicate": {"type": "compare", "attribute_code": "conversion", "op": "eq", "subject_attribute_code": "conversion"}}
  ]},
  {"type": "all_of", "predicates": [
    {"type": "linked", "relationship_code": "conversion", "quantifier": "none",
     "predicate": {"type": "required", "attribute_code": "factor"}},
    {"type": "linked", "relationship_code": "corrected_line", "quantifier": "none",
     "predicate": {"type": "required", "attribute_code": "conversion"}}
  ]}
]}
```

There is no `not` predicate: "has no conversion" is written as "no linked
conversion with a `factor`", which every conversion has.

## Valuation

`pack/extensions/stock-valuation.json` names every line blueprint as a
receipt or an issue (Stock Valuation 0.3.0 or later):

- Each entry names its `document` (`{"blueprint": …}`; the line's
  relationship defaults to `document`). A change to the header, such as
  posting it, revalues its lines' stock items, and **Recalculate
  valuation** works on the header.
- Correction entries add `corrects: "corrected_line"`, `"quantity":
  "quantity_change"` on receipts, and `"posted": "posted"` on their
  document, so only posted corrections change prices.
- `"reverses": null` on every entry: the documents have no reversal link.

| Movement | Valued at |
| --- | --- |
| PZ, PW line | its `unit_price_net` × quantity (zero, with a warning, without a price) |
| WZ, RW line | the stock item's moving average |
| PZk decrease | the corrected line's exact unit cost |
| PZk increase | the correction line's price, or the corrected line's |
| PZk price | replaces the corrected line's price; a price-only line holds the value difference |
| WZk decrease | the corrected line's exact unit cost |
| WZk increase | the moving average |

The stock item's detail view lists the lines of every document kind
(`incoming_relationship_list` on `stock_item`), corrections in one list.

## Pitfalls we hit

- **Moved fields break other views.** When movements moved from documents to
  lines, `stock_item`'s incoming lists still named the documents. Local
  checks passed; only the host's plan refused it. Apply the archive to a
  running Attricat (`pnpm fixtures --size micro`) after every model change.
- **Installed blueprints are never updated.** A changed pack needs a new
  prefix or a new workspace. Existing single-record receipts and issues
  cannot become documents with lines.
- **Stock Valuation has one configuration per workspace**, and a plan is
  blocked (`configuration_mismatch`) unless the installed configuration
  contains the pack's template resolved for its prefix (arrays must match
  exactly). A second inventory prefix in one workspace means reconfiguring
  the extension, which stops valuing the first.
- **Lexicon keys are at most 200 characters.** Long descriptions fail the
  build, not the tests.
- **A blueprint name has only plural lexicon forms.** Give an attribute its
  own label (`{{Document}}`) rather than reusing the name.
- **Empty operands pass comparisons** (see Corrections).

## Applying this to another pack

1. Start from these blueprints: copy a header/line pair per document type
   and rename codes, labels, numbering and the party field. Keep the
   `stock_line` mixin or the pack's equivalent, the header's `lines`
   `owned_records` attribute and the line's table view columns.
2. Keep `status` with `default_value: draft`, the three transitions and
   header-only locks; trigger line movements with `apply_on` on `document`
   status `posted`.
3. For corrections, use a signed `quantity_change`, `corrected_line` with an
   item scope, and both corrected-line checks, including the
   both-or-neither conversion predicate.
4. Configure Stock Valuation with `document`, `corrects` and `posted` as
   above, and require Stock Valuation `>=0.3.0`.
5. List every line kind on the stock item page, add headers to Explore
   navigation, checks and the setup checklist, and give every label a
   Polish entry (posted is "Zaksięgowane").
6. Test on a running Attricat: post a multi-line issue with one short line
   (refused as a whole), add a line to a posted document (refused), post a
   PZk with a price-only line, a decrease and an increase, and compare the
   values with the table above.

## Fixtures

`generator/data/warehouse.mjs` simulates all six document kinds: multi-line
documents, drafts and cancelled drafts that move nothing, PW/RW with a
purpose, and corrections that decrease (never below what a line still
holds or below the stock), increase, or only change a price.
`stockChange` is the single rule for how a posted line changes stock. The
`verify` phase compares every stock level with the simulation after the
documents are posted through the API.
