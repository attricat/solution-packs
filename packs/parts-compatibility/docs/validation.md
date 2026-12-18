# Qualification evidence

Qualified against Core API `683d80b1178e6215a0e44b32f47e6b1e9e5370c2` and web
`07eadd5` ([Core PR #378](https://github.com/attricat/attricat/pull/378), required
for conditional native status controls). Node 25.0.0, pnpm 11.25.0. All testing
used a dedicated disposable database and object-storage bucket, not production.

Qualified archive SHA-256:
`48c9a236f5776d43dad8a154621560c180e97134be037a5c02180f09dd22bcb1`.
No immutable release was published; review artifacts are built by CI.

## Executed

- `pnpm verify`: 17 passing offline packaging/domain tests, deterministic
  archive/checksum, declared-file safety, schemas, sample DAG and initial edges,
  required references, review locks/approval configuration and English coverage.
- Authoritative `acli solution-pack inspect`, reviewed ready plan, completed
  sample-selected application with 18 records; 14/14 post-apply checks.
- `scripts/acceptance.mjs`: **12 passing real-host groups**: structured numeric
  and text specification constraints; normalized/concurrent identity conflicts;
  distinct original/candidate, specification ownership and model/scope checks;
  cross-reference rejection and linked candidate-fitment prerequisites; missing
  and stale status preconditions; restricted actor denial; successful scoped
  validation, locks/deletion and approval evidence; changed technical source
  invalidating both direct dependents; re-review/withdrawal/correction; scalar
  append and history restore invalidation; enabled bounded workflow inspection.
- `scripts/install-acceptance.mjs`: no-sample install, same-plan retry, exact and
  incompatible maps, collisions, stale plan, client-disconnect original-plan
  recovery, concurrent apply convergence, unrelated navigation and
  workspace-authored lexicon preservation; all setup checks passed.
- English lexicon report: no untranslated references or missing plurals.
- Real Chromium light/dark rendering: labelled Unverified chip, Sample marker,
  structured links, review flag, data-quality finding and content_changed
  approval history; no page errors. Synthetic screenshots in `evidence/` show
  the deliberate workspace label override and local test actor.

An earlier candidate was also qualified; the final artifact adds explicit
scalar-append/history-restore/migration workflow triggers. The final host tests
were rerun with only this candidate's workflow enabled before installation
robustness created additional test installations. Do not install duplicate
active workflow copies casually; review every plan's enabled automation.

## Reproduce

Use a **fresh disposable workspace**. Build, inspect, plan with published
blueprints and samples, review the exact plan, apply it, and save the JSON from
`acli solution-pack plan get <id>` locally. Then:

```sh
export ALLOW_DISPOSABLE_PACK_TEST=1
export ATTRICAT_SERVER=http://127.0.0.1:<dedicated-api-port>
# Provide ATTRICAT_TOKEN or ATTRICAT_SESSION_FILE through a private environment.
node scripts/acceptance.mjs /private/path/reviewed-plan.json
# ACLI may name an absolute current CLI binary; otherwise acli is read from PATH.
node scripts/install-acceptance.mjs /private/path/reviewed-plan.json \
  dist/attricat.parts-compatibility-0.1.0.tar.zst
```

Business acceptance mutates samples, waits for asynchronous direct review
updates and is intended to run once per fresh sample set. Installation
acceptance adds several test namespaces, a deliberate collision and a workspace
lexicon override. Never use either against production. `ACCEPTANCE_FILTER` is
for debugging, not evidence of a full pass.

Inspect ordinary workflow run targets when a source changes: targets commit
separately, retry failures and do not cascade. The tests do not claim arbitrary
transitive compatibility, unbounded fan-out, retained technical snapshots,
file events or deletion-trigger propagation. These explicit delivered-contract
limits are documented in capabilities.md. No pack upgrade or undo acceptance
is claimed: the installation-seed contract provides no upgrade, and undoing an
installation was not part of this qualification.
