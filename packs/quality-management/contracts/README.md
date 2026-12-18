# Contract provenance

All eleven JSON files in this directory are unmodified upstream contracts from Attricat Core `bf5966a555f5a3d6879db3a6b141fc1d085149b0` (v1.31.1), `contracts/`. Byte-for-byte equality against that release was checked. Since `68856ed` only the Explore navigation schema changed: it declares `sections` in sidebar order and an optional `section` per entry. It includes the boolean `is_set` saved-search presence operator ([Core #384](https://github.com/attricat/attricat/pull/384)) used by the unassigned-actions queue. The revision also includes the record and `attricat` naming of the pack formats and the saved-search `is_set` operator, `browseBy` and relationship-tree facet keys. The extension layout schema no longer lists the frame outlets `record_attribute_decoration`, `record_attribute_panel` and `file_panel`, which Core replaced with host-rendered field notes and actions. Since Core `68856ed`, blueprint views place record and Explorer extension contributions, so the extension layout schema no longer lists `record_tab`, `record_action`, `record_header_action`, `explorer_row_action`, `explorer_action` or `explorer_bulk_action`.

The revision also moves blueprint, rule and workflow resources from TOML to
YAML: the manifest schema's resource paths end in `.yaml`.

The current example/tooling baseline is `6623d58`, replacing the scaffold's older manifest/sample contracts. Status and principal contracts are included for offline domain tests; they are not executable extensions. Vendoring does not grant capabilities or substitute for target-host inspection and runtime tests.

Do not edit a vendored schema to permit proposed syntax. Update from a reviewed upstream revision, retain provenance and revalidate the archive against the actual target host.

These vendored schemas are MIT-licensed, like the rest of the pack (see the
pack's `LICENSE`).
