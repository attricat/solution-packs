# Qualification evidence

## Reviewed target

- Core API: `683d80b1178e6215a0e44b32f47e6b1e9e5370c2`.
- Web client: same Core plus [Core PR #378](https://github.com/attricat/attricat/pull/378)
  (`07eadd5`). This fixes the generic web parser rejecting conditional status
  metadata. **Deploy that fix before using the native controlled-status UI.**
  No server enforcement was weakened or pack conditions removed as a workaround.
- Node 25.0.0, pnpm 11.25.0; pack schemas are byte-identical to the pinned Core.
- Dedicated disposable database and separate object-storage bucket; no
  production mutations. Two distinct test actors for submit/release.
- Qualified archive SHA-256:
  `d320c746bce859bcbcfd4fdc093ecf3aa30b69509bac43a3c7cba6c19877260c`.
  Archives are CI artifacts for review, not a published immutable release yet.

## Executed gates

| Gate | Evidence |
| --- | --- |
| `pnpm verify` | 17 passing packaging/domain tests, schema/YAML lint, deterministic build/checksum |
| Host inspection | Built archive accepted by the authoritative Core compiler |
| Sample-selected plan/apply | Reviewed ready plan, no conflicts/extensions, 11 ordinary sample records; completed application |
| `scripts/acceptance.mjs` | All 9 runtime groups passed (below) |
| `scripts/install-acceptance.mjs` | No-sample application; ordinary and concurrent original-plan retry; caller-disconnect recovery; exact maps; incompatible maps/collisions; stale plan; navigation and lexicon preservation |
| Setup checks | 12/12 publication/navigation checks passed |
| Rule execution | Manual line-complete evaluation produced an open missing-supplier finding on draft B |
| English lexicon report | No untranslated references or missing plural categories |
| Browser | Real sample detail and incoming BOM list in light/dark, readable translated Draft chip and Sample marker; no page errors. Workspace-authored label override survived further pack applications |
| Core regression fix | 169 web test files / 812 tests, typecheck and targeted ESLint passed |

Runtime groups test:

1. Independent sample revisions/BOMs/quantities and Sample markers.
2. Blank identifiers/names, positive quantities, waste bounds, normalized unique
   codes and concurrent duplicate creation (exactly one winner).
3. Linked currency agreement, one BOM per revision and composite line identity.
4. Initial/forbidden edges, incomplete line/BOM release, snapshot mismatch and
   missing status preconditions, with unchanged timestamps after rejection.
5. Permission-limited actor denied release and pack administration; invalid
   principal assignment denied. The test revokes its temporary token.
6. Stale status precondition returns conflict.
7. A failed ordered release batch rolls back the earlier line transition.
8. The submitter cannot release; a distinct authorized actor atomically releases
   line, BOM and revision, creating local content approval evidence.
9. Locks reject content edits, reparenting and deletion; new membership is
   blocked; corrections are status-only and top-down; editing A preserves B.

These are concrete pack-definition/API tests, not a claim that pack lint
reimplements Core or re-runs its entire cross-writer conformance suite.
Migrations/restores/extensions/workflows use Core's common validators; no custom
writer is introduced here. There are no upgrade/uninstall acceptance gates:
those operations are outside the current installation-seed contract.

## Reproduce safely

Build and inspect first. Create a sample-selected plan in a **fresh disposable
workspace**, review every action and apply that exact ID. Save the JSON from
`acli solution-pack plan get <id>` to a local file; never commit sessions or
tokens. Configure two different principals with publication permission (the
owner and reviewer). Then run:

```sh
export ALLOW_DISPOSABLE_PACK_TEST=1
export ATTRICAT_SERVER=http://127.0.0.1:<dedicated-api-port>
# ATTRICAT_TOKEN + REVIEWER_TOKEN, or ATTRICAT_SESSION_FILE + REVIEWER_SESSION_FILE
node scripts/acceptance.mjs /private/path/reviewed-plan.json
# Uses acli from PATH, or set ACLI to its absolute path.
node scripts/install-acceptance.mjs /private/path/reviewed-plan.json \
  dist/attricat.plm-0.1.0.tar.zst
```

The business harness changes the fictional records and is intended for a fresh
sample installation, not repeated blind replay. The installation harness makes
several additional test installations, a deliberate code collision, and a
workspace lexicon override. Never point either at production. The optional
`ACCEPTANCE_FILTER` is for focused debugging, not full qualification evidence.

For browser acceptance, use the same disposable API, open revision B, verify
the status chip and Sample badge, open Bills of materials, edit ordinary fields
and review forbidden status choices. Check both themes. Captured synthetic
screenshots are in `evidence/`; they show the deliberate lexicon override.
