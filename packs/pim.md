# PIM

Product enrichment across two content contexts, native readiness/publication checks and a validated, explicitly invoked JSON export.

| | |
| --- | --- |
| Status | Implemented, qualified and merged to `main` (merge `2bcd3b5`); no immutable release published |
| Sources | [`packs/pim/`](pim/) |
| Domain issue | [attricat#299](https://github.com/attricat/attricat/issues/299) |
| Pack ID | `attricat.pim` |
| Core alignment | Aligned with Core `d1b5816` (YAML definitions); pack resources are YAML. Inspects, plans and applies with and without sample data on a fresh local `d1b5816` server; every post-apply check passes and every reused blueprint matches. Archive SHA-256 `9ec37df34875e6fa44fda791126b86313514563692251d9081dff315b8fdf1d7` |

## Delivered model

| Blueprint | Responsibility | Links |
| --- | --- | --- |
| Product | Exact canonical PLM business master | — |
| Product Information | One-to-one marketing extension: localized content, profile and editorial state | Master Product, Brand, primary Category |
| Variant | SKU, localized color and typed size/capacity | One owning Product Information |
| Brand | Business identity and name | — |
| Category | Business identity and apparel/drinkware profile | — |
| Channel | Business identity and readiness/export profile | Explicit runtime association, not an automatic host channel |
| Market | Business identity and locale | Explicit runtime association, not an automatic host context |

The additional Product Information blueprint deliberately preserves the shared PLM Product instead of changing or duplicating that master. Product reuse is an authoritative prerequisite (`attricat.plm >=0.1.0, <0.2.0`); PIM owns Brand and Category. Core #166 does not establish compatible released definitions for those two references, so future Ecommerce composition must agree explicitly rather than assume name equivalence.

Apparel requires size and localized color; drinkware requires positive integer millilitres and localized color. Drafts can be incomplete, but supplied values, target cardinality/types, unique identities and profile agreement are enforced. Variants store their parent link once; native incoming navigation supplies the reverse view.

## Delivered behavior

- Two seeded contexts/channels: English Web US and French Catalogue France. Localized title, description and color have no fallback; structure and technical values are Default-only.
- Global Draft → Enriching → Reviewed with return/retirement paths and technical review guards. Reviewed remains editable editorial metadata, not certification, approval, publication or current channel readiness.
- Twenty-six contextual rules, thirteen required per seeded publication channel, plus valid-entity checking. Parent checks cover every variant, not just one complete child. Six native editorial queues and native findings/readiness provide in-app feedback; no separate dashboard extension is necessary.
- English/French dictionaries with complete blueprint plurals and status labels. The current Core UI offers English/Polish, not French application chrome; tested UI-language independence preserves French content while switching EN/PL chrome.
- Fourteen opt-in fictional records: two masters, two information records, three variants and seven reference records. The tee's French description is deliberately absent.
- A read-only Node companion outside the archive: authorized dependency reads, full pagination, explicit family/revision mappings, bounded graph/identity checks, versioned JSON schema, stable serialization and atomic exclusive output. Observed source/context/membership changes block output; this is not a transactional snapshot.

Incoming absence predicates use a nonempty reserved marker forbidden by the color schema and size enum; empty-string comparisons would be neutral and incorrectly match complete records. This boundary is documented and tested against the actual host.

## Qualification

Implementation commit `6be4810`; archive SHA-256:

`d2ec13d88e96ea825a4508c54581cfa9690e9455255aa9b9c6ae775e61c9933f`

- 27 offline tests and deterministic packaging.
- Authoritative inspect, reviewed immutable plan and completed application.
- 12 unfiltered business groups, seven additional actual-host groups and eleven installation groups, plus an unapplied impossible-prerequisite negative test.
- 14/14 setup checks; 193/193 composed-workspace English references and complete 31-reference PIM-owned EN/FR/plural coverage.
- Actual two-locale CLI exports, native saved-queue filtering and ten inspected light/dark browser captures without page errors.

Host: API `d33dd9a`, CLI `cc46767`, web `07eadd5`. Generic supporting Core #378/#380 fixes have merged. See the PR's domain model, capabilities, localization/lifecycle, export, walkthrough and validation documents for exact evidence and operating boundaries.

## Exclusions

No external delivery/syndication, pricing/inventory, bulk enrichment, PLM revisions/BOMs, DAM implementation, compliance approvals, state-writing readiness workflow, pack ownership reconciliation or upgrade. Administrators control installed rules; the companion independently checks its policy rather than treating native configuration as permanently managed.
