# Verification

## Local gate

`pnpm verify` runs 24 tests, builds twice and compares archive bytes. Tests cover declarations, schemas, portable references, lifecycle metadata, required-state facts, identities, hierarchy flags, positive quantities/units, incoming layouts, lexicon/plurals, safe optional files and sample DAG/assignment boundaries. Offline schema success is not proof of host enforcement.

## Disposable-host runbook

Use the exact reviewed archive and a fresh optional-sample installation. Save inspect/plan/apply output privately, with no credentials in the evidence. Main acceptance mutates initial lifecycle states and must **not** be rerun on already completed/cancelled/retired fixtures.

```sh
export ALLOW_DISPOSABLE_PACK_TEST=1
export ATTRICAT_SERVER=http://127.0.0.1:58950
export ATTRICAT_SESSION_FILE=/private/path/owner-session.json
export REVIEWER_SESSION_FILE=/private/path/second-member-session.json
export ACLI=/private/path/to/acli

node scripts/acceptance.mjs /private/path/reviewed-plan.json
node scripts/additional-acceptance.mjs /private/path/reviewed-plan.json
node scripts/file-policy-acceptance.mjs /private/path/reviewed-plan.json
node scripts/install-acceptance.mjs /private/path/reviewed-plan.json \
  dist/attricat.mro-0.1.0.tar.zst
```

These are operator-run test utilities outside the archive, not installers shipped inside it. The caller needs disposable workspace administration for fixtures, personal-token/team setup and installation tests. Business-operation probes use narrower read/write tokens without publication rights; those temporary tokens are revoked. A second existing workspace member proves that `@me` uses the actual caller and current team membership. Never use production.

Main acceptance has twelve groups: installed model/sample/file facts; normalized and concurrent identities; both hierarchy types including concurrent cycles; required/typed/same-asset facts; membership and ordinary-editor activation; status edges and 428/409 concurrency; usage constraints; completion/field feedback/editable history; post-completion inspection and incoming searches; later source drift; overdue cancellation; Asset/Plan graphs.

Additional acceptance covers user/team membership and deleted-team restoration, raw relationship append/cyclic history, identifier and date append/history, default-context and terminal-status bypass attempts, inspection source drift, a wholly fresh ordinary-operator registration-to-inspection scenario with files/history, batch rollback, migration-target checks on a manually created test blueprint, native file policy, and read-only/no-read authorization. The migration probe is not a pack upgrade mechanism.

Installation probes cover no-sample apply, unchanged original-plan retry, collision blocking, exact and incompatible mappings, existing navigation and workspace lexicon preservation, disconnect/retry, concurrent apply, stale planning, all setup checks, duplicate sample reservation and preservation of subsequent business edits. A temporary second **test-only** seed proves that shared pack-origin lexicon terms can refresh without overwriting a qualified workspace entry. Only the probes' own rule copies are disabled afterward; ordinary resources remain.

A disconnected client is not by itself proof of partial failure. Any storage-failure qualification must record a genuinely interrupted application, durable completed steps, and resumption of the same application without duplicate preceding mutations. Domain-identical unreleased fault fixtures must be identified separately from the qualified final archive.

## Native interface and representations

Inspect real detail/edit/table/incoming-list surfaces in light and dark modes. Check status chips and selectors, literal queue filters and the user/team assignment control; switch the shell language to exercise English fallback. Query shared queues through their native saved-view state. JSON API/CLI representations must retain machine status codes, never presentation translations. This seed supplies no custom export connector.

## Requalification after the PDF file-policy fix

The earlier archive declared a `document` MIME group. Core matches only exact MIME types or top-level families, so every PDF upload was refused with 415 although the pack promised PDF evidence. The three file attributes now name `application/pdf`; nothing else changed.

Archive SHA-256: `bc2a4530aa9c74f3ccd5858e4b09aff30e3990c69224aa5f36b50233a6e4b052` (previously `078a2729…`). Requalified on a **fresh disposable instance** — its own database, object-store bucket, ports and Redis index, with nothing else installed beforehand, on merged Core `45cb18a306756bcbc666f3b2f6917e6201e67907` (API, CLI and web). The reviewed sample plan `4e6c96c9-a247-4cff-8e66-47808305bff1` completed as application `42c9aab0-5f70-4a89-8309-7a33bf3d1285`, prefix `mroqualified`, 28/28.

- 25 offline tests, including a new file-policy regression test that fails against the old declaration.
- Unfiltered **12 business + 10 additional** host groups, 11 installation groups and a new host regression suite (`scripts/file-policy-acceptance.mjs`) that uploads a real PDF, text and PNG to each of the three file attributes, downloads the PDF and refuses unsupported bytes.
- All 14 setup checks; composed English coverage 227/227 in the fresh workspace.
- Genuine storage-failure recovery repeated on the fixed archive: a fixture differing only in one fictional Location name was interrupted by injected 503s at 23/28 durable steps and resumed in the same application to 28/28, preserving prior steps and three sample timestamps ([recovery receipt](evidence/recovery.json)).
- Scheduled rule runs were not repeated for the fixed archive: the disposable hosts were stopped at the maintainer's request before the next hourly run. Rule definitions are unchanged from the original qualification, whose real scheduled runs completed.

[Requalification receipt](evidence/requalification.json). The native screens, queues and walkthrough evidence below come from the original qualification; the file-policy change does not affect them.

## Original qualification (superseded archive)

### Qualified review artifact

Archive SHA-256: `078a27299c39807bd5be0339728eef71fcaf494c8030351a3e8ee317b49801a0`.
The reviewed plan `bec34630-50d6-4d42-a486-76e41851402a` completed as application `da05c38d-b59c-428d-a05a-de954990aef9`, prefix `mroqualified`.

- 24 offline tests and deterministic rebuild passed.
- Unfiltered final-artifact acceptance: **12 business + 10 additional groups** passed; 11 installation groups passed.
- All 14 setup checks passed. Composed English coverage was 290/290 references, with no missing translations or plural categories; owned pack references are also checked offline.
- All six saved views issued their actual native filtered queries and returned the expected records, including caller-relative `@me`.
- All five installed rules completed real scheduled runs at 2026-10-05 22:00 UTC, without truncation; the overdue run opened six findings. Manual finding creation/resolution is covered separately.
- An ordinary native editor save used the real principal picker and optimistic precondition to move a fresh order from Open to In Progress. Completed was disabled while Open. JSON projection retained `order_state: "completed"`, not a presentation label.
- Ten screenshots were inspected in light/dark modes: incoming asset history, completed order/usage, inspection, editor, and Polish-shell English fallback. Other packs' context tabs visible in the composed workspace are not MRO resources.

API: `77ccaf175d8374c7a2d951e882784727d5134ebb`; CLI: `cc46767f1f03bfb2616a7129e7705333a9c6327c`. Final browser qualification uses web `cdf6a82fea223a1b561a790956d6a75c182ece19`, the supporting generic [Core date-label fix, PR #382](https://github.com/attricat/attricat/pull/382). The fix keeps empty native date labels above browser placeholders; it changes no pack policy or API. Its 818 web tests, typecheck, lint and production build passed. Do not mistake the screenshot revision for the earlier unpatched web baseline.

[Sanitized qualification receipt](evidence/qualification.json) records exact counts, identifiers, runtime pins and scheduled runs. The original recovery receipt (since replaced by the requalification run above) identified a separate unpublished, domain-identical fixture: only a fictional Location name changed to obtain a fresh sample identity. An injected object-store GET 503 interrupted that application after 23/28 durable steps; the same plan/application resumed to 28/28, preserving completed steps and three previously created sample timestamps. The fault was removed and normal storage restored. This is separate from the final archive's installation proof, not a claim that its bytes were identical.

| Native surface                  | Light                                       | Dark                                       |
| ------------------------------- | ------------------------------------------- | ------------------------------------------ |
| Asset history                   | [image](evidence/asset-history-light.png)   | [image](evidence/asset-history-dark.png)   |
| Completed order and usage       | [image](evidence/completed-light.png)       | [image](evidence/completed-dark.png)       |
| Inspection                      | [image](evidence/inspection-light.png)      | [image](evidence/inspection-dark.png)      |
| Native editor                   | [image](evidence/editor-light.png)          | [image](evidence/editor-dark.png)          |
| Polish shell / English fallback | [image](evidence/polish-fallback-light.png) | [image](evidence/polish-fallback-dark.png) |

## Evidence scope

Record exact archive SHA-256, target build, reviewed plan/application, test counts, setup-check results, lexicon coverage, screenshots and remote CI status. Debug-filtered or partially completed test runs are exploratory evidence, not a complete pass. A version number, successful YAML parse or green offline suite cannot replace installation and business-path evidence.
