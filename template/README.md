# Attricat Solution Pack Example

A minimal, installable starting point for future Attricat solution packs.
**Keep Core generic. Make Solution Packs opinionated.**

This folder is the starter pack every pack is copied from. It is not a PLM/PIM implementation
or a new pack format. It targets Attricat's shipped solution-pack v1 contract.

## What it demonstrates

- Item and Category blueprints with required, non-empty names.
- An Item → Category relationship using a pack-local logical reference.
- Native dropdown/table views and Explore navigation (no custom UI or branding).
- Setup guidance and informational post-apply checks.
- Two fictional sample records, created only when explicitly selected.
- Node.js tooling for schema/YAML lint, SHA-256 generation, reproducible packaging,
  tests, and CI artifacts.

No extensions or external services are required by this example.

## Quick start

Install Node.js 24+ and pnpm (the version is pinned in `package.json`).

```sh
pnpm install --frozen-lockfile
pnpm verify
```

Individual commands:

```sh
pnpm check   # JSON Schema and YAML authoring lint; no API calls
pnpm test    # Node.js test runner; no server needed
pnpm build  # creates the archive and its checksum in dist/
```

Output:

```text
dist/attricat.solution-pack-example-0.1.0.tar.zst
dist/attricat.solution-pack-example-0.1.0.tar.zst.sha256
```

Only files explicitly referenced by the template enter the archive. The build
adds a root `solution-pack.json` with computed digests. It never packages the
repository README, tools, dependencies, CI files, or the source template itself.
`pack/README.md` is separate because the host permits only restricted guidance
Markdown: no code blocks, HTML, images, or external links. These guidance files
must be trimmed, including **no final newline**; `.editorconfig` records this
exception and local lint checks it.

Sorted entries and fixed tar metadata make repeated builds byte-identical with
the same inputs, Node/zstd runtime, and locked dependencies. Compression output
may change across runtime versions; publish immutable artifacts rather than
rebuilding an existing release. Node's built-in zstd support can print an
experimental-feature warning on some supported versions.

## Inspect, plan, and apply

Use a current `acli` built from Attricat. Authentication needs a workspace
administrator with `solution_packs.manage`. Use `ATTRICAT_TOKEN` through your
secret manager or the CLI's session-file workflow; never commit credentials.
`ATTRICAT_SERVER` selects the server; `acli` also supports the worktree `.env`
configuration. When testing a local Attricat worktree, read its `.worktree` file
for the assigned API port instead of assuming a default.

```sh
# Set API_PORT from your Attricat worktree's .worktree file first.
export ATTRICAT_SERVER="http://127.0.0.1:${API_PORT:?Set API_PORT first}"
acli health
acli solution-pack inspect --file dist/attricat.solution-pack-example-0.1.0.tar.zst
acli solution-pack plan create \
  --file dist/attricat.solution-pack-example-0.1.0.tar.zst \
  --prefix example \
  --blueprint-publication publish
```

For a remote host, set `ATTRICAT_SERVER` to its real HTTPS URL instead. This example requires `publish`, because its
required Explore navigation entries depend on published blueprints. Planning
itself does not publish anything.

Review the returned plan ID, readiness, actions, and conflicts, then explicitly
apply that exact plan:

```sh
acli solution-pack plan get <plan-id>
acli solution-pack apply <plan-id>
acli solution-pack applications get <application-id>
acli solution-pack checks list <application-id>
```

The prefix produces codes such as `example_item` and `example_category`. A
collision is not permission to overwrite a blueprint: choose another prefix,
or explicitly map an exactly compatible published blueprint per the host docs.

For a sample-data walkthrough, use an isolated development workspace and add
`--include-sample-data` to the **plan** command. Apply still takes only the plan
ID. Open Items and Categories in Explore; check the Sample badges, required-name
validation, and the item's category relationship. Samples can trigger enabled
workflows/extensions and their values can remain in ordinary audit/event
history. A synthetic attestation is not proof that arbitrary data is safe.

Retry the original plan ID to resume a partial application. Do not create a
fresh sample-selected plan expecting it to replay the same dataset: the host
reserves same-release dataset identity. Applying is resumable, not a whole-pack
rollback transaction. There is no automatic cleanup. An administrator can undo
the installation instead; see
[Undo an installation](https://github.com/attricat/solution-packs/blob/main/docs/solution-packs.md#undo-an-installation).

## Make your own pack

1. Copy this `template/` folder to `packs/<name>/` in
   [attricat/solution-packs](https://github.com/attricat/solution-packs), and
   add a page for it to the pack index there. CI picks the new folder up
   without changes.
2. Rename `package.json` metadata and the ID, name, version, and description in
   `pack/solution-pack.template.json`. The pack ID is immutable after release.
   `package.json` describes tooling; the manifest version identifies pack releases.
3. Replace Item/Category with your domain model. Add each file to the template.
   Relationship targets use logical keys such as `blueprints/category`; sample
   facts use `blueprints/item/attributes/name`. Never copy workspace UUIDs.
4. Update navigation, checks, checklist, and pack-local guidance. Keep logical
   keys stable after publication. Remove the sample-data declaration and file
   if the pack should not ship demonstration records.
5. Review every sample and default value as fictional, non-sensitive content.
   Do not include emails, real people, credentials, URLs, or customer records.
6. Run `pnpm verify`, inspect on the target host, review/apply in a disposable
   workspace, and exercise a real domain scenario. CI is offline authoring lint,
   not a substitute for server validation or integration testing.
7. Bump the manifest version and update `pack/RELEASE_NOTES.md` before publishing
   a new immutable archive. Keep distribution separate from installation;
   the host accepts an administrator-uploaded archive, not a repository URL.

The template permits adding other shipped resources (assets, extension
requirements/layouts, and guidance). Consult upstream documentation first.
A pack can install the extensions it requires: applying a plan installs,
configures, grants, and enables each missing required or optional extension
from the official Attricat extension registry, without a separate approval.
Packs never ship extension code, use other registries, or upgrade or
reconfigure existing installations. See
[Extension installation](https://github.com/attricat/solution-packs/blob/main/docs/solution-packs.md#extension-installation) for the
consequences for version ranges, configuration templates, and dependencies.

## Shipped boundaries

Applied resources become ordinary workspace resources; the pack does not retain
ownership. Packs can provision contexts and gated publication channels, rules,
workflows, saved searches, and fictional file/context samples. Explicit
prerequisites reuse exact blueprints from already-applied packs. Planning and
applying an archive never installs them; the web install does, from the
registry. An administrator can undo an installation. There is no generic
settings merge, automatic resource adoption, blueprint update, or export.

A pack is a one-time seed for a new installation. Planning a later release
does not relate it to an earlier application: there is no upgrade path for an
installed pack, and a new version cannot update the resources an earlier one
created. Assess missing generic capabilities separately instead of inventing
manifest fields.

## Repository layout

```text
pack/                      Source content allowed into the archive
  solution-pack.template.json
  blueprints/              Domain schemas and native views
  workspace/               Bounded Explore defaults
  setup/                   Informational checklist
  checks/                  Informational predicates
  sample-data/             Optional fictional records
scripts/pack.mjs            Node.js build and lint tool
tests/                     Packaging regression tests
contracts/                 Pinned, unmodified upstream JSON schemas
```

Local lint validates JSON schemas, YAML syntax, unique resource keys/paths, and
safe declared input paths. It does **not** implement the host's blueprint
compiler, semantic reference resolution, sample screening, Markdown rules,
media validation, compatibility checks, or workspace permissions/conflicts.
Always use server inspection and planning before applying or releasing.

## Canonical references

Contract snapshot: `attricat/attricat@683d80b1178e6215a0e44b32f47e6b1e9e5370c2`.

Pack-specific development instructions live in the
[attricat/solution-packs](https://github.com/attricat/solution-packs) repository, which also indexes every pack.
The Attricat docs site covers installation and operation, not pack
authoring. See [Documentation boundaries and provenance](https://github.com/attricat/solution-packs/blob/main/docs/README.md).

- [Solution-pack authoring reference](https://github.com/attricat/solution-packs/blob/main/docs/solution-packs.md)
- [Blueprint authoring](https://github.com/attricat/attricat/blob/683d80b1178e6215a0e44b32f47e6b1e9e5370c2/docs/blueprints.md)
- [Sample-data authoring and trust contract](https://github.com/attricat/solution-packs/blob/main/docs/solution-pack-sample-data.md)
- [Future design ideas — not implemented](https://github.com/attricat/solution-packs/blob/main/docs/solution-packs-future.md)
- [Foundation issue #166](https://github.com/attricat/attricat/issues/166)
- [PLM reference pack #298](https://github.com/attricat/attricat/issues/298)

MIT; see `LICENSE`. The vendored schemas in `contracts/` are MIT-licensed too; their provenance is in `contracts/README.md`.
