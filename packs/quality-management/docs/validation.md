# Verification

## Local gate

`pnpm verify` runs 26 tests, builds twice and compares archive bytes. Tests cover declarations, schemas, canonical PLM bytes, identities, default-context facts, status graphs and permissions, locks, completeness, predicates, views, queues, lexicon/plurals and the sample DAG. Offline schema success is not proof of host enforcement.

The unassigned-actions queue uses generic scalar `is_set` filtering, merged in [Core #384](https://github.com/attricat/attricat/pull/384); hosts that only support equality filters are not compatible. Date controls use the native fix merged in [Core #382](https://github.com/attricat/attricat/pull/382). Vendored contracts are pinned to merged Core `45cb18a3`.

## Disposable-host runbook

Install and qualify a compatible `attricat.plm` first. Use the exact reviewed archive and a fresh optional-sample installation. Save inspect/plan/apply output privately, with no credentials in the evidence. Sample codes reserve identities in the shared PLM masters, so the sample-selected plan can be applied only once per workspace: run the suites below against **that** installation and do not create another sample plan.

```sh
export ALLOW_DISPOSABLE_PACK_TEST=1
export ATTRICAT_SERVER=http://127.0.0.1:58950
export ATTRICAT_SESSION_FILE=/private/path/owner-session.json
export REVIEWER_SESSION_FILE=/private/path/second-member-session.json
export ACLI=/private/path/to/acli

node scripts/acceptance.mjs /private/path/reviewed-plan.json
node scripts/additional-acceptance.mjs /private/path/reviewed-plan.json
node scripts/install-acceptance.mjs /private/path/reviewed-plan.json \
  dist/attricat.quality-management-0.1.0.tar.zst
```

These are operator-run test utilities outside the archive, not installers shipped inside it. Every business probe creates fresh fictional fixtures through `scripts/fixtures.mjs`; only the first main test reads the samples, and none mutates them. The caller needs disposable workspace administration for fixtures, personal-token/team/context setup and installation tests. Non-publisher probes use temporary `records.read`/`records.write` tokens, which are revoked. A second workspace member proves caller-relative `@me` and independent closure. Never use production.

Main acceptance has thirteen groups: installed model/PLM closure/samples; normalized and concurrent identities; specification limits, activation permission and locks; inspection scope and start gates; exact snapshots and inclusive/strict outcomes; completion and permissioned correction; nonconformance scope and recorded failures; action responsibility, evidence and non-future closure; closed-action resolution gates and ordered reopening; 428/409 status preconditions; the complete operator scenario with incoming traceability; presence and `@me` queues; warning findings.

Additional acceptance covers user/team responsibility with membership change and deleted teams; a second publisher closing an action that names someone else; locks against append, batch, history restoration and deletion; identity and chronology through append/history; default-context-only edits and status skips/rewinds, including restoration refused for a non-publisher; batch rollback; migration-target checks on a manually created test blueprint; Draft-source drift findings; read-only/no-read authorization. The migration probe is not a pack upgrade mechanism.

Installation probes cover no-sample apply with PLM reuse, original-plan retry, navigation preservation, collision blocking, exact and incompatible local mappings, refusal to override prerequisite-owned maps, missing and incompatible-range PLM prerequisites, disconnect/retry, concurrent apply, stale planning, all setup checks, duplicate sample reservation, preservation of subsequent business edits, and a temporary **test-only** second seed that refreshes a shared pack-origin lexicon term without overwriting a workspace entry. Only the probes' own rule copies are disabled afterward; ordinary resources remain.

## Qualified review artifact

Archive SHA-256: `065b2b9646b5615db8fbcdb68b34ef7c0bda6edb230bbc15dd8b74198e6819d9`.
The reviewed plan `60f3dd3e-da3a-47f1-8fea-ba337deb2d75` completed as application `e66a6b01-09c4-4226-b4c8-b085711d0f60`, prefix `qualityqualified`, 37/37 steps: six PLM blueprints mapped, five created, seven enabled rules, eight queues and eight samples.

- 26 offline tests and deterministic rebuild passed.
- Unfiltered final-artifact acceptance: **13 business + 9 additional groups** passed; 14 installation groups passed.
- All 22 setup checks passed. Composed English coverage was 335/335 references, with no missing translations, plural categories or orphans.
- The documented walkthrough ran on the samples as nine separate saves: specification Active, inspection In Progress, result Recorded (sample snapshot accepted unchanged), inspection Completed, nonconformance Under Review, action In Progress → Ready For Review → Closed, nonconformance Resolved.
- All eight saved views issued their native filtered queries (including `is_set` and caller-relative `@me`) and returned the expected record.
- All seven installed rules completed real scheduled runs at 2026-10-06 07:00 UTC without truncation; the failed-results rule opened 13 findings for recorded failures awaiting review, and the others found no violations. Manual finding creation/resolution is covered separately.
- Twelve screenshots were inspected in light/dark modes: unassigned queue, completed inspection with incoming results, recorded result, resolved nonconformance with incoming actions, the native editor, and the Polish shell's English fallback. The editor shows In Progress blocked with the native condition message until Responsible is set, and the empty Closed On label floats above the date segments. Plain-choice fields (outcome, severity) display raw codes; other packs' context tabs visible in the composed workspace are not Quality resources.

API, CLI and web: merged Core `45cb18a306756bcbc666f3b2f6917e6201e67907`. Exploratory runs on earlier builds are not qualification evidence.

[Sanitized qualification receipt](evidence/qualification.json) records exact counts, identifiers, runtime pins and scheduled runs. [Storage receipt](evidence/recovery.json): with every object-storage GET returning 503 through an owned proxy (positive control: a file download failed under the fault and succeeded without it), a no-sample plan of the identical archive still completed 29/29 steps. This file-less pack does not read object storage during installation; interrupted-request recovery of the original plan is covered by the installation suite. The fault was removed and direct storage restored.

| Native surface                     | Light                                        | Dark                                        |
| ---------------------------------- | -------------------------------------------- | ------------------------------------------- |
| Unassigned actions queue           | [image](evidence/unassigned-queue-light.png) | [image](evidence/unassigned-queue-dark.png) |
| Completed inspection               | [image](evidence/inspection-light.png)       | [image](evidence/inspection-dark.png)       |
| Recorded result                    | [image](evidence/result-light.png)           | [image](evidence/result-dark.png)           |
| Resolved nonconformance            | [image](evidence/nonconformance-light.png)   | [image](evidence/nonconformance-dark.png)   |
| Native editor                      | [image](evidence/editor-light.png)           | [image](evidence/editor-dark.png)           |
| Polish shell with English fallback | [image](evidence/polish-fallback-light.png)  | [image](evidence/polish-fallback-dark.png)  |

There are no upgrade, ownership-reconciliation, removal, extension-grant, immutable-release or production-apply gates: those operations are outside this seed's scope, and qualification does not claim they were performed.
