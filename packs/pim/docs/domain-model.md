# Domain model and composition

## Ownership

| Blueprint | Responsibility | Identity / links |
| --- | --- | --- |
| Product | Shared business master, unchanged from PLM | Normalized unique product code |
| Product Information | Marketing extension of one master | Unique single `master_product`; single Brand and Category |
| Variant | Sellable variation and category-specific technical data | Normalized unique SKU; single owning Product Information (`product`) |
| Brand | Business reference | Unique brand code |
| Category | Primary classification and attribute profile | Unique category code; `apparel` or `drinkware` |
| Channel | Business reference, not a host publication channel | Unique channel code; supported readiness/export profile codes |
| Market | Market/locale reference, not a host context | Unique market code; `en-US` or `fr-FR` |

The implementation issue's marketing Product responsibilities live on **Product Information**. This deliberate additional blueprint preserves the exact canonical Product definition used by other packs. It is not a second product master: the unique `master_product` relationship permits only one information record per master within the installed information blueprint family. Variants reference that extension once; the parent view queries incoming links instead of maintaining a duplicate variants list.

Structural identities and links are Default-context-only. Drafts may omit marketing and technical enrichment, but malformed supplied values, invalid profiles, wrong relationship targets and profile disagreements on the record being written are rejected.

## Attribute profiles

- **Apparel:** size in XS/S/M/L/XL/XXL; localized color name. Capacity is forbidden.
- **Drinkware:** integer capacity from 1–100000 millilitres; localized color name. Size is forbidden.
- Optional shared `color_hex` uses exactly `#RRGGBB` and native color components.
- Titles, descriptions and color names are nonblank strings of at most 2000 characters when supplied. Descriptions use native Markdown components.

Product Information's profile must match its Category. A Variant's profile must match its immediate parent. Core validates the record being changed, not the entire graph atomically: changing a Category can temporarily invalidate a referencing product. Native product publication checks and export re-evaluate that agreement; operators repair the affected records. No workflow rewrites category/profile data.

## Bounded incoming checks

Global editorial review requires at least one variant, agreeing profiles and complete profile-specific technical fields. Product channel checks additionally require **every** variant's localized color and technical fields, rather than accepting one complete variant among incomplete ones.

The predicate engine treats missing comparison operands as neutral. Incoming absence checks therefore compare strings to the **nonempty** reserved marker `__pim_missing__`, which color-name validation forbids and the size enum excludes. Capacity compares to impossible zero. An empty-string comparison would match complete records too and must not be substituted. Host tests prove positive and negative behavior for color, size and capacity. Counts are bounded at 1000 referencing records and fail closed when truncated.

## Prerequisite contract

`attricat.plm >=0.1.0, <0.2.0` supplies `blueprints/product`. The archive copies the master byte-for-byte from PLM implementation `9d365b7`; source SHA-256:

`799e2e4d2619696e60815875f8fa802dd08f00c65ca9b692448ba639d522abac`

The host resolves the prerequisite authoritatively and checks definition compatibility. A matching version number alone is insufficient. Explicit overrides of prerequisite mappings are rejected; exact local blueprint mappings remain available. No PLM revision/BOM closure is needed because this standalone Product master has no PLM-specific incoming view.

Core #166 describes future Ecommerce Product/Category/Brand scope but does not establish matching released Brand/Category definitions. PIM owns its Brand and profile-bearing Category; future composition must explicitly agree and validate definitions rather than infer compatibility from their names.

No master ownership, drift reconciliation or upgrade is implied. Multiple independently installed local blueprint families are independent configurations; unique keys do not reconcile their business ownership across installations.
