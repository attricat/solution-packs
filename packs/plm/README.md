# PLM solution pack

`attricat.plm` **0.1.0** — a new-installation seed for products, business revisions
and structured bills of materials. Implements
[attricat#298](https://github.com/attricat/attricat/issues/298).

## Delivered

- Six native blueprints: Product, Product Revision, Material, Supplier, BOM and
  BOM Item. Unique business keys, typed single-target relationships, positive
  quantities and bounded waste; one BOM per revision.
- Draft/review/release controls: complete copied snapshots, released children,
  independent reviewer, publication permission, local content approvals and
  record locks. Ordered atomic release uses Core's ordinary record batch API.
- Three enabled informational rules, three shared review searches, Explore
  navigation, detail/edit/table/dropdown views, English lexicon coverage and
  setup checks.
- Eleven fictional, opt-in sample records with independent revisions A and B;
  B intentionally demonstrates valid draft incompleteness.

No extensions, credentials, custom UI or production records are bundled.
Calculated rollups and the larger eight-stage PLM lifecycle are follow-on scope,
not features of this seed. See [model and decisions](docs/plm-model.md),
[revisions walkthrough](docs/plm-revisions.md),
[capability audit](docs/plm-capabilities.md) and
[verification](docs/plm-validation.md).

## Build

Node.js 24+ and the pnpm version pinned in `package.json`:

```sh
pnpm install --frozen-lockfile
pnpm verify
```

Outputs `dist/attricat.plm-0.1.0.tar.zst` and its `.sha256`. Only declared pack
files enter the deterministic archive. `pack/solution-pack.template.json` is
source input, not an accepted host manifest. Never rebuild a published release
under the same version; this PR does not publish a release.

## Install

Use a host qualified against the [pinned contracts](contracts/README.md), with
an administrator authorized for `solution_packs.manage`. Native conditional
status controls require the generic web fix in
[Core PR #378](https://github.com/attricat/attricat/pull/378); see qualification
notes before deployment.


```sh
acli solution-pack inspect --file dist/attricat.plm-0.1.0.tar.zst
acli solution-pack plan create --file dist/attricat.plm-0.1.0.tar.zst \
  --prefix plm --blueprint-publication publish
acli solution-pack plan get <plan-id>
# Review every immutable action, conflict, mapping and warning, then:
acli solution-pack apply <plan-id>
acli solution-pack checks list <application-id>
acli lexicon report --language en
```

For disposable evaluation only, add `--include-sample-data` at **plan creation**.
Samples run ordinary audit and automation, can have external effects and can
remain in audit/event history. They are marked Sample, not pack-owned. Retry
only the original plan ID after interruption: installation is resumable, not a
whole-pack rollback. Creating a new sample plan is not a reset.

Required navigation and rules require published blueprints. Collisions block;
choose another prefix or explicitly map exact published definitions. Product,
Material and Supplier are the canonical shared masters for dependent packs;
[composition policy](docs/plm-model.md#composition) explains reuse. No resource
updates or migration controller. An administrator can undo the installation.
Do not test against production or interpret installation as compliance approval.

## Authoring baseline

Aligned with example `6623d58` and Core
`683d80b1178e6215a0e44b32f47e6b1e9e5370c2`. Authoring guides live in
[attricat/solution-packs](https://github.com/attricat/solution-packs), not duplicated
here. Keep `scripts/pack.mjs` generic; domain behavior lives in declarative pack
files. Host inspection and runtime tests remain authoritative over local lint.

MIT; see `LICENSE`. The vendored schemas in `contracts/` are MIT-licensed too; their provenance is in `contracts/README.md`.
