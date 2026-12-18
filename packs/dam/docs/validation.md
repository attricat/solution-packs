# Validation record

## Reviewed baseline

- Example: `6623d58d69496f4b8245eb4b44a638b815314009`.
- Private guide/index reviewed at `5009af0`.
- Vendored contracts compared byte-for-byte with Core `77ccaf175d8374c7a2d951e882784727d5134ebb`, including the controlled-status contract.
- Initial business qualification ran on the dedicated API process whose recorded build was `d33dd9ad87477f40876ebd574424d9be3a007cc4`. Following a dedicated-host restart, `/system/health` reported `77ccaf175d8374c7a2d951e882784727d5134ebb`; alternate-write-path, permission, installation, recovery and browser checks were completed against that build. These are separate historical pins, not an assertion that the running binary followed the moving Core checkout.
- CLI build: `cc46767`; web build: `07eadd5`. The supporting native-status and mapping fixes are now merged in Core (#378/#380).
- Local tooling: Node `v25.0.0`, pnpm `11.25.0`; the repository requires Node 24+ and CI uses `.node-version`.

## Exact candidate

`attricat.dam-0.1.0.tar.zst`

SHA-256: `42ac7c7ad6657ffec4113cf3ae9ac7c185dcd8b90eff99ab02578bcb6c7ba9fa`

Host inspection succeeded. The immutable `damqualified` plan was ready with no conflicts, all five blueprints mapped to new physical codes, six enabled rules, one enabled workflow, six shared searches and twelve explicitly selected samples. Actions, mappings and ordinary audit/automation warnings were reviewed before apply. Application completed. No production workspace, release publication or PR merge was used.

## Executed checks

| Gate | Result |
| --- | --- |
| `pnpm verify` | 24 tests: 10 packaging regressions and 14 domain/contract tests; deterministic build and declared files/digests verified |
| Main host acceptance | 11 unfiltered groups: native files, schemas/links/dates, 428/409 concurrency, readiness/permissions, locked license evidence, independent asset approval, rendition registration, actual metadata/collection discovery, direct invalidation, live findings and revocation |
| Alternate paths | 5 unfiltered groups: locked appends/restores/uploads; forbidden initial states and date appends/history; non-default override denial; workflow append/restore/relationship events; migration cannot exploit a relaxed target definition to change source-locked content |
| Authorization | 2 unfiltered groups: denied record/label/search/file disclosure without read permission; authorized original download; denied upload, record mutation and pack administration for an ordinary reader token |
| Installation | 10 groups: empty install/retry/navigation preservation; occupied codes; exact maps and lexicon preservation; incompatible map; disconnected-request recovery; concurrent apply; stale target; checks; permanent sample reservation; original sample-plan retry preserving identities and subsequent edits |
| Real mid-application recovery | Fault-injection probe described below: 23 completed steps survived a storage 503; the same application resumed to all 32 completed steps |
| Setup checks | 10/10 publication/navigation checks; separate tests establish business behavior |
| Lexicon | English host report has no untranslated references or missing plural categories; local tests cover all DAM-owned keys, contextual labels and plurals |
| Native UI | Six inspected light/dark viewport captures, no page errors; actual saved-view requests for pending/approved/dated/revoked queues return the expected fixtures |

A stale-write rejection during an exploratory rerun exposed redundant workflow listeners from repeated installation tests. The test now disables only its own four extra workflow copies after verification; historical copies were explicitly disabled in the disposable workspace. The unfiltered alternate-path suite then passed. This does not weaken concurrency or turn prefixes into workflow scopes.

The approved asset's file/relationship locks and the license's evidence locks were exercised, not inferred from readonly UI hints. File presence was tested through actual Core attachments and missing-file transition failures. Live findings were produced by real runs; local YAML/Ajv checks alone are not claimed as runtime proof. The migration test creates a separate disposable blueprint family, preserving the installed pack's published definitions.

## Reproduce on a disposable host

Authenticate through a private `ATTRICAT_SESSION_FILE` or `ATTRICAT_TOKEN`; use the reviewed sample-selected plan JSON after successful apply. The main suite needs a second actor's session file. Never rerun it as an initial-state test on already-mutated samples.

```sh
export ALLOW_DISPOSABLE_PACK_TEST=1
export ATTRICAT_SERVER=http://127.0.0.1:58950
export ATTRICAT_SESSION_FILE=/private/path/owner-session.json
export REVIEWER_SESSION_FILE=/private/path/independent-reviewer-session.json
export ACLI=/path/to/acli

pnpm verify
node scripts/acceptance.mjs /private/path/reviewed-plan.json
node scripts/additional-acceptance.mjs /private/path/reviewed-plan.json
node scripts/permissions-acceptance.mjs /private/path/reviewed-plan.json
node scripts/install-acceptance.mjs /private/path/reviewed-plan.json \
  dist/attricat.dam-0.1.0.tar.zst
```

These utilities create and mutate synthetic records, a test context, isolated migration revisions and additional installation namespaces. Installation tests deliberately customize an English lexicon entry to verify preservation. They are not installers, distributed workflows or production maintenance commands, and are not archived.

### Mid-application storage fault

This separate probe used identical domain/resources/file bytes and changed **only** the fictional studio's sample name to `Sample Lantern Recovery Studio`, creating a fresh sample identity. Reusing the already-reserved candidate dataset with a new prefix was correctly rejected; that safeguard was not bypassed or deleted.

Probe archive SHA-256: `73f36469158f41d292527f126dab27bf071dcd4d11517f1a1b70f44a9a57c853`. This is fault-injection evidence, **not the deliverable archive**.

1. Inspect/review a new sample-selected plan while storage is healthy.
2. On the isolated API only, route storage through a loopback fault proxy. Permit startup readiness, then reject object GETs with 503. Do not interrupt a shared or production object store.
3. Apply the reviewed plan. It returned `storage_unavailable` after 23/32 durable steps (all resources and three file-free samples). The application remained resumable with nine pending steps.
4. Restore the API's original storage configuration; retry **the same plan**.
5. Assert the same application ID, 32 completed steps, and byte-for-byte unchanged snapshots/timestamps for the original 23 completed steps. Remove the fault proxy.

The original candidate independently passed its exact-byte installation, sample reservation and retry tests. No capability is inferred from the probe's changed sample label. See [recovery evidence](evidence/recovery.json) and [qualification receipt](evidence/qualification.json).

## Limits

These tests do not establish legal correctness, production performance, external delivery, long-running scheduler availability, attribute-level redaction, retention guarantees, transitive invalidation or atomic cross-record decisions. Hourly definitions and manual runs are tested; scheduled operational reliability remains a host responsibility. No upgrade, removal or continuing ownership feature is claimed. The reviewed initial-install delivery boundary supersedes those early proposal expectations.
