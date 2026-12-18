# Pinned Attricat contracts

The JSON schemas in this directory are unmodified copies from:

- Repository: https://github.com/attricat/attricat
- Revision: `bf5966a555f5a3d6879db3a6b141fc1d085149b0` (v1.31.1)
- Source directory: `contracts/`
- License: MIT, like the rest of the pack (see the pack's `LICENSE`).

All schemas were compared byte-for-byte with this release. Since `68856ed` only the Explore navigation schema changed: it declares `sections` in sidebar order and an optional `section` per entry.
This includes the controlled-status v1 contract, publication channel gates and
bounded saved-search relationship paths, plus seed resources and contextual/file
samples. DAM uses no publication channels or non-default sample contexts.
It also includes the record and `attricat` naming of the pack formats and
the saved-search `is_set` operator, `browseBy` and relationship-tree facet keys.
The extension layout schema no longer lists the frame outlets
`record_attribute_decoration`, `record_attribute_panel` and `file_panel`,
which Core replaced with host-rendered field notes and actions. Since Core `68856ed`, blueprint views place record and Explorer extension contributions, so the extension layout schema no longer lists `record_tab`, `record_action`, `record_header_action`, `explorer_row_action`, `explorer_action` or `explorer_bulk_action`.

The revision also moves blueprint, rule and workflow resources from TOML to
YAML: the manifest schema's resource paths end in `.yaml`.

Pinning keeps local lint and CI independent of network schema retrieval. When
updating, copy the `solution-pack-*-v1.schema.json` files from an explicitly
reviewed Attricat revision, update this record, and rerun both local tests and
server inspection. Never change a vendored schema to admit unsupported syntax.

Schemas do not express all runtime constraints. The server performs blueprint
compilation, logical-reference resolution, sample-data screening, Markdown
restrictions, archive limits, compatibility checks, and workspace validation.
