# Solution-pack fixture generators

> **Status: convention.** The [Car Dealership pack](../packs/car-dealership.md)
> is the reference implementation. Other packs do not have a generator yet;
> add one following this guide when a pack is next developed.

A fixture generator is a script in a pack repository that loads realistic data
into a workspace where the pack is already applied. It writes through the
public Attricat API as an ordinary client, so every record passes the pack's
schemas, checks, status transitions, rules and workflows. It is development
tooling for demonstrations, manual testing, business-scenario rehearsal and UI
work. It is never part of the archive and never runs during installation.

## Fixture generators and sample data

| | [Sample data](solution-pack-sample-data.md) | Fixture generator |
| --- | --- | --- |
| Ships in the archive | Yes, opt-in at planning | No; lives beside `pack/` |
| Runs during | Pack application | A developer's explicit command |
| Scale | Tens of records | Hundreds or thousands |
| Statuses and user or team assignments | Not allowed | Allowed, through real transitions |
| Publication, teams, reusable attributes, rule runs | No | Yes |
| Repeatable | Once per release and dataset | Any number of times, by seed or prefix |
| Audience | Customers trying a pack | Pack and Core developers, demos |

Keep shipping sample data when customers should see a few records after
installation. Use a generator for everything a sample cannot express: record
histories, approvals, published listings, open findings, assignments, volume.

## Repository layout

```text
generator/
  generate.mjs        Command line entry point and the pack description
  lib/                API client, runtime, dev sign-in, pack install
  scenarios/          One module per business scenario
  data/               Domain data and deterministic builders
  assets/             Images and documents, with ATTRIBUTION.md
  README.md           What each scenario creates and how to run it
tests/generator.test.mjs   Offline tests of the generated data
.generator-state/          Checkpoints and cached tokens (git-ignored)
```

Add a `fixtures` script to `package.json`:

```json
"scripts": { "fixtures": "node generator/generate.mjs --install" }
```

Use Node.js built-ins only (`fetch`, `FormData`, `node:util` `parseArgs`); the
generator may import the pack's own `scripts/pack.mjs` to build the archive.

## Run contract

Every generator accepts the same core options so that any pack can be loaded
the same way into a running instance.

| Option or variable | Meaning |
| --- | --- |
| `--worktree <path>` | Target an Attricat worktree: read `API_PORT` from its `.worktree` file and use `http://127.0.0.1:<port>/api`. |
| `ATTRICAT_SERVER` | API base URL including `/api`, when `--worktree` is not given. |
| `ATTRICAT_TOKEN` | Personal access token. When unset, sign in with the server's sample owner (see below). |
| `--prefix <prefix>` | The prefix the pack was applied with. Every physical code is derived from it: `<prefix>_<key>` for blueprints, contexts and rules. Give it a sensible default. |
| `--install` | When the prefix is not installed, build the archive and plan and apply it with `--blueprint-publication publish`. Never touch an existing installation. |
| `--scenario <name>`, `--size <profile>`, `--seed <n>` | Which data to load, how much, and which deterministic variant. |
| `--resume`, `--status`, `--dry-run` | Continue a checkpoint, show it, or print the planned counts without contacting the API. |
| `--progress <tty\|json>` | Human or machine-readable progress. |

The outcome to aim for is one command against a started worktree:

```sh
pnpm install
pnpm fixtures --worktree ~/projects/attricat/attricat/tasks/<worktree>
```

### Signing in without a token

Attricat development servers expose sample accounts when
`ATTRICAT_SAMPLE_ACCOUNTS` (or demo mode) is on: `GET /auth/sample-logins`
returns the workspace identifier, the shared password and the account emails,
and `null` otherwise. When `ATTRICAT_TOKEN` is unset, the generator:

1. reads `/auth/sample-logins` and fails with a clear "set ATTRICAT_TOKEN"
   message when it returns `null`;
2. signs in as the `owner` account with `POST /auth/login` and keeps the
   `attricat_session` and `attricat_csrf` cookies;
3. creates a personal access token with `POST /personal-access-tokens`,
   sending the cookies and the `X-Attricat-Csrf` header, labelled
   `fixture-generator`, with a short expiry and exactly the permissions the
   generator declares (plus `solution_packs.manage` for `--install`);
4. caches the token per server port in `.generator-state/` (mode `0600`) and
   reuses it while it is valid, unexpired and has the same permissions.

Declare the permission list in the generator and repeat it in its README for
people who create their own token. A real token always takes precedence.

### Installing on demand

`--install` probes one of the pack's blueprints by its prefixed code. If it is
missing, it builds the archive with the pack's build tool, uploads it to
`POST /solution-packs/plans?prefix=<prefix>&blueprint_publication=publish` as
`application/zstd`, refuses a plan that is not `ready` (reporting its conflict
reasons), and applies it with `POST /solution-packs/plans/<id>/apply`. A
changed pack cannot update an installed prefix: tell the user to choose a new
prefix or reset the development database (`just reset-db` in the worktree).

### Safety

- Refuse non-local targets unless `ALLOW_NON_LOCAL_GENERATOR_TARGET=1`.
- Never write secrets or tokens anywhere but the git-ignored state directory.
- Never point a generator at a production workspace.

## Writing a generator

**Write through the API only.** Use `POST /v1/records` with scalar and
relationship values and staged `files`, `PUT /v1/records/{id}` with
`expected_updated_at` for later changes, and the publication, team, reusable
attribute and rule endpoints. Never use SQL. The generator is then also an
integration test of the pack.

**Resolve codes from the prefix and fail early.** A `preflight` phase looks up
every blueprint and context the scenario uses and stops with "apply the pack
with `--prefix X`, or rerun with `--install`" when one is missing.

**Be deterministic.** Seed a PRNG per record (`seed * k + index`) so a seed
always produces the same data, and derive dates from the run's start date
recorded in the checkpoint. Vary the seed to load a second copy: unique keys
such as identifiers must include the seed.

**Distribute deliberately.** Index records so that each dimension cycles
evenly (for example brand = `index % brands`, model = `floor(index / brands) %
models`), and give statuses fixed ratios over a short cycle. Test the
distribution.

**Respect the pack's rules instead of working around them.**

- Status transitions are enforced on create too. Create a record only with an
  initial value the pack declares (`from: null`), and reach other statuses
  through real transitions with `expected_updated_at`. This also records the
  status history a demonstration needs.
- Save a status change on its own, as the record page does, when a workflow
  filters on the changed fact (`facts.0.attribute_code`): set the dependent
  values first, then the status.
- Locked statuses refuse later edits, so attach files and reusable attributes
  before a record enters them, or skip locked records.
- Separation of duties applies to the generator's user: leave approvals that
  require a second person for the demonstration.
- Publish last. Any later edit withdraws a publication. Publish only records
  that satisfy the channel's required rules.

**Make it resumable.** Split the work into named phases and keep each phase's
cursor in a checkpoint under `.generator-state/`, keyed by scenario, prefix,
size and seed. Save after each record, serializing writes when work runs
concurrently. When a create fails on a unique key because an earlier run
created the record before it could save, adopt the conflicting record ID from
`error.details.conflicting_record_id`. On failure, store the error in the
checkpoint and print which record failed and in which state.

**Produce findings on purpose.** A demonstration needs some open findings:
records without a required photo, a duplicated identifier for a uniqueness
rule, reference records nothing points to. Run every enabled rule once at the
end (`POST /rules/{id}/run-now`), except rules that only gate a publication
channel, which would report every unpublishable record.

**Use real names, fictional people.** Real brands, products or standards make a
demonstration credible. People, companies acting as the customer, emails,
phone numbers and addresses must be fictional; use `.example` domains and
non-assignable numbers.

**License assets.** Prefer freely licensed images (for example from Wikimedia
Commons), record the source, author and license of each in
`assets/ATTRIBUTION.md`, and keep them small (about 1280 px wide). Generate
documents such as PDFs in code instead of bundling binaries when possible.

## Scenarios

A scenario is a module that exports an `id`, `profiles` (named sizes),
`plan(profile)` (counts for `--dry-run` and progress) and an ordered list of
`phases`, each `{ name, run(ctx) }`. The runtime resumes phases by name and
passes a context with the API client, prefix-based `code()`, resolved
blueprint and context IDs, the checkpoint state, and helpers to count records,
publish and save. Add business situations, such as a clearance sale or an
audit backlog, as new scenarios rather than as pack changes.

## Tests

Keep the generator's data builders free of I/O so `pnpm test` can check them
without a server:

- distribution and counts per profile;
- determinism for a seed and difference across seeds;
- identifier validity and uniqueness;
- consistency with the blueprint's checks and status transitions;
- that the attribute codes a scenario writes exist in the pack blueprints;
- that every lexicon reference in the blueprints has a translation.

Then run the generator against a freshly reset development worktree before
merging: one `pnpm fixtures --worktree <path>` must finish with no failed
writes.

## Host behaviours found while building the reference generator

- Reusable attribute definitions take `value_schema` as a nested mapping, not a
  JSON string as in blueprints.
- Standalone pack rules name another blueprint in a predicate by its
  pack-local code (`blueprint_code: vehicle`), not its logical key.
- Rules embedded in a blueprint's `rules` are created as drafts with an
  unprefixed code, which collides when the pack is applied twice. Use
  standalone rule resources.
- A table column through the blueprint's own hierarchy (`parent.name` on a
  tree) makes planning report a dependency cycle.
- `system_metadata_merge` stores a dotted key such as `a.b` literally.
