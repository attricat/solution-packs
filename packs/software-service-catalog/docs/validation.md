# Verification

## Local gate

`pnpm verify` runs 21 tests, builds twice and compares archive bytes. Tests cover declarations, standalone boundaries, identities and edge keys, descriptive lifecycle, ownership/license/verification consistency, server-side address patterns and URL controls, restricted multi-blueprint endpoints, incoming views, rules, lexicon/plurals and the sample DAG. Offline schema success is not proof of host enforcement.

## Disposable-host runbook

Use the exact reviewed archive and a fresh optional-sample installation. Save inspect/plan/apply output privately, with no credentials in the evidence.

```sh
export ALLOW_DISPOSABLE_PACK_TEST=1
export ATTRICAT_SERVER=http://127.0.0.1:58950
export ATTRICAT_SESSION_FILE=/private/path/owner-session.json
export ACLI=/private/path/to/acli

node scripts/acceptance.mjs /private/path/reviewed-plan.json
node scripts/additional-acceptance.mjs /private/path/reviewed-plan.json
node scripts/install-acceptance.mjs /private/path/reviewed-plan.json \
  dist/attricat.software-service-catalog-0.1.0.tar.zst
```

Business probes build fresh fictional fixtures through `scripts/fixtures.mjs`; only the first main test reads the samples, and none mutates them. Non-publisher probes use temporary tokens, which are revoked. Never use production.

Main acceptance has eleven groups: installed model and safe samples; normalized and concurrent identities and edge keys; ownership agreement in single saves; license-review requirements; HTTP(S) addresses on PUT and append; restricted, required, single, non-self endpoints; verification evidence and dates; descriptive lifecycle with 428/409 preconditions; one-step impact traversal across applications, services and APIs; owning teams granting no permission; queues and warning findings. Additional acceptance covers identities and edges through history restoration, batch rollback of an ownership contradiction, default-context-only facts, a migration-target probe and read-only/no-read tokens. Installation probes match the other packs: no-sample apply and retry, navigation preservation, collisions, exact and incompatible mappings, lexicon preservation, disconnect and concurrent retries, stale plans, setup checks, sample reservation, preserved later edits and a test-only lexicon composition seed.

## Qualified review artifact

Archive SHA-256: `e840ddf60f227c799804c9c839d4b8c7c7d4d13e9001d55087b956f98a6493dc`.
The reviewed plan `b62eb1dc-c712-46c7-b51f-e0e861b5c6c0` completed as application `2b96a0bc-4678-4915-995c-51d3bcac74b9`, prefix `sscqualified`, 30/30 steps: six blueprints, five enabled rules, seven queues and ten samples.

- 21 offline tests and deterministic rebuild passed.
- Unfiltered final-artifact acceptance: **11 business + 5 additional groups** passed; 11 installation groups passed.
- All 12 setup checks passed. Composed English coverage was 505/505 references, with no missing translations, plural categories or orphans.
- The documented walkthrough ran on the samples: lifecycles set, the ownerless application found in its queue and assigned, its license review recorded, a dependency verified and impact followed from the Identity API to Pricing to Checkout one step at a time.
- All seven saved views issued their native filtered queries and returned the expected record.
- All five installed rules completed real scheduled runs at 2026-10-06 08:00 UTC without truncation; they opened findings for ownership gaps, unknown license reviews and unverified or stale dependencies among the test fixtures. Manual finding creation/resolution is covered separately.
- Twelve screenshots were inspected in light/dark modes: deprecated-applications queue, a service and an API with their direct dependents, a verified dependency, the native editor with all lifecycle states available, and the Polish shell's English fallback. Plain-choice fields display raw codes; other packs' context tabs in the composed workspace are not catalog resources.

API, CLI and web: merged Core `45cb18a306756bcbc666f3b2f6917e6201e67907`.

[Sanitized qualification receipt](evidence/qualification.json). [Storage receipt](evidence/recovery.json): with every object-storage GET returning 503 (positive control confirmed), a no-sample plan of the identical archive completed 20/20 steps; installation does not read object storage.

| Native surface                     | Light                                          | Dark                                          |
| ---------------------------------- | ---------------------------------------------- | --------------------------------------------- |
| Deprecated applications queue      | [image](evidence/deprecated-queue-light.png)   | [image](evidence/deprecated-queue-dark.png)   |
| Service dependents                 | [image](evidence/service-dependents-light.png) | [image](evidence/service-dependents-dark.png) |
| API dependents                     | [image](evidence/api-dependents-light.png)     | [image](evidence/api-dependents-dark.png)     |
| Verified dependency                | [image](evidence/dependency-light.png)         | [image](evidence/dependency-dark.png)         |
| Native editor                      | [image](evidence/editor-light.png)             | [image](evidence/editor-dark.png)             |
| Polish shell with English fallback | [image](evidence/polish-fallback-light.png)    | [image](evidence/polish-fallback-dark.png)    |

There are no upgrade, ownership-reconciliation, removal, extension-grant, immutable-release or production-apply gates: those operations are outside this seed's scope, and qualification does not claim they were performed.
