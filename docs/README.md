# Pack-development documentation

This directory is the home for exact solution-pack authoring instructions:

- [Authoring reference](solution-packs.md): archive and manifest structure,
  logical references, supported resources, views, label translations,
  extensions, checks, and host validation/application semantics.
- [Sample-data contract](solution-pack-sample-data.md): declaration syntax,
  synthetic-data screening, relationships, identity, and retention rules.
- [Fixture generators](solution-pack-fixture-generators.md): the convention
  for pack-repository scripts that load demonstration and scenario data into a
  running instance through the API, outside the archive.
- [Future design ideas](solution-packs-future.md): proposals, not supported syntax.
- [Working starter](../template/): the template pack with the Node.js/pnpm
  build, validation tooling, and [pinned schemas](../template/contracts/README.md).

## Provenance

The three detailed guides were moved from `attricat/attricat` at revision
`c7244be937546fe1ab7e15ef2df604bbe9dbe357`. Their source paths were
`docs/solution-packs.md`, `docs/solution-pack-sample-data.md`, and
`docs/solution-packs-future.md`. The authoring reference corrects the historical
SemVer examples to use the host's comma-separated range syntax.

They were later maintained next to the template and now live here, so that the
template carries only the starter pack and its tooling. Subsequent changes to
these instructions belong here.

The current contract baseline is Core
`bf5966a555f5a3d6879db3a6b141fc1d085149b0` (v1.31.1), matching the template's
unmodified schema snapshot. Blueprint, rule and workflow resources are YAML files (`.yaml`).
This includes publication-channel validation/rule gates,
three-hop saved-search paths, status-label translations and contextual/file
samples, the record and `attricat` naming of the pack formats (manifest
`attricat`, `records`/`sample-records/`, `require_valid_record`, `record_*`
outlets and `attricat.*` components), saved-search `is_set`, `browseBy` and
relationship-tree facets, standalone rules without drafts, and the removal of
`views.edit`, blueprint `rules` and later-release lineage, and the
extension layout frame outlets `record_attribute_decoration`,
`record_attribute_panel` and `file_panel`, replaced by host-rendered field notes
and actions, and Explore navigation `sections` with a `section` per entry. Domain implementation plans written before these capabilities shipped
must be interpreted against their delivered contracts, not proposed syntax.

## Documentation boundary

This repository is public and is the home of pack-authoring documentation.
The Core repository and the Attricat docs site keep only pack installation and
operation guidance:
obtaining an existing archive, inspecting it, reviewing and applying a plan,
resolving conflicts, running checks, retrying or abandoning work, and sample-data
safety. Generic blueprint and extension documentation remains public because it
also supports direct use of Core without packs.

Core's parser, validator, and conformance-test schemas remain open-source
implementation artifacts. Keep them compatible without copying pack tutorials,
build recipes, or domain-pack examples into the Core documentation.
