# Localization and lifecycle

## Three separate choices

1. **UI language:** the host's application chrome and lexicon resolution.
2. **Content context:** the product values currently being viewed or edited.
3. **Business mapping:** the Channel and Market associated with that context for export.

Changing one does not silently change the others. The pack seeds `web_en` (Web US, en-US, WEB/US) and `catalog_fr` (Catalogue France, fr-FR, CATALOG/FR), prefixed or explicitly mapped during installation. Business Channel/Market records do not configure host channels merely by being saved.

Title, description and color name use `context_fallback = "none"`. An English or Default description cannot satisfy a missing French description. Shared size/capacity, codes and structural relationships inherit from Default and cannot be edited in another context.

English and French lexicon entries cover the pack's blueprint, attribute, view and status labels. Blueprint names include English one/other and French one/many/other plural forms. Existing workspace-authored translations win during installation. The dictionaries do not translate free-text product facts; fictional localized facts are explicitly seeded.

**Host UI limitation:** the qualified Core UI offers English and Polish, not French application chrome. French lexicon entries are present and checked by the authoritative lexicon report; this pack does not add a French UI language. Browser evidence switches English/Polish UI independently while retaining French product content. Missing translations elsewhere in a composed workspace are not PIM-owned coverage failures.

## Editorial state

Global Product Information state follows:

- Draft → Enriching → Reviewed.
- Reviewed → Enriching for another editorial pass.
- Draft, Enriching or Reviewed → Retired.
- Retired → Enriching to resume work.

Initial state is Draft. Review requires at least one variant, matching profiles and required technical values. It does not require every locale to be complete. The transition uses ordinary `records.write` and native optimistic status preconditions; no publisher permission or separate approver is required.

Reviewed remains editable. It is not content-digest approval, a lock, certification or publication. Changing content does not promise an automatic editorial-state reset. Current native channel checks and companion evaluation, not the status chip alone, determine readiness. Retired records fail those checks.

## Publication and findings

Each seeded channel requires thirteen enabled contextual rules and valid record data. Eight target Product Information; five target Variant. Product checks cover localized content, editorial state, category agreement, variant existence/profile agreement and all variants' required content. Variant checks cover its own requirements and its immediate parent's review/content. Export traverses the complete selected graph, including master and category dependencies.

Rules of unrelated blueprints/contexts do not apply. These are not workspace-wide restrictions on all record types or every channel. Native informational findings run on updates or explicit manual runs; the publication API evaluates current data synchronously. Six saved queues group Draft, Enriching and Reviewed products by the two content contexts; they are editorial queues, not persisted readiness scores.

No pack workflow coordinates dependent publication withdrawal or republishes records. Recheck the relevant channel after related edits. Export reads current records independently of whether a host publication exists.
