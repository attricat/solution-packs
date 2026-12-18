# Verification

## Local gate

`pnpm verify` runs 22 tests, builds twice and compares archive bytes. Tests cover declarations, schemas, standalone boundaries, identities, lifecycle graphs, edge permissions, locks, cross-record gates and checks, file policies, display-label sensitivity, rules, queues, lexicon/plurals and the sample DAG. Offline schema success is not proof of host enforcement.

## Disposable-host runbook

Use the exact reviewed archive and a fresh optional-sample installation. Save inspect/plan/apply output privately, with no credentials in the evidence. The additional suite creates and signs in a scoped test member through the local mail catcher, so it needs `MAIL_CATCHER_API` and workspace member management.

```sh
export ALLOW_DISPOSABLE_PACK_TEST=1
export ATTRICAT_SERVER=http://127.0.0.1:58950
export ATTRICAT_SESSION_FILE=/private/path/owner-session.json
export MAIL_CATCHER_API=http://127.0.0.1:58942/api/v1
export ACLI=/private/path/to/acli

node scripts/acceptance.mjs /private/path/reviewed-plan.json
node scripts/additional-acceptance.mjs /private/path/reviewed-plan.json
node scripts/install-acceptance.mjs /private/path/reviewed-plan.json \
  dist/attricat.museum-collections-0.1.0.tar.zst
```

Business probes build fresh fictional fixtures through `scripts/fixtures.mjs`; only the first main test reads the samples, and none mutates them. Non-publisher probes use temporary `records.read`/`records.write` tokens, which are revoked. Never use production.

Main acceptance has fourteen groups: installed model and samples; normalized and concurrent identities; accession recording, locks and correction; accessioning only owned objects with recorded accessions, and deaccession; competing attributions and assessment evidence; provenance ranges, parties and verification; exhibition scheduling and opening; loan periods, parties and exhibition containment; loan-object membership of reports and movements; activation and closure gates; atomic movement with location (and a failing batch rolling back); 428/409 preconditions; the full accession-to-return scenario; queues and warning findings.

Additional acceptance covers the **scoped-account security matrix** (a real member granted viewer only on Collection object reads objects but is refused accessions, loans and reports, does not see them in incoming lists or labels, cannot download a report photograph, search or administer members); image-only photographs and exact evidence-file policies; locks against append, batch, history, file upload and deletion; identities through history; default-context-only facts; a migration-target probe; read-only/no-read tokens.

After qualification, the scoped account's generated password was made to always include a symbol, an upper-case letter and a digit, as the host password policy requires; the qualified run happened to satisfy it. No assertion changed.

Installation probes cover no-sample apply, original-plan retry, navigation preservation, collisions, exact and incompatible mappings, workspace lexicon preservation, disconnect and concurrent retries, stale plans, setup checks, duplicate sample reservation, preservation of later business edits and a temporary test-only seed refreshing a shared pack-origin term.

## Qualified review artifact

Archive SHA-256: `de0201930827c263a96e109f0d33e9ae34b859e39ba319eea25b01f0e8b81540`.
The reviewed plan `7e91e692-8a6d-4ad9-a351-487576c6b0b6` completed as application `f3041b77-e110-4400-af6d-fd5826a466f2`, prefix `museumqualified`, 45/45 steps: twelve blueprints, five enabled rules, seven queues and nineteen samples.

- 22 offline tests and deterministic rebuild passed.
- Unfiltered final-artifact acceptance: **14 business + 7 additional groups** passed; 11 installation groups passed.
- All 24 setup checks passed. Composed English coverage was 471/471 references, with no missing translations, plural categories or orphans.
- The documented walkthrough ran on the samples: accession recorded and vase accessioned, provenance verified, one attribution disputed, pre-loan report completed, exhibition scheduled, opened and closed, loan scheduled and activated, dispatch and return each recorded with the location in one batch, return report completed, loan returned and closed. A helper bug in the first script invocation crashed after the committed dispatch batch; the second invocation verified every earlier state before continuing, as recorded in the receipt.
- All seven saved views issued their native filtered queries and returned the expected record.
- All five installed rules completed real scheduled runs at 2026-10-06 08:00 UTC without truncation; they opened findings for 20 owned test objects without a recorded accession, one disputed attribution and two unlocated objects. Manual finding creation/resolution is covered separately.
- Twelve screenshots were inspected in light/dark modes: active-loans queue, accessioned object with its incoming loan, closed loan with both movements, disputed attribution, native editor and the Polish shell's English fallback. The editor shows Scheduled blocked with the native condition messages until responsible party and destination are recorded, and later states disabled. Plain-choice fields display raw codes; other packs' context tabs in the composed workspace are not Museum resources.

API, CLI and web: merged Core `45cb18a306756bcbc666f3b2f6917e6201e67907`.

[Sanitized qualification receipt](evidence/qualification.json) records counts, identifiers, runtime pins and scheduled runs. [Storage receipt](evidence/recovery.json): with every object-storage GET returning 503 (positive control confirmed), a no-sample plan of the identical archive completed 26/26 steps; this pack's samples carry no files and installation does not read object storage. Interrupted-request recovery of the original plan is covered by the installation suite.

| Native surface                     | Light                                       | Dark                                       |
| ---------------------------------- | ------------------------------------------- | ------------------------------------------ |
| Active loans queue                 | [image](evidence/active-loans-light.png)    | [image](evidence/active-loans-dark.png)    |
| Accessioned object                 | [image](evidence/object-light.png)          | [image](evidence/object-dark.png)          |
| Closed loan and movements          | [image](evidence/loan-light.png)            | [image](evidence/loan-dark.png)            |
| Disputed attribution               | [image](evidence/attribution-light.png)     | [image](evidence/attribution-dark.png)     |
| Native editor                      | [image](evidence/editor-light.png)          | [image](evidence/editor-dark.png)          |
| Polish shell with English fallback | [image](evidence/polish-fallback-light.png) | [image](evidence/polish-fallback-dark.png) |

There are no upgrade, ownership-reconciliation, removal, extension-grant, immutable-release or production-apply gates: those operations are outside this seed's scope, and qualification does not claim they were performed.
