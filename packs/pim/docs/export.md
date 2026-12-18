# Readiness and JSON export contract

The companion is repository code outside the declarative archive. It is invoked by an operator, not installed as a pack service or extension.

## Configuration and access

Validate runtime mappings against [`pim-runtime-v1.schema.json`](../schemas/pim-runtime-v1.schema.json). Each of the seven blueprint roles has an explicit family ID, physical code and revision. Each content context has explicit Channel and Market record IDs. The optional source archive digest records configuration provenance; the read-only companion does not access privileged application history to independently attest that digest.

Use the mappings/revisions from a reviewed installation and compatible declared definitions. A record on another family/revision fails closed; configuration is not an automatic migration or drift-reconciliation mechanism. Context metadata `channel_code`, `market_code` and `locale` must agree with the selected readable business records, whose readiness/export profiles must be `pim-standard-v1`/`pim-json-v1`. Mapped contexts retain prior metadata, so review these associations explicitly.

`ATTRICAT_SERVER` identifies the trusted API separately from configuration. HTTPS is required except on loopback. Credentials are either a `ATTRICAT_TOKEN` environment value or `ATTRICAT_SESSION_FILE` containing existing `session`/`csrf` strings. Never commit either. HTTP redirects are refused, requests time out, responses are bounded, and server error bodies/credentials are not echoed in findings.

Required grants are workspace-wide `records.read` and `contexts.read`. The current search API requires workspace-wide record reading; a record-only reader fails authorization rather than receiving an apparently complete, filtered subset of variants. No administrative, write or publishing permission is needed. Every dependency is fetched through ordinary authorized APIs. An unavailable dependency blocks the whole export; no privileged retry or partial-success document is used.

## Selection and readiness

Pass one or more Product Information IDs, not canonical Product IDs. Selection is explicit and includes all variants linked to each selected information record. Enumeration follows every search cursor, rejects repeated identities/cursors, and includes all blueprint revisions so an unsupported revision cannot disappear silently.

Limits: 100 selected products, 1000 variants per product, 5000 total source records, pages of at most 100, and 8 MiB per API response. Exceeding a limit blocks output; it does not silently truncate.

Policy `0.1.0` requires:

- Reviewed editorial state; correctly typed, singly linked master/Brand/Category dependencies.
- Product/category/variant profile agreement.
- Direct title, description and color-name values in the selected content context.
- Apparel size or positive integer drinkware capacity, with no foreign-profile field.
- Unique normalized product codes and SKUs within the selection, in addition to host family-scoped unique keys.
- Valid declared field types/context behavior and the configured blueprint revisions.

Native rule declarations are regression-checked against `src/pim/policy.mjs`; the companion shares its version and required-field/profile definitions. Host administrators can revise or disable installed rules. This companion independently enforces its policy; it does not claim to manage or continuously reconcile host configuration.

Findings include a stable companion `rule` identifier, error `code`, content context, blocking flag and relevant record/attribute. The rule identifier is not a physical installed rule ID. Selection/configuration-wide failures use null record/attribute where there is no single applicable record; schema errors identify their output JSON path. Unreadable linked dependencies identify the owning relationship without echoing the failed response body.

## Serialized contract

[`pim-export-v1.schema.json`](../schemas/pim-export-v1.schema.json) is the normative, closed JSON schema. Output includes:

- `schema_version: "attricat.pim.export.v1"` and `policy_version: "0.1.0"`.
- Channel code/name and Market code/name/locale.
- Products identified by canonical business code, with canonical internal name, localized title and `description_markdown`, Brand/Category code/name and profile.
- Nested variants identified by SKU, with localized color name, optional hex color, and apparel size or `{ "value": 350, "unit": "mL" }` capacity.

Descriptions remain Markdown source, not rendered HTML or automatically sanitized external HTML. Capacity is already recorded in millilitres; no unit conversion is performed. Required absence blocks the entire export; optional absent color hex is omitted. Nulls, unknown fields and unsupported units/profiles are rejected. Workspace IDs, credentials, file URLs, pricing, inventory and generated timestamps are not part of this business document.

Products and variants sort by whitespace-normalized, case-folded identity using deterministic code-point ordering. Original recorded business codes are preserved in output. Fixed property construction, two-space JSON and a final newline produce identical bytes for identical resolved data. There is no changing generation timestamp.

## Concurrency and output safety

After assembling and validating the document, the companion re-fetches context metadata, every source form/revision/value snapshot and each product's complete variant membership. A detected change or permission loss blocks export. This is optimistic detection, **not** a transactional snapshot: changes can occur after the final check, and changes that revert between observations need not be detected. Consumers needing stronger consistency must arrange a controlled export window; do not describe this companion as concurrency-safe workspace reconciliation.

Only a fully validated ready document reaches the output writer. It writes a random temporary file with mode 0600, flushes and closes it, and atomically creates the requested new destination using an exclusive same-directory hard link. The filesystem must support hard links. Existing files/symlinks are never overwritten; temporary files are removed on success/failure. A failed new attempt leaves an older output untouched, **not** renewed or validated. Use distinct filenames and check the result/exit status. The success report supplies the file SHA-256.

The companion never publishes records, writes catalog values, fetches record-provided external URLs or sends the artifact to a remote destination.
