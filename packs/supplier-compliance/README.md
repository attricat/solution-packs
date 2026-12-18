# Supplier & Compliance

A native Attricat seed for supplier qualifications: **which requirement, for
which scope, based on which evidence, on which date?** An assessment is not a
blanket certificate of compliance.

Pack `attricat.supplier-compliance` 0.1.0 supplies Facility, Certificate,
Declaration, Compliance Requirement and Compliance Assessment. It reuses
Supplier and typed Product/Revision/Material/Part subjects from the exact PLM
and Parts definitions. No connector, custom UI or extension is required.

## What is implemented

- Normalized business identities; ordered validity periods; typed subjects;
  supplier, facility, requirement-revision and evidence-kind agreement.
- Current/missing/expired/not-yet-valid evidence findings distinct from outcomes.
  Scope and as-of-date checks before independent, permissioned finalization.
- File-backed active evidence with content approval, locks and **365-day file
  retention**; locked finalized assessments with explicit correction.
- Bounded direct re-review after recorded evidence/requirement changes, four
  informational rules, five saved searches, native views and English labels.
- Thirteen fictional opt-in records plus one harmless text attachment.

The 365-day retention policy is illustrative, not legal advice. Review it before
installation. Retained files may outlive record corrections or deleted links.

## Prerequisites and build

Install Node.js 24+ and the pinned pnpm version:

```sh
pnpm install --frozen-lockfile
pnpm verify
```

Use a Core host supporting the checked-in solution-pack contracts. Requalification
baseline is merged Core `45cb18a306756bcbc666f3b2f6917e6201e67907` (original: `683d80b1`); the native web
conditional-status controls also require
[Core PR #378](https://github.com/attricat/attricat/pull/378).

Before planning, apply compatible **published** `attricat.plm` and
`attricat.parts-compatibility` releases (`>=0.1.0, <0.2.0`). Planning neither
fetches nor installs prerequisites; the web install adds missing ones first,
from the registry. Definitions must match, not just IDs and
version ranges. Eight exact blueprint resources are mapped, not recreated;
PLM's BOM closure is included because Product Revision references it.
See [shared definitions](docs/shared-blueprints.json).

```sh
# Select the intended disposable server and authenticate through a private
# session file or secret manager; never commit tokens.
acli solution-pack inspect --file dist/attricat.supplier-compliance-0.1.0.tar.zst
acli solution-pack plan create \
  --file dist/attricat.supplier-compliance-0.1.0.tar.zst \
  --prefix compliance --blueprint-publication publish
```

Review prerequisite resolutions, exact mappings, enabled automation, publication
and retention choices, then apply **that exact plan ID**. Samples are absent by
default. In a disposable workspace, explicitly add `--include-sample-data` to
the plan for the walkthrough. Sample timestamps are fixed fictional examples,
not dates computed from the day of installation; active examples run within
2026–2027 and must be reviewed against the host clock.

Only manifest-declared files enter the deterministic archive. CI produces review
artifacts; this work does not publish immutable releases. Application produces
ordinary workspace resources, is resumable rather than transactional, and does
not create pack ownership. Retry the original plan after interruption. There is
no automatic update or rollback; an administrator can undo the installation.
Shared sample identities may collide
if a second sample-selected plan targets the same canonical masters.

## Review guide

- [Model and integrity](docs/domain-model.md)
- [Composition and exact shared mappings](docs/composition.md)
- [Capabilities and limitations](docs/capability-matrix.md)
- [Native walkthrough](docs/walkthrough.md)
- [Qualification and reproduction](docs/validation-plan.md)

Authoring guidance belongs in the
[solution-packs repository](https://github.com/attricat/solution-packs), not in
this domain pack. Ordinary samples can run automation and leave audit history;
use only fictional data in isolated workspaces.
