# Two-context enrichment walkthrough

Use a disposable workspace. Install compatible PLM first, inspect PIM, review the immutable plan with published blueprints, and explicitly select samples if wanted. Apply only the reviewed plan. The opt-in sample set has two masters/information records, three variants, one Brand, two Categories, two Channels and two Markets.

## 1. Identify the product graph

Open **Product Information** in Explore. The tee links to canonical Product `PIM-TEE-200`; the mug to `PIM-MUG-200`. The tee owns SKU-1001 and SKU-1002, while the mug owns SKU-2001. The incoming **Variants** button follows the stored child links—there is no second relationship list to maintain.

For a new product, create its canonical Product first, then one Product Information record referencing it, a Brand and a Category with the same attribute profile. Create two Variants referencing that information record and the same profile. Use distinct SKUs. The actual-host acceptance suite follows this new-record flow as well as checking the seeded examples.

## 2. Enrich Default and both content contexts

In Default, enter apparel sizes or drinkware capacity in millilitres. Codes, links, profile and shared technical data are global. Wrong parent/category profiles, invalid hex colors, nonpositive/fractional capacity and irrelevant profile fields are rejected.

Select the prefixed **web_en** context. Enter English title, Markdown description and each variant's color name. Select **catalog_fr** and enter French equivalents. Do not edit structural fields here; they inherit from Default.

The seeded tee deliberately lacks its French description. It has an English description, but no-fallback localization leaves the French field genuinely absent.

## 3. Review without confusing review and readiness

Move Product Information from Draft to Enriching, then Reviewed. A product without variants or without required technical variant data cannot complete that transition. A user with ordinary record write permission can do it; this is not a publisher-only approval.

The sample tee may now be Reviewed and English-ready while still French-incomplete. Native channel readiness and the missing-description rule identify the problem. Publishing to the French channel is rejected. Removing a required color/size/capacity from **either** variant also blocks the parent, even when another variant is complete.

Add the French description and recheck. The rule finding resolves after evaluation, and both contexts become ready. Do not interpret a stale informational finding or the Reviewed chip as proof of current readiness.

## 4. Check UI language independence

Choose French product content, then change the host UI between English and Polish. The product title/description remain French; only application text and supported lexicon resolution change. EN/FR dictionaries are shipped as requested by the issue, but the tested host has no French application-language option. Inspect French translations in Lexicon and run:

```sh
acli lexicon report --language en --language fr
```

Check PIM-owned references/plurals, not unrelated packs' missing French entries. Existing workspace translations are preserved.

## 5. Run readiness and export

After a sample-selected installation, generate local runtime mappings from its saved plan:

```sh
node scripts/sample-config.mjs reviewed-plan.json runtime.json
```

Use the emitted **Product Information** IDs. Configure trusted `ATTRICAT_SERVER` and securely supplied credentials with workspace-wide record/context reading. First run `readiness`; before correction, French produces blocking findings and an `export` command creates no destination.

```sh
node scripts/pim.mjs readiness --mapping runtime.json \
  --context pim_catalog_fr --product TEE_INFORMATION_UUID --product MUG_INFORMATION_UUID
node scripts/pim.mjs export --mapping runtime.json \
  --context pim_web_en --product TEE_INFORMATION_UUID --product MUG_INFORMATION_UUID \
  --out web-us-new.json
node scripts/pim.mjs export --mapping runtime.json \
  --context pim_catalog_fr --product TEE_INFORMATION_UUID --product MUG_INFORMATION_UUID \
  --out catalogue-fr-new.json
```

Use your actual prefixed/mapped codes. The corrected exports contain all three variants, localized text, Brand/Category identifiers and fixed mL units. Product/SKU ordering and bytes are stable for unchanged data. Existing files are never overwritten. Check exit status and the success digest; an old file left by a previous successful run is not evidence that a later failed run succeeded.

## 6. Handle later changes

Editing remains allowed after review. Changing a Category can invalidate dependent products; retiring a product also blocks publication/export. Correct affected records and rerun readiness. There is no state-writing workflow or external publishing connector.

The companion detects observed source/membership changes during its bounded read, but cannot offer a transactional snapshot. Use a controlled export window if downstream requirements need stronger consistency. Do not install the same sample identities again under another prefix into the shared master family; retry the original plan instead.
