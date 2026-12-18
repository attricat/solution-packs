# Qualification

Qualified installation archive:

`d2ec13d88e96ea825a4508c54581cfa9690e9455255aa9b9c6ae775e61c9933f`

Built with Node.js 25 (supported requirement: 24+) and pinned pnpm 11.25.0. Host components: API `d33dd9ad87477f40876ebd574424d9be3a007cc4`, CLI `cc46767`, web `07eadd5`. Testing used a dedicated disposable database/API and fictional data; no production application, immutable release publication or pack upgrade/removal was performed.

## Evidence scope

| Gate | Result |
| --- | --- |
| `pnpm verify` | 27 tests: 10 archive/contract regressions and 17 domain/companion groups; reproducible declared-file-only build |
| Actual host inspect / immutable plan / apply | Valid archive, compatible exact PLM Product mapping, ready reviewed plan, completed sample-selected application |
| Business acceptance | 12 unfiltered groups, including a newly created product with two variants and two-context enrichment/export |
| Additional real-host acceptance | 7 groups: concurrent SKU claims, review initialization/completeness, actual concurrent source/membership changes, status preconditions, read-only permissions, rule disable/enable |
| Installation acceptance | 11 groups: no-sample install, original-plan retry, collisions, prerequisite override rejection, exact/incompatible maps, context-map preservation, channel-policy mismatch, interrupted/concurrent apply and stale-plan refusal |
| Unavailable prerequisite | Actual planner rejects a temporary impossible prerequisite-version variant; never applied |
| Informational setup checks | 14/14 passed; these cover blueprint publication/navigation, not all business behavior |
| Lexicon report | 193/193 workspace English references translated; all 31 PIM-owned references translated in English/French with no missing plural forms |
| Actual CLI exports | English and French, page size 1, valid closed JSON contracts and successful atomic files |
| Browser | Ten light/dark captures, no page errors; native contexts, readiness warning, incoming variants and UI-language independence |
| Native saved queues | Reviewed queue returns the three expected current product-information records; Draft queue returns none after the walkthrough |

French coverage is deliberately scoped: the composed test workspace includes other packs without French translations. Their 162 untranslated references are not claimed as PIM translations. Existing English `Name` was intentionally overridden to “Workspace label” by installation-preservation testing; screenshots demonstrate that the pack respects it.

## Business behavior tested

- Exact master reuse, one-to-one marketing extension and normalized SKU uniqueness.
- Malformed numbers/colors, irrelevant profile fields, parent/category disagreement and forbidden contextual identity edits.
- Draft defaults, required status, forbidden edges, missing/stale preconditions and atomic rejection.
- Review with ordinary write permission but without publishing/admin privileges.
- English readiness with a missing French description; ordinary publication rejection and no blocked CLI artifact.
- Removal of required content from either variant, and missing global size/capacity, all block the parent's native publication.
- Actual native findings open and resolve; rule lifecycle changes native gates while the companion still enforces its own policy.
- Corrected exports contain all variants, deterministic ordering and profile-specific fields/units; read-only callers can export but cannot mutate.
- Category drift and retirement block current publication/export.
- Scalar append, relationship replacement and history restore retain profile validation.
- Concurrent duplicate claims commit one record; actual source mutation and newly linked variants during export are detected.

These do not establish a transactional read snapshot. Post-check races remain as documented in [the export contract](export.md).

## Reproduce

First inspect the archive, create and review an immutable sample-selected plan, then apply it to a **fresh disposable** namespace with noncolliding shared-master identities. Save the plan JSON and create runtime mappings with `scripts/sample-config.mjs`.

```sh
export ALLOW_DISPOSABLE_PACK_TEST=1
export ATTRICAT_SERVER=http://127.0.0.1:YOUR_DISPOSABLE_API_PORT
export ATTRICAT_SESSION_FILE=/private/path/session.json
export PIM_RUNTIME_FILE=/private/path/runtime.json
export ACLI=/path/to/acli
node scripts/acceptance.mjs reviewed-plan.json
node scripts/additional-acceptance.mjs reviewed-plan.json
node scripts/install-acceptance.mjs reviewed-plan.json dist/attricat.pim-0.1.0.tar.zst
node scripts/prerequisite-acceptance.mjs
acli lexicon report --language en --language fr
acli solution-pack checks rerun APPLICATION_ID
```

The primary suite mutates initial sample state and is one-shot on fresh samples. Additional probes use fresh synthetic IDs and restore shared test fields/rules. Installation tests create extra ordinary resources and may add contexts/rules targeting mapped families; run business/browser qualification before them. No script is a production reset tool. Never treat filtered debugging runs as full acceptance evidence.

## Visual evidence

The following captures were inspected in both themes. They use native Attricat components, not a custom PIM dashboard. The test workspace also contains earlier exploratory contexts; a clean installation contributes only its two declared contexts.

- English content: [light](evidence/pim-en-light.png), [dark](evidence/pim-en-dark.png).
- French content with English UI: [light](evidence/pim-fr-light.png), [dark](evidence/pim-fr-dark.png).
- Incoming variants, preserving the selected context: [light](evidence/pim-fr-variants-light.png), [dark](evidence/pim-fr-variants-dark.png).
- Same French content with Polish UI: [light](evidence/pim-fr-polish-ui-light.png), [dark](evidence/pim-fr-polish-ui-dark.png).
- Missing French description and native Not ready/finding indicators: [light](evidence/pim-fr-missing-light.png), [dark](evidence/pim-fr-missing-dark.png).

[English export](evidence/export-en.json) and [French export](evidence/export-fr.json) are fictional business documents produced by the actual companion. They contain no workspace IDs or credentials. Browser probes temporarily removed/restored French content to show the failure state, without changing the qualified archive.
