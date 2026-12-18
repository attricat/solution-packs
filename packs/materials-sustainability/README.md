# Materials & Sustainability

Structured material composition and dated environmental evidence review before
product use. **No automatic footprint ranking, scientific equivalence or
certification is claimed.**

Pack `attricat.materials-sustainability` 0.1.0 provides Substance, Material
Specification, Composition, Environmental Declaration and Material Assessment,
reusing exact PLM Material/Supplier masters. It includes native views and URL/
Markdown controls, five informational rules, five review searches, a bounded
re-review workflow, English labels and sixteen fictional opt-in records.

## Implemented checks

- Positive amounts, fraction/percentage bounds, mode/unit/basis agreement and
  unique constituent per specification; supplier-specific specification revisions.
- Ordered validity/reporting dates and one-hop declaration/specification checks.
- Dated review conditions, explicit incomplete/missing/incompatible outcomes,
  recorded-total consistency and necessary comparison-profile equality.
- Local content-digest review markers and direct selected-evidence invalidation.
  Records remain editable under ordinary record permissions: Reviewed is not
  certification, publisher authority, immutable content or approval of product use.

**People still sum composition lines.** Core has no aggregation predicate.
Recorded complete totals use zero tolerance: fraction 1, percentage 100, or the
specification reference quantity. No automatic unit conversion is performed.
Scientific comparability and new/changed/deleted composition impact remain
explicit reviewer work. See the capability matrix before adopting this policy.

## Build and installation

Use Node.js 24+ and the pinned pnpm version:

```sh
pnpm install --frozen-lockfile
pnpm verify
```

Apply a compatible published `attricat.plm` release (`>=0.1.0, <0.2.0`) first.
The host resolves exact existing Material/Supplier definitions and never
semantically merges incompatible masters. Planning does not install
prerequisites; the web install adds a missing PLM pack first.

```sh
# Select a disposable server and authenticate via private environment/session.
acli solution-pack inspect --file dist/attricat.materials-sustainability-0.1.0.tar.zst
acli solution-pack plan create \
  --file dist/attricat.materials-sustainability-0.1.0.tar.zst \
  --prefix sustainability --blueprint-publication publish
```

Review the immutable plan, maps, enabled automation and sample warnings, then
apply its exact ID. Add `--include-sample-data` only for a disposable walkthrough.
Default installs contain no demonstration records. Ordinary audit/events run
for selected samples; a new prefix does not isolate shared sample business keys.
Retry the original plan after interruption, rather than creating a new sample
plan. Applied resources have no managed pack ownership or upgrade; an
administrator can undo the installation.

Native conditional status UI requires
[Core PR #378](https://github.com/attricat/attricat/pull/378). CLI exact mapping of
valid hyphenated blueprint codes requires
[Core PR #380](https://github.com/attricat/attricat/pull/380). API qualification
used Core `d33dd9a`; see the full recorded revisions and digest below.

Only declared files enter the deterministic archive. No extension, executable
validator, external integration or sample attachment is shipped. Releases must
be reviewed and immutable; this implementation produces review artifacts only.

- [Domain model and composition policy](docs/domain-model.md)
- [Capabilities and explicit manual boundaries](docs/capabilities.md)
- [Business walkthrough](docs/walkthrough.md)
- [Executed host qualification](docs/validation.md)

Authoring guidance lives in the
[solution-packs repository](https://github.com/attricat/solution-packs).
