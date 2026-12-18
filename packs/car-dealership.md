# Car Dealership

Vehicle stock, model and brand reference data, market pricing for Poland and Germany, and reviewed web listings for a multi-brand car dealer. Built as a demonstration of Core's PIM capabilities and as the reference [fixture generator](../docs/solution-pack-fixture-generators.md).

| | |
| --- | --- |
| Status | Implemented and merged to `main` (merge `db43640`), with later rule and workflow fixes (merge `5c3cf0d`); no release published |
| Sources | [`packs/car-dealership/`](car-dealership/) |
| Implementation plan | None yet; the pack was built directly as a demonstration |
| Pack ID | `attricat.car-dealership` |
| Core alignment | Aligned with Core `d1b5816` (YAML definitions); pack resources are YAML. Inspects, plans and applies (the pack has no sample data) on a fresh local `d1b5816` server; every post-apply check passes and every reused blueprint matches. Archive SHA-256 `b663923fcac05016db761cf02a271cff8f5d4c05ebbdc0a619154f2b7dd8ee90` |

## Delivered model

| Blueprint | Responsibility | Links |
| --- | --- | --- |
| Vehicle | One car in stock: VIN and stock number, condition, technical data, contextual price and currency, sale status, listing review, photo and documents | Model, Body style, Fuel type, Paint colour, Equipment, Showroom |
| Model | Model line with segment, launch year, offered body styles and fuel types, dimensions and brochure | Brand, Body styles, Fuel types |
| Brand | Make with country, founding year, colour and story | Automotive group |
| Automotive group | Owner of brands | — |
| Body style | Two-level tree, such as Passenger cars → Estate, with an illustration | Parent |
| Fuel type, Paint colour, Equipment | Controlled classifications; names translated per market | Paint colour → Brand |
| Showroom | Location with contact details, opening times, manager and sales team | — |
| `seo`, `dimensions` | Mixins included by Brand, Model and Vehicle | — |

## Delivered behavior

- Sale status Incoming → In preparation → Available → Reserved → Sold → Archived, with transition conditions (photo and description to release, reservation date and salesperson to reserve), a publish permission to sell, an owner/admin correction, and a lock with ten-year file retention on Sold.
- Listing review Draft → In review → Approved, with an approval covering title, description, price and photo that voids back to Draft, and separation of duties between submitter and approver.
- Unique VIN and stock number; checks that the body style and fuel type are offered by the model, that electric vehicles have a battery and that a sale price is below the list price.
- Poland and Germany market contexts with PLN prices in Poland and translated descriptions; per-channel web headlines without inheritance. Each market has a web listing channel requiring a photo, an approved for-sale listing and a valid record.
- Eleven enabled rules, four enabled workflows (handover tagging, price-change flag, manual featuring, tagging stock of discontinued models), seven saved searches, Explore navigation and English/Polish labels including plurals, descriptions, choice labels and pattern hints.

## Fixture generator

`pnpm fixtures --worktree <path>` signs in with the development server's sample owner, applies the pack when the prefix is missing, and loads the `showroom` scenario: 156 reference records and 500 vehicles, 50 per brand across Volkswagen, BMW, Mercedes-Benz, Audi, Škoda, Renault, Peugeot, Dacia, Volvo and Opel, with photos, documents, teams, reusable attributes, recorded status history, 325 published listings and open findings. A run takes about 100 seconds against a local worktree.

## Boundaries

- Pack blueprints cannot declare `[publication] retain_on_edit_roles` or extension renderers; connector jobs and extension layouts are not used.
- The body style table omits the parent column because a self-hierarchy table path is planned as a dependency cycle.
