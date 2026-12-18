# Verification

## Local gate

`pnpm verify` runs 23 tests, builds twice and compares archive bytes. Tests cover declarations, schemas, standalone boundaries, identities, status graphs, edge permissions and separation of duties, locks, the content-bound approval and retention options, the single-current release key, the exact PDF file policy, linked checks and gates, principals, rules, queues, lexicon/plurals and the sample DAG with its two PDFs. Offline schema success is not proof of host enforcement.

File policies must name exact MIME types or top-level families: Core matches `application/pdf`, not a `document` group.

## Disposable-host runbook

Use the exact reviewed archive and a fresh optional-sample installation. Save inspect/plan/apply output privately, with no credentials in the evidence. Two workspace members with record publication permission are required, because approval and change decisions refuse the submitter.

```sh
export ALLOW_DISPOSABLE_PACK_TEST=1
export ATTRICAT_SERVER=http://127.0.0.1:58950
export ATTRICAT_SESSION_FILE=/private/path/owner-session.json
export REVIEWER_SESSION_FILE=/private/path/second-member-session.json
export ACLI=/private/path/to/acli

node scripts/acceptance.mjs /private/path/reviewed-plan.json
node scripts/additional-acceptance.mjs /private/path/reviewed-plan.json
node scripts/install-acceptance.mjs /private/path/reviewed-plan.json \
  dist/attricat.engineering-document-control-0.1.0.tar.zst
```

These are operator-run test utilities outside the archive. Business probes build fresh fictional fixtures through `scripts/fixtures.mjs`; only the first main test reads the samples, and none mutates them. Non-publisher probes use temporary `records.read`/`records.write` tokens, which are revoked. Never use production.

Main acceptance has fifteen groups: installed model and samples with PDFs; normalized and concurrent identities; same-document predecessor/change-request scope, acyclic history and the PDF-only policy; submission gates and In Review locks; review-record decisions; approval permission, separation of duties and review gates; approval voiding on covered edits and new files; release facts, locks, deletion refusal and the single-current key under concurrent releases; atomic batch supersession and release (and a wrongly ordered batch rolling back); change-request decisions and implementation; transmittal sending and locks; 428/409 preconditions; the complete scenario with incoming traceability; review queues; warning findings.

Additional acceptance covers team reviewers and membership/deletion; approval voiding by append and locks against append, batch, history, file upload and deletion; the native retention hold; identities through append/history; history restoration refused for non-publishers and for the submitter; default-context-only facts; a migration-target probe on a manually created test blueprint; read-only/no-read authorization including file downloads.

Installation probes cover no-sample apply, original-plan retry, navigation preservation, collisions, exact and incompatible mappings, workspace lexicon preservation, disconnect and concurrent retries, stale plans, setup checks, duplicate sample reservation, preservation of later business edits and a temporary test-only seed refreshing a shared pack-origin term.

## Qualified review artifact

Archive SHA-256: `e86f0944db12c054838d75008db3b17be8719866082072f5c5f9c44a6e5739d7`.
The reviewed plan `8bb8ec7d-1481-4bb7-86ba-71d098639b04` completed as application `c7619405-9eef-4d54-a3d7-b246df17565f`, prefix `edcqualified`, 28/28 steps: five blueprints, five enabled rules, nine queues, seven samples and two sample PDFs.

- 23 offline tests and deterministic rebuild passed.
- Unfiltered final-artifact acceptance: **15 business + 8 additional groups** passed; 11 installation groups passed.
- All 10 setup checks passed. Composed English coverage was 375/375 references, with no missing translations, plural categories or orphans.
- The documented walkthrough ran on the samples in thirteen saves by two members: A submitted, reviewed, approved and released; CR-100 accepted; B submitted, both sample reviews decided, B approved; A superseded and B released in one atomic batch; CR-100 implemented; TR-100 sent.
- All nine saved views issued their native filtered queries, including `is_set` and caller-relative `@me`, and returned the expected record.
- All five installed rules completed real scheduled runs at 2026-10-06 08:00 UTC without truncation; they opened findings for an accepted change without a released implementation, a draft transmittal of an unreleased revision and two orphaned pending reviews. Manual finding creation/resolution is covered separately.
- Fourteen screenshots were inspected in light/dark modes: the unassigned-review queue, the document's current release, the released revision with its review records, native approval digests and retention holds, the superseded revision's successor, the sent transmittal, the native editor and the Polish shell's English fallback. The editor shows In Review blocked with the native condition message until a PDF is attached, and later states disabled. Record-control panels repeat per context because the composed test workspace contains other packs' contexts; plain-choice fields display raw codes.

API, CLI and web: merged Core `45cb18a306756bcbc666f3b2f6917e6201e67907`.

[Sanitized qualification receipt](evidence/qualification.json) records counts, identifiers, runtime pins and scheduled runs. [Recovery receipt](evidence/recovery.json) identifies a separate unpublished fixture differing only in one fictional document title, to obtain a fresh sample identity. With every object-storage GET returning 503, staging its sample PDFs interrupted that application after 22/28 durable steps; the same plan and application resumed to 28/28, preserving the completed steps and the sample record created before the fault. The fault was removed and direct storage restored.

| Native surface                     | Light                                           | Dark                                           |
| ---------------------------------- | ----------------------------------------------- | ---------------------------------------------- |
| Unassigned pending reviews         | [image](evidence/unassigned-queue-light.png)    | [image](evidence/unassigned-queue-dark.png)    |
| Document and current release       | [image](evidence/document-light.png)            | [image](evidence/document-dark.png)            |
| Released revision and controls     | [image](evidence/released-revision-light.png)   | [image](evidence/released-revision-dark.png)   |
| Superseded revision and successor  | [image](evidence/superseded-revision-light.png) | [image](evidence/superseded-revision-dark.png) |
| Sent transmittal                   | [image](evidence/transmittal-light.png)         | [image](evidence/transmittal-dark.png)         |
| Native editor                      | [image](evidence/editor-light.png)              | [image](evidence/editor-dark.png)              |
| Polish shell with English fallback | [image](evidence/polish-fallback-light.png)     | [image](evidence/polish-fallback-dark.png)     |

There are no upgrade, ownership-reconciliation, removal, extension-grant, immutable-release or production-apply gates: those operations are outside this seed's scope, and qualification does not claim they were performed.
