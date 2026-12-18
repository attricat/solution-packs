# Executed qualification

## Requalification after the PDF file-policy fix

The earlier archive declared a `document` MIME group, which Core never matches, so PDF source files were refused with 415. The source-file attribute now names `application/pdf`; nothing else changed.

Archive SHA-256: `957dac89e653d072929eb4666c8ea1656af1b1d1bf0d89f8e95ca3b9026b68e6` (previously `06de08c9…`). Requalified on a **fresh disposable instance** — its own database, object-store bucket, ports and Redis index, with nothing else installed beforehand, on merged Core `45cb18a306756bcbc666f3b2f6917e6201e67907` (API, CLI and web), after a reviewed no-sample PLM application (`d320c746…`, rebuilt from its review commit and byte-identical). The reviewed sample plan `f4806adc-0b6b-4d7f-8b4a-4a08a2b9c8c5` mapped both shared definitions exactly and completed as application `fb6ef64d-5da4-4a47-a5ad-31efbfd59fcb`, prefix `sustainabilityfinal`, 37/37.

- 18 offline tests, including a new file-policy regression test that fails against the old declaration.
- Unfiltered **12 main + 5 additional** host groups, the prerequisite suite, 9 installation groups and a new host regression suite (`scripts/file-policy-acceptance.mjs`) uploading a real PDF and text file, downloading the PDF and refusing unsupported bytes.
- All 14 setup checks; composed English coverage 227/227 in the fresh workspace.
- Scheduled rule runs were not repeated for the fixed archive: the disposable hosts were stopped at the maintainer's request before the next hourly run. Rule definitions are unchanged from the original qualification, whose real scheduled runs completed.

[Requalification receipt](evidence/requalification.json). The screenshots below come from the original qualification; the file-policy change does not affect them.

## Original qualification (superseded archive)

Final archive SHA-256:
`06de08c96ea5ebec2e49f6357bbe01026fdedc85bb67922a1646fe1c10a0a5b1`.

Qualified 2026-10-05 with Core API
`d33dd9ad87477f40876ebd574424d9be3a007cc4`, CLI `cc46767` (PR #380), web `07eadd5`
(PR #378), Node 25.0.0 and pnpm 11.25.0. Current checked-in pack contracts were
aligned from example `6623d58`; canonical master bytes from PLM `9d365b7`.
Testing used dedicated disposable databases/storage and private credentials,
never production. No merge or immutable release publication was performed.

## Passed evidence

- **17 offline tests**: deterministic declared-file archive/digests, schemas,
  exact canonical master bytes, 16-record DAG, all initial status edges,
  fraction/percentage fixture totals, constraints, ordinary editable technical
  review configuration, bounded workflows, native views and English coverage.
- Authoritative archive inspection, ready reviewed sample plan, completed apply:
  two exact PLM maps, five local blueprint creates and sixteen fictional records.
- **12 main host groups**: amount/mode/basis/type/scope/date failures, normalized
  concurrent constituent uniqueness, missing provenance, guarded review and
  stale writes, successful ordinary-permission technical reviews, incomplete and
  incompatible review outcomes, local-content invalidation, explicit manual
  composition impact review, actual declaration append/history-restore dependent
  invalidation, and real missing/incomplete/unsupported findings.
- **5 additional host groups**: quantity-unit and percentage bounds, actual
  expired-evidence finding, date validation on scalar append/history restore,
  forbidden initial/cleared review states, record/related-label/admin permission
  boundaries. These tests create separate fictional technical records.
- Installation acceptance: no-sample default, exact local/prerequisite mapping,
  prohibited prerequisite override, incompatible mapping, collisions, stale plan,
  original-plan retry, client-disconnect recovery, concurrent apply convergence,
  existing navigation and workspace-authored lexicon preservation. A separate
  temporary negative archive requiring unavailable PLM version 999 is blocked as
  prerequisite_incompatible; that fault-injection variant is never applied.
- **14/14 setup checks**; English workspace report **170/170** translated references,
  no missing plurals or untranslated entries (the workspace also contains prior
  composed packs). All labels are pack-native English, not machine translations.
- Chromium light/dark checks of actual assessments, states, findings, approval
  history and linked specifications; incoming composition list opened and both
  sample constituents resolved. No page errors. Final screenshots in `evidence/`.
  Workspace label is the deliberate lexicon preservation test; actors are local
  synthetic reviewers.

The first candidate also passed host tests. The final candidate adds explicit
native URL controls and a fuller setup checklist; the complete host suites and
installation tests were rerun against the final digest. Earlier duplicate
Materials workflows were disabled before final business testing. Installation
robustness intentionally creates additional workflow copies afterward.

## Reproduce safely

Use a fresh disposable workspace with reviewed published PLM prerequisites.
Build, inspect, plan with samples, review and apply the exact plan. Save the plan
JSON privately; run the main suite once per fresh dataset:

```sh
export ALLOW_DISPOSABLE_PACK_TEST=1
export ATTRICAT_SERVER=http://127.0.0.1:<dedicated-api-port>
# Privately provide ATTRICAT_TOKEN or ATTRICAT_SESSION_FILE.
node scripts/acceptance.mjs /private/reviewed-plan.json
node scripts/additional-acceptance.mjs /private/reviewed-plan.json
node scripts/prerequisite-acceptance.mjs
node scripts/file-policy-acceptance.mjs /private/reviewed-plan.json
node scripts/install-acceptance.mjs /private/reviewed-plan.json \
  dist/attricat.materials-sustainability-0.1.0.tar.zst
```

Set `ACLI` to the tested binary, or put it on PATH. Exact CLI mappings of
hyphenated blueprint codes need Core PR #380; the old CLI rejected valid codes
that its own planner generated. All 40 CLI tests, Clippy and actual mapped host
application passed with that fix. Native conditional status rendering needs
Core PR #378. `ACCEPTANCE_FILTER` is only a debug regex, not full-suite evidence.

The sample reference date is fixed. Date-relative findings depend on host time.
The tests explicitly preserve manual aggregation/line-impact/scientific review
boundaries; they do not assert a hidden calculator or transitive automation.
