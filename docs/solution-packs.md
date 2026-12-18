# Solution-pack authoring reference

This reference covers the shipped format and host behavior. Start with
[the working template](../template/README.md) for the Node.js build workflow. Pack
authoring guidance lives in this repository, not in the Attricat docs site.

A solution pack is a versioned, declarative `.tar.zst` archive uploaded by an
authorized workspace administrator. It can bootstrap blueprints, contexts and
publication channels, rules, workflows, saved searches, bounded workspace
defaults, presentation assets, extension requirements, and setup guidance. A
pack only provisions a new installation. It is not a backup, executable installer, or source of continuing
ownership over the resulting workspace resources.

The CLI uploads the archive for server-side inspection and an immutable dry-run
plan. Only an explicit apply mutates workspace resources. Ordinary users work
with those resources rather than with the pack. Applying a plan installs,
configures, grants, and enables missing required and optional extensions from
the official Attricat extension registry without a separate operator approval;
see [Extension installation](#extension-installation).

## Shipped boundary

- Create new blueprints or explicitly reuse exact published revisions. A pack
  never updates an existing blueprint.
- Merge only bounded Explore navigation and extension layout defaults, and
  append label translations to the workspace lexicon without overwriting
  workspace-written entries. Install missing extension requirements from the
  official registry; evaluate already-installed ones without changing their
  lifecycle state.
- Create or explicitly map immutable presentation assets. Inspect bounded
  guidance and rerun informational checks.
- Create synthetic [sample data](solution-pack-sample-data.md) only when the
  administrator explicitly opts in at plan creation, optionally with bundled
  files and values in pack contexts. Ordinary audit and automation apply to the
  created records.
- Create [contexts and publication channels](#contexts-and-publication-channels),
  or use contexts the administrator maps explicitly with `--map-context`.
- Create [rules](#rules), published [workflows](#workflows), and workspace
  [saved searches](#saved-searches); rules and workflows are enabled only when
  the pack declares so.
- Declare [prerequisite packs](#prerequisite-packs) and reuse exactly matching
  blueprints a completed application of one installed. Planning never installs
  a prerequisite; the web install does, from the registry.

An administrator can [undo an installation](#undo-an-installation). There is no
upgrade, automatic adoption, generic settings merge, update of any created
resource, or export.
A pack never changes an existing context or channel. See [future design ideas](solution-packs-future.md)
for proposals that are **not** accepted manifest syntax or available operations.

## Package and distribution

Solution packs use the same `.tar.zst` container format as extensions, but have
an independent manifest and validation contract. A pack archive has one
`solution-pack.json` at its root. It must not be interpreted as an extension
archive, even if it also contains a file named `manifest.json`.

The `.tar.zst` file is the only installation input. The web install in
**Manage** → **Solutions** takes it from the registry. Otherwise an
administrator obtains an immutable pack archive through an out-of-band
distribution process and uploads that file with `acli`. Apart from the web
install's registry, Attricat does not discover packs, access source
repositories, resolve release tags, fetch URLs, or manage repository
credentials. A pack's source repository may remain its authoring,
documentation, and release home, but it is outside the Attricat protocol and
trust boundary.

Every uploaded archive receives the same schema, path, size, media-type,
compatibility, digest, and content validation. Attricat identifies the input by
the pack ID and version declared in the manifest plus the server-computed
whole-archive digest. It never relies on a file name or an unverified repository
claim for identity or provenance.

Before planning, Attricat validates at least:

- bounded compressed and expanded sizes, entry counts, individual files, and
  blueprint/include/attribute complexity;
- relative UTF-8 file paths without traversal, links, devices, or duplicates;
- exactly one strict, supported solution-pack manifest;
- a matching immutable pack ID and SemVer release;
- declared files, media types, and cryptographic digests;
- declared pack identity and version plus the whole-archive digest;
- host compatibility and supported resource contract versions;
- uniqueness and referential integrity of logical resource keys; and
- schemas for blueprints, settings (including the lexicon), templates, and
  checks before any workspace mutation, and the strict sample-data schema when
  that optional resource is declared.

Unknown manifest fields are rejected at the contract version where they occur.
Archive validity does not imply that its proposed changes are safe for a
particular workspace; the planner decides that separately.

## Manifest

The manifest owns package metadata and indexes content files. Large resource
bodies live in declared files rather than being hidden in the manifest. The
following example illustrates the v1 contract. The strict
[manifest schema](../template/contracts/solution-pack-manifest-v1.schema.json) defines
accepted fields:

```json
{
  "manifest_version": 1,
  "id": "attricat.ecommerce",
  "name": "Ecommerce Catalog",
  "version": "1.2.0",
  "description": "Product and category blueprint foundations.",
  "attricat": {
    "host_api": ">=1.0.0, <2.0.0"
  },
  "documentation": {
    "readme": {"path": "README.md", "sha256": "<lowercase-sha256>"},
    "release_notes": {"path": "RELEASE_NOTES.md", "sha256": "<lowercase-sha256>"},
    "setup_checklist": {"path": "setup/checklist.json", "sha256": "<lowercase-sha256>"}
  },
  "checks": {"path": "checks/checks.json", "sha256": "<lowercase-sha256>"},
  "resources": {
    "blueprints": [{
      "key": "blueprints/product",
      "path": "blueprints/product.yaml",
      "required": true,
      "sha256": "<lowercase-sha256>"
    }],
    "workspace_settings": [{
      "key": "workspace/explore-navigation",
      "path": "workspace/explore-navigation.json",
      "required": false,
      "sha256": "<lowercase-sha256>"
    }, {
      "key": "workspace/lexicon",
      "path": "workspace/lexicon.json",
      "required": false,
      "sha256": "<lowercase-sha256>"
    }],
    "presentation_assets": [{
      "key": "assets/brand-logo",
      "path": "assets/brand-logo.svg",
      "required": true,
      "purpose": "logo",
      "media_type": "image/svg+xml",
      "sha256": "<lowercase-sha256>"
    }]
  },
  "extensions": [{
    "key": "extensions/shopify",
    "id": "acme.shopify",
    "version": ">=2.1.0, <3.0.0",
    "required": false,
    "configuration_template": {
      "path": "extensions/shopify.json",
      "sha256": "<hex digest>"
    }
  }]
}
```

Seed resources use the same entry shape and are optional arrays of
`resources`:

```json
{
  "prerequisites": [
    {"key": "prerequisites/suppliers", "id": "attricat.suppliers", "version": "^1.2"}
  ],
  "resources": {
    "blueprints": [{
      "key": "blueprints/supplier",
      "path": "blueprints/supplier.yaml",
      "required": true,
      "sha256": "<lowercase-sha256>",
      "reuse": {"prerequisite": "prerequisites/suppliers", "blueprint": "blueprints/supplier"}
    }],
    "contexts": [
      {"key": "contexts/poland", "path": "contexts/poland.json", "required": true, "sha256": "<lowercase-sha256>"}
    ],
    "rules": [
      {"key": "rules/certificate-required", "path": "rules/certificate-required.yaml", "required": true, "sha256": "<lowercase-sha256>"}
    ],
    "workflows": [
      {"key": "workflows/flag-expired", "path": "workflows/flag-expired.yaml", "required": false, "sha256": "<lowercase-sha256>"}
    ],
    "saved_searches": [
      {"key": "saved-searches/awaiting-review", "path": "saved-searches/awaiting-review.json", "required": true, "sha256": "<lowercase-sha256>"}
    ]
  }
}
```

Keys use the `contexts/`, `rules/`, `workflows/`, `saved-searches/`, and
`prerequisites/` namespaces, followed by a stable code. Rule and workflow files
are `.yaml` under `rules/` and `workflows/`; context and saved-search files are
`.json` under `contexts/` and `saved-searches/`. A pack may declare at most 64
rules, 64 workflows, 64 saved searches, 32 contexts, and 16 prerequisites, and
each such file is at most 64 KiB. `reuse` is accepted only on blueprints.

For seed resources, `required: false` means that a resource whose dependencies
are unavailable, or whose code is taken, is skipped instead of blocking the
plan. (Optional blueprints keep their existing meaning: they are only used when
explicitly mapped.)

Every resource entry has a pack-local `key`, a declared resource contract, and
an explicit required/optional state. Pack-global references combine the pack ID
and key, for example:

```text
attricat.ecommerce/blueprints/product
attricat.ecommerce/blueprints/product/attributes/sku
attricat.ecommerce/extensions/shopify
```

Keys are immutable after publication. Renaming a key means removing one logical
resource and adding another. Display names are not identifiers.

## Logical identifiers and workspace mappings

Implemented mapping covers newly created resources, explicit administrator-selected
exact blueprint reuse, blueprints reused from a [prerequisite pack](#prerequisite-packs),
the two bounded workspace-setting merges, and the lexicon append.
Automatic discovery or suggestions, non-blueprint existing-resource adoption, and
update/successor planning remain out of scope.

Pack files reference logical keys, never workspace UUIDs or assumed physical
codes. During application, the planner resolves every key to one
workspace-owned resource and records that mapping in the immutable application
record.

For a new globally code-addressed resource, an administrator chooses or accepts
a pack prefix. The planner can then produce codes such as `ecom_product` and
`ecom_category`. Attribute codes such as `sku` remain local to
the mapped blueprint, but references to them still use logical attribute keys.
Relationships, views, templates, layouts, checks, and settings are compiled
through the same stored mapping.

Contexts are declared as `contexts/<code>` resources. Planning creates each with
the prefixed code `<prefix>_<code>`, or uses the existing context an
administrator selects with `--map-context contexts/<code>=<existing-code>`.
Rules, saved searches, and sample values refer to contexts only by these
logical keys.

If a proposed code collides, select a different prefix and create a new
blueprint, or supply an explicit `--map` to an exactly compatible published
blueprint. Asset reuse similarly requires an explicit `--map-asset` to an exact
same-workspace asset. Unmet optional settings or contribution entries may be
skipped; incompatible required entries block the plan. There is no per-resource
rename, generic adoption, or arbitrary installer-option flow.

Attricat never silently overwrites, renames, or maps an existing blueprint,
setting, or asset. A successful application preserves its mapping as
provenance. Existing-blueprint selection is always explicit: administrators
supply `--map` choices, or the pack names a prerequisite whose blueprints it
reuses. Attricat never searches application history or suggests a candidate. The record does not make the resource pack-owned or prevent ordinary
workspace changes. This allows packs with overlapping local names to coexist.

The plan distinguishes a newly created resource from an exactly compatible
existing resource selected by the administrator. That distinction is historical
provenance only. Both become or remain ordinary workspace-owned resources as
soon as the plan is applied.

## Multiple packs in one workspace

The implemented v1 can apply multiple plans when newly created target codes do
not collide. An administrator may explicitly map pack blueprint keys to the same
compatible existing blueprint across multiple plans, and a pack can declare a
[prerequisite](#prerequisite-packs) to reuse another pack's blueprints. Explore-navigation and extension-layout entries compose through
their bounded item-level merge rules: absent entries append, exact entries are
no-ops, and incompatible placements conflict without replacing unrelated data.
Compatible installed contributions may be shared as declarative availability,
but packs never mutate the lifecycle of an existing installation. Automatic or suggested resource mapping,
non-blueprint compatibility mapping, configuration composition, and generic
workspace-setting composition remain outside the implemented contract.

A workspace may apply multiple solution packs. This is a core composition
requirement, not an exceptional migration path: for example, one workspace may
combine Ecommerce, DAM, SEO, marketplace, and warehouse templates.

Each application has its own prefix, mapping snapshot, and provenance record.
Physical codes must be unique across the workspace, but packs may have
overlapping local key names because references are qualified by pack ID and
resolved while each plan is created.

Installed extension contributions and exact bounded workspace-setting entries
can be shared by multiple plans through `satisfied` actions. An administrator
may explicitly map a second pack to an exactly compatible blueprint produced by
an earlier application; automatic inference from prior applications is not
implemented. No application gives a pack continuing ownership or creates a
permanent pack dependency; applied resources and settings remain workspace-owned.

Implemented composition follows these rules:

- plans evaluate current target codes, bounded settings, and installed extension
  release snapshots;
- no pack receives implicit precedence because it was applied most recently,
  except for pack-supplied lexicon entries: applying a pack updates every entry
  whose source is still a solution pack, including one that another pack
  supplied for the same `(key, context, language, plural_category)`.
  Workspace-written entries always win. Packs meant to coexist should agree on
  shared terms or disambiguate them with a context (`{{Order|purchase}}`);
- Explore-navigation and extension-layout entries merge only through their
  registered item-level keys and merge rules;
- incompatible bounded setting proposals become conflicts rather than
  last-writer-wins updates;
- extension version requirements and contribution declarations must match the
  exact compatible release selected when the plan was created; and
- a pack configures, grants, and enables only extensions it installs itself;
  grants, configuration, and enablement of existing installations remain
  ordinary workspace decisions outside pack application. If the extension was
  installed by anything else after planning (another plan or an operator),
  apply leaves that installation as it is.

Generic settings, non-blueprint existing-resource adoption, and configuration
composition remain out of scope.

## Pack contents (v1 blueprints, settings, extensions, and guidance)

### Blueprints and views

A pack may declare record and mixin blueprints, attributes, includes,
relationships, JSON Schema validation, dropdown, page-title, detail, table, and
Explorer views, and record-owned extension layout defaults described in
[Blueprint authoring](https://github.com/attricat/attricat/blob/d1b5816f08b3c0016ed20e5206c2420cb35545b0/docs/blueprints.md)
and [View configuration](https://github.com/attricat/attricat/blob/d1b5816f08b3c0016ed20e5206c2420cb35545b0/docs/views.md).
These generic Core references remain public; pack-specific composition is
documented here.

Core reads `record_schema`, `value_schema` and `extension_configuration` as
JSON text, also in YAML. Write a short schema as a single-quoted string on one
line (`'{"type": "string", "maxLength": 80}'`) and a longer one as an indented
`|-` block of pretty-printed JSON. Whitespace inside that JSON is part of the
definition Core compares when another pack reuses the blueprint, so reformat a
shared blueprint only together with every copy of it.

Pack authoring uses logical references for blueprint, include, relationship,
and attribute targets. During planning, Attricat resolves those references and
compiles a native blueprint definition using the application's mapped codes.
The resulting definition must pass the ordinary blueprint compiler.

Pack blueprints can use every Core blueprint feature. These recent additions
matter most for packs:

- **Attribute labels.** An inline attribute may set `name` (nonblank) for forms,
  previews, Explorer filters/facets, and default table headings; otherwise the
  app humanizes the code. An attribute selected with `from` keeps the mixin's
  `name` and cannot declare its own. A direct table column without `label`
  uses the attribute `name`.
- **Translatable labels.** `{{key}}` and `{{key|context}}` references resolve
  from the workspace lexicon in the blueprint `name`, inline attribute `name`,
  `tabs`/`accordion` section labels, table `columns[].label`,
  `incoming_relationship_list` `label`, and reusable attribute `name`. Headings,
  text blocks, separators and values stay literal. Status option labels also
  accept lexicon references. The
  key is the English default, so untranslated labels still read correctly.
  Wrap whole phrases, not words inside a sentence. Malformed references
  (unclosed, empty key/context, multiple `|`, nested braces) fail the ordinary
  compiler and therefore planning. Ship the translations as the
  [`workspace/lexicon`](#label-translations-lexicon) setting.
- **One detail layout.** `views.detail` lays out both display and in-place
  editing, and the create and migration forms use it too. The compiler rejects
  `views.edit`, and table views accept only `columns` (not the old `fields`
  list). Blueprints also cannot declare `rules`; ship every rule as a
  standalone [rule resource](#rules).
- **String field controls.** Views may opt string attributes into
  `attricat.{color,email,url,phone,markdown}_display@1` (detail fields; table
  columns except Markdown). Editable fields then use the paired `_edit@1`
  control. They take no
  props and validate only in the web form; add a `value_schema` (for example
  `{"type":"string","format":"email"}` or `^#[0-9A-Fa-f]{6}$`) when API, CLI,
  agent, and sample writes must conform too.
- **Status attributes.** A string attribute whose `value_schema` has an `enum`
  and an `x-attricat-status` v1 annotation (labels, tones, optional
  `transitions`) renders and edits as a status everywhere; it is not a view
  component. Declaring `transitions` restricts every write, including sample
  creation, defaults, and migrations, so include `{"from": null, "to": …}`
  edges for each initial value that defaults or samples set.
- **Generated values.** A `string` or `integer` attribute of a record blueprint
  may set `generated: {format, start, reset, time_zone}`; Attricat numbers
  each record gaplessly when it is created, including sample records. Generated
  attributes are read-only and default-context only, so samples cannot set
  them.
- **Balances and movements.** A `number` or `integer` attribute of a record
  blueprint may set `balance: {min}`: a running total, such as a stock level,
  that only movements change. A record blueprint's `movements` say how creating
  one of its records changes a balance on another record, found through one of
  that record's unique keys, such as a goods issue lowering its product's stock
  item. Write `target.blueprint` as a logical key (`blueprints/stock_item`),
  like a relationship target; planning publishes a movement's target and factor
  blueprints before it, so apply with published blueprints. A movement with
  `apply_on` applies at a status transition instead of on create, and one
  with `relationship` on its trigger applies a line's movement when its order
  transitions; publish the order blueprint before its lines, which planning
  does since the lines link to it. `balance: {min, reserved}` keeps reserved
  stock out of issues. A record with an applied movement cannot be edited in
  the movement's inputs or deleted, only reversed; a sample movement record
  applies its on-create movements, and a target it creates is a sample too.
  Status-triggered movements of samples apply only when a sample is created
  in, or later moved to, the triggering status. An `incoming_relationship_list`
  with `display: table` and `editable: true` lets people add and edit an
  order's lines on the order's page. See
  [Balances and Movements](https://github.com/attricat/attricat/blob/main/docs/blueprints.md#balances-and-movements)
  and the [Inventory pack](../packs/inventory.md).
- **Target scopes.** A single-target relationship may set
  `target_scope: {attribute, equals}` so its record picker offers only targets
  whose `attribute` links to what this record's `equals` links to, such as the
  unit conversions of the selected product. It only filters the picker; add a
  `linked` record check to refuse a mismatch on save.
- **Descriptions.** Blueprints and inline attributes accept an optional
  `description` (up to 500 characters, translated through the lexicon) that the
  agent uses to match people's words to records.
- **Page titles and Explorer defaults.** `views.page_title` names the record
  page from scalar fields. `views.explorer.browse_by` sets the Explorer's
  default **Browse by** relationship, a path of up to three single-target hops,
  or `false` to keep the rail closed.

Image-only file attributes show a gallery automatically, and every record has
comments. Packs cannot configure either.

An application may create and publish a new blueprint only when the plan
explicitly says so. **Future-only design:** a later-release planner may propose a
draft successor and show schema and record-migration consequences before
publication. Implemented v1 does not create successor revisions or update an
existing blueprint through a solution pack.

### Contexts and publication channels

A context file is strict JSON:

```json
{
  "format_version": 1,
  "kind": "solution_pack_context",
  "data": {"language": "pl"},
  "parent": "contexts/europe",
  "publication_channel": {
    "enabled": true,
    "require_valid_record": true,
    "required_rules": ["rules/certificate-required"]
  }
}
```

- `data` is the context's metadata object (at most 4 KiB; defaults to `{}`).
- `parent` is another pack context. Without it, the context is created under
  the workspace `default` context. Parent references must be acyclic, and
  parents are created first.
- `publication_channel` makes the context a publication channel with the given
  enabled state. Omit it for a context that is not a channel. Optional
  `require_valid_record` revalidates the record on publication; `required_rules`
  lists up to 32 declared rule logical keys, compiled to their installed codes.
  Those rules must be enabled for the record's blueprint and channel context.
  Existing mapped channels must match these gates as well as enablement.

Planning emits a `context` action per context and, for channels, a
`publication_channel` action with key `channels/<code>`. A created context gets
code `<prefix>_<code>`; a code collision with a blueprint or existing context is
a conflict. An administrator may instead map the context to an existing one
with `--map-context`. A mapped context is used as it is: its data and parent
are never changed. For a mapped channel, an existing channel with the same
enabled state is `satisfied`, a missing channel is created, and a different
enabled state is a `publication_channel_mismatch` conflict. Apply rechecks the
mapped context and channel. Packs cannot declare a context or channel without
creating or mapping it, and guidance and checks do not gain an implicit context
prerequisite.

Prefer contexts that are part of the pack's use case, such as markets of a
localization pack. Document in the pack README which existing contexts an
administrator is expected to map.

### Rules

A rule file is a standalone [rule definition](https://github.com/attricat/attricat/blob/main/docs/rules.md)
plus three pack-only keys, which are removed before the native parser runs:

```yaml
format_version: 1
code: certificate-required
name: Suppliers have a certificate
severity: error
description: Every supplier needs a current certificate before review.
blueprint: blueprints/supplier   # pack-only: record blueprint key
context: contexts/poland         # pack-only, optional: pack context key
enabled: true                    # pack-only, required

triggers:
  - type: manual

predicate:
  type: required
  attribute_code: certificate
```

`code` must equal the key's code. Every `attribute_code` in the predicate must
be an attribute of the referenced blueprint, and the remainder must pass the
ordinary rule compiler, so new predicate types become available to packs as
soon as Core supports them. The optional `description` (up to 2,000
characters) is shown beside the rule's findings. Applying creates the rule with code
`<prefix>_<code>` for the plan's created or mapped blueprint, in the mapped
context if it declares one, and enables it when `enabled: true`; otherwise it
is installed disabled. A rule belongs to its blueprint, not to a revision, and
has one current definition: there is no rule draft or publication step. A rule
needs a published blueprint: with `--blueprint-publication draft`, a rule for a newly
created blueprint is `blueprint_not_published`. An existing rule code is a
conflict.

Enforcing rules on a mapped or reused blueprint, which may already have
records, are created disabled even when the pack enables them. The plan keeps
`requested_enabled: true` and reports `enable_deferred_reason:
enforcing_rule_requires_dry_run`; enable the rule through the ordinary rule
lifecycle after a full dry run.

Blueprints cannot embed rules: a pack blueprint that declares `rules` fails
inspection as an invalid blueprint definition.

### Workflows

A workflow file is a standalone [workflow definition](https://github.com/attricat/attricat/blob/main/docs/workflows.md)
plus the pack-only `enabled` key:

```yaml
format_version: 2
code: flag-expired
name: Flag expired evidence
enabled: false   # pack-only, required

triggers:
  - type: manual

actions:
  - type: system_tags_add
    tags: [expired]
```

`code` must equal the key's code, and every `attribute_write` attribute must be
an attribute of some pack blueprint. Schedule triggers are rejected because
their `target_record_id` names a record of one workspace. Applying creates the
workflow with code `<prefix>_<code>`, publishes revision 1, and enables it when
`enabled: true`. Workflows apply to every matching record in the workspace, not
just pack records, so keep enabled workflows narrow and say what they do in the
README.

Event triggers can also filter on `change_kinds`, `tags_added`, and
`tags_removed`. Do not use their `blueprints` filter in a pack yet: planning
checks the listed codes against the pack's own blueprint codes but installs them
unchanged, without the `<prefix>_` physical codes, so the workflow would name
blueprints the workspace does not have.

### Saved searches

A saved-search file is strict JSON holding a named Explore search:

```json
{
  "format_version": 1,
  "kind": "solution_pack_saved_search",
  "name": "Awaiting review",
  "description": "Documents submitted for review",
  "state": {
    "blueprint": "blueprints/document",
    "context": "contexts/poland",
    "query": "draft",
    "attributeFilters": [
      {"field": "status", "operator": "eq", "value": "in_review"},
      {"field": "reviewer", "operator": "is_set", "value": false}
    ],
    "relationshipFacets": [{"field": "owner", "targetBlueprint": "blueprints/person"}],
    "browseBy": "owner",
    "sort": {"field": "owner.name", "direction": "asc"},
    "locked": true
  }
}
```

`name` is 1–120 trimmed bytes and `description` at most 500. `state` uses the
Explorer state keys with pack logical keys for `blueprint`, `context`, and
`targetBlueprint`. Filter and sort fields are attribute codes or relationship
paths through pack blueprints (`owner.name`); `blueprint_version` and
`publication_status` are also valid sort fields. The `is_set` operator takes a
boolean and matches records with (`true`) or without (`false`) a value.
`browseBy` names the Browse by relationship (a path of up to three single-target
hops, each of cardinality one on a longer path) or is `false` to close the rail.
A relationship facet may add `hierarchyField`, a self-targeting relationship of
its target blueprint, and `ownTree: true` when it browses the searched
blueprint's own tree. A pinned `version` and
relationship-facet `selectedIds` are rejected, because they identify workspace
data. Applying creates a **Workspace** search owned by the
administrator who applies the plan, with physical blueprint and context codes.

### Prerequisite packs

A pack can depend on packs that must already be applied to the workspace:

```json
"prerequisites": [
  {"key": "prerequisites/suppliers", "id": "attricat.suppliers", "version": "^1.2"}
]
```

Each prerequisite is another pack ID (never the pack itself) and a SemVer range,
and must be reused by at least one blueprint. A reused blueprint is shipped in
the dependent pack too, with `reuse` naming the prerequisite and the
prerequisite pack's logical blueprint key. Keep the definition byte-for-byte
equivalent to the prerequisite release you depend on; the dependent pack still
needs it to validate its own relationships offline.

Planning looks for completed applications of the prerequisite pack in the
workspace and chooses the newest version in range (`prerequisite_satisfied`).
Without one it is `prerequisite_missing`, or `prerequisite_incompatible` with
the installed versions. Each reused blueprint is then compared with the latest
published revision of the blueprint that application created or reused under
that key: an exact match maps it (`prerequisite_blueprint_match`), any
difference is `prerequisite_blueprint_incompatible`, and a missing or replaced
blueprint is `prerequisite_blueprint_unavailable`. A reused blueprint is never
created and cannot be mapped with `--map`. Planning and applying an archive
never installs a prerequisite. Installing a pack from **Manage** →
**Solutions** installs its missing prerequisite packs first, in order, from the
registry, and asks for review of each.

Use prerequisites for shared reference records, such as Supplier, Material, or
Product, instead of shipping your own copy under another prefix.

### Extension requirements

A pack may name at most 64 unique required or optional extension IDs and SemVer
ranges, each with an optional literal JSON configuration template. For an
extension that is already installed, planning reports whether the installed
release is compatible and whether the declared non-sensitive configuration
subset matches. For an extension that is not installed, planning selects a
release from the official registry, and apply installs it without a separate
operator approval (see [Extension installation](#extension-installation)).

A pack names only an extension ID and SemVer range. Extension code always comes
from the official Attricat extension registry, never from the pack archive or a
workspace-added registry. A pack cannot inject extension artifacts, choose
another source, grant optional permissions, or upgrade, reconfigure, or enable
an installation it did not create. Disabled compatible installations can
satisfy a requirement; quarantined installations cannot.
Compatible manifest-declared UI contributions may be referenced by stable
`<extension-id>:<contribution-id>` keys in the bounded layout defaults described
below. This includes contributions of an extension the plan installs. Guided
setup may refer to these declarations but never mutates extension lifecycle
state.

### Extension installation

Planning looks up every required or optional extension that is not installed
in the workspace. When the official registry offers a release in the
requirement's range, planning picks the highest matching version (release tags
are SemVer, with an optional `v` prefix), downloads it, and validates it: its
manifest ID and version must match the requirement and the release tag, and its
configuration schema must accept the pack's configuration template (or `{}`
without one). The requirement's status becomes `install`, and the plan shows
`install.version`, `install.repository`, `install.tag_name`, and the
`install.grants` apply will give. Planning installs nothing.

Before its other steps, apply downloads the pinned release again, refuses it as
`solution_pack_plan_stale` if its archive or manifest changed since review, and
then installs it, writes the configuration template as its configuration,
grants the permissions its manifest requires, and enables it. Optional
permissions are not granted. Each change goes through the ordinary extension
lifecycle and is recorded in its lifecycle history and the audit log.

Author consequences:

- Planning needs the official registry. It returns `503` while the registry is
  unreachable and `422` when the selected release does not match the
  requirement or rejects the configuration template. If no release is in range,
  the requirement is missing: `blocked` if required, `skipped` if optional.
- Optional requirements are installed too when a release is available. Mark an
  extension optional only if the pack is useful without it, not to avoid
  installing it.
- The configuration template becomes the complete installed configuration, not
  just a subset to match. It must satisfy the extension's configuration schema
  on its own and still contain no secrets, so an extension that needs
  credentials to be valid cannot be provisioned by a pack.
- Declare every extension dependency as its own requirement, unless the target
  workspace is documented to have it enabled already. A dependency that is
  neither enabled in the workspace nor installed by the same plan fails
  planning; dependency cycles fail too. The plan installs dependencies first.
- Keep version ranges tight. The newest release in range at planning time is
  what gets installed, so a broad range lets a later release with new required
  grants be installed by an unchanged pack.
- Existing installations are never upgraded or reconfigured. An incompatible
  version, quarantined installation, or mismatched configuration still blocks a
  required extension; re-applying does not re-enable one an operator disabled.

To try a pack against locally built extensions, a development host can set
`SOLUTION_PACK_LOCAL_EXTENSIONS_DIR` to serve
`<dir>/<extension-id>/<version>.tar.zst` in place of the official registry.
Never use it on a production host.

### Extension configuration templates and inputs

The implemented template subset is a bounded literal JSON object. Object
matching is recursive containment; scalar and array values match exactly. There
is no interpolation, typed input language, or logical-reference resolution. The
template configures only an extension the plan installs; it is never written to
an existing installation. Template files are distributed pack material, so authors must not
put sensitive values in them. Attricat rejects a bounded denylist of secret-like
keys as defense in depth, but this heuristic is not proof that arbitrary values
are non-sensitive. Template and installed-configuration values are private to
validation and are never included in inspection, plan, application, or audit
responses.

Typed installer inputs, secret references, and post-install setup steps remain
future design. Secret values, access tokens, passwords, private keys, and
connection credentials must not be stored in a pack archive or solution-pack
plan.

### Workspace defaults (Explore navigation, extension layout, and lexicon)

V1 accepts at most three `workspace_settings` resources, one of each fixed kind.
Explore navigation uses key `workspace/explore-navigation` and path
`workspace/explore-navigation.json`. The strict file has `format_version: 1`,
`kind: "explore_navigation"`, and 1–64
entries. Each entry contains a declared record-blueprint logical key and at most
16 unique role **codes**; UUID references and unknown fields are rejected.
An optional `sections` array lists up to 64 unique section labels in sidebar
order, and each entry may name one of them in `section`. Every declared section
must group at least one entry. An entry without a section leaves its grouping to
the workspace.

The planner maps logical blueprint keys to deterministic physical codes. An
absent entry is appended, an exact entry (including the canonical role-code set)
is satisfied without a write, and a different role list for the same blueprint
is a conflict, as is an entry the workspace already keeps in a different
section (`section_mismatch`). Apply declares the sections the workspace lacks
after its own and adds the entries with them. Required unavailable blueprints or
unknown roles block a plan;
optional unmet entries are skipped while other valid entries remain actionable.
Pack-created targets require `publish`.
Existing order is preserved and new entries are appended in file order. Malformed
or duplicate existing navigation is a non-ready conflict and is never rewritten.

Application locks the workspace row shared with ordinary navigation replacement,
then revalidates entry absence/exactness, published record blueprints, and role
codes. This prevents lost updates and makes retries idempotent. Only bounded
entry summaries and outcomes are retained; unrelated navigation and every other
workspace setting are preserved.
Extension layout uses key `workspace/extension-layout` and path
`workspace/extension-layout.json`. Its strict v1 file contains 1–64 entries with
a stable contribution key, manifest outlet, required flag, primary placement
(`hidden` or ordered), and navigation-only `promoted` flag. Contribution keys
are semantically unique across the file even when two JSON entry objects differ;
exact duplicate objects are additionally rejected by the published JSON schema.
A hidden contribution cannot also be promoted. Planning accepts
only a contribution declared at the exact compatible installed release;
disabled releases can satisfy availability, while missing, incompatible,
quarantined, policy-denied, missing-contribution, or wrong-outlet entries are
unmet. Required unmet entries block and optional unmet entries skip. Exact
placements are no-ops, absent placements append in file order, and placement or
promotion mismatches conflict. Application revalidates and locks before merging,
preserving unrelated entries, outlet order, and every other setting. It never
installs, upgrades, configures, grants, enables, or otherwise changes an
extension.

Record-blueprint `extension_layout` views are also accepted for newly created
pack blueprints, limited by the ordinary compiler to the record-owned outlets
`record_preview_panel` and `record_action`.
References are checked against the same immutable release snapshot. Optional
extension requirements remove only unavailable layout keys; required unavailable
keys block blueprint creation. Existing blueprints are never updated or
automatically adopted; explicit reuse is limited to the exact blueprint mapping
contract above.

#### Label translations (lexicon)

The lexicon uses key `workspace/lexicon` and path `workspace/lexicon.json`. The
strict [schema](../template/contracts/solution-pack-lexicon-v1.schema.json) groups
entries by language:

```json
{
  "format_version": 1,
  "kind": "lexicon",
  "languages": [
    {
      "language": "pl",
      "entries": [
        {"key": "Product", "plural_category": "one", "text": "Produkt"},
        {"key": "Product", "plural_category": "few", "text": "Produkty"},
        {"key": "Product", "plural_category": "many", "text": "Produktów"},
        {"key": "Product", "plural_category": "other", "text": "Produktu"},
        {"key": "Overview", "text": "Przegląd"},
        {"key": "Order", "context": "sorting", "text": "Kolejność"}
      ]
    }
  ]
}
```

- `languages` is non-empty; each language is a supported BCP 47 tag (`pl`,
  `de`, `pt-BR`), appears once after canonicalization (`pl` and `PL` collide),
  and has at least one entry. All languages together hold at most 10,000
  entries.
- `key` (≤ 200 chars) is the English source text exactly as written inside
  `{{…}}`, compared after trimming and collapsing whitespace; case matters.
  Optional `context` (≤ 100) matches `{{key|context}}`; a reference with a
  context never falls back to the entry without one. `text` is ≤ 1,000 chars.
- `plural_category` is a CLDR category valid for the language (`one`/`other`
  in English; `one`/`few`/`many`/`other` in Polish) and defaults to `other`.
  Give blueprint names every category of each shipped language: the Explorer
  result count uses them, and `acli lexicon report` flags missing ones.
- An `en` entry changes the displayed English without re-keying. Only ship one
  when the key is not the wording you want.

The lexicon is never a conflict or blocker. Planning emits one `append` action
with reason `workspace_entries_preserved`, summarizing languages and entry
count. Apply inserts missing entries and updates entries whose source is still
a solution pack; entries written through the web app, API, or CLI (before or
after installation) are never changed, and editing a pack-supplied entry turns
it into a workspace entry. Applying another release or pack therefore
refreshes untouched pack-supplied translations. Removing an entry from a pack
does not delete it.

Translations live outside blueprints, so a later release can fix one without a
blueprint change (which packs cannot ship). After applying in a
disposable workspace, run `acli lexicon report --language <tag>` to find
untranslated references, missing plural categories, and orphaned entries.

Generic settings, automatic adoption, and ownership remain out of scope.
Undoing an installation removes the translations it supplied.

### Branding, themes, and static assets

A pack may declare 1–64 presentation assets under `resources.presentation_assets`.
Each declaration has a logical `assets/<key>`, safe `assets/...` archive path,
`required`, purpose (`logo`, `icon`, or `illustration`), fixed media type, and
lowercase SHA-256. Each source is limited to 2 MiB, all asset sources to 16 MiB,
and SVG source/output to 256 KiB. PNG, WebP, and SVG are accepted for every
purpose; JPEG is illustration-only. Raster images must decode completely, must
be static, and are limited to 4096×4096 and 16 megapixels.

SVG uses a parsed, fail-closed static element/attribute allowlist and deterministic
serialization. Scripts, event attributes, foreign objects, animation, style and
font content, unknown namespaces, declarations/entities, and non-local or active
references are rejected. Inspection returns logical metadata and source/stored
digests, never source bytes or archive/object paths.

The ordinary administrator-only presentation-asset API exposes opaque UUID
metadata and authenticated, bounded, integrity-verified content for assets created by
successful pack application. `acli presentation-asset list`, `get`, and `download`
provide the discovery workflow needed before an explicit `--map-asset`. Direct asset
creation is intentionally unavailable so every private object has durable plan staging
and reconciliation evidence. Assets are immutable in this slice; there is no create,
update, or delete endpoint.

Planning preallocates opaque asset UUIDs and durably stages only normalized bytes
to deterministic private keys. Staging identity and source/stored digests are
covered by immutable plan evidence; raw archives are never retained. Apply
revalidates object digest/size and atomically inserts the ordinary workspace asset,
claims the staging row, records step/audit evidence, and supports retry after
storage or ambiguous commit failures. Explicit maps require an exact same-workspace
asset and object; there is no digest search or automatic adoption. Pack history
never owns or updates an asset. Undoing an installation deletes the assets it
created.

### Documentation, checklist, and validation checks

A pack may declare digest-bearing README (64 KiB), release notes (32 KiB), a
strict JSON setup checklist (64 KiB and 64 items), and a strict JSON checks file
(128 KiB and 64 checks). Guidance Markdown must be non-empty and trimmed,
including no final newline; the starter's `.editorconfig` and lint enforce this.
Markdown is persisted as normalized UTF-8 source.
Raw HTML, images, executable/code constructs, autolinks, and links other than
same-document fragments are rejected. Consumers must render with HTML disabled.
Checklist keys use `checklist/<key>` and may refer to one declared `checks/<key>`;
there is no manual completion state or checklist mutation API. The file referenced
by the manifest's `checks` member has this separate shape:

```json
{
  "format_version": 1,
  "checks": [{
    "key": "checks/product-published",
    "title": "Product is published",
    "predicate": {
      "type": "blueprint_published",
      "blueprint": "blueprints/product"
    }
  }]
}
```

Checks are strictly one of `blueprint_published`, `extension_installed`,
`extension_enabled`, `extension_configuration_matches`,
`explore_navigation_entry_present`, or
`workspace_extension_layout_placement_present`. Their operands are pack logical
keys or one declared workspace layout contribution. Unknown fields and
unresolvable archive references are rejected; skipped optional application
mappings evaluate false with `not_resolvable` evidence.

All checks are informational. False results are successful evaluations and
never change plan readiness, application completion, resources, settings, or
extension lifecycle. A completed application receives one idempotent
`post_apply` run. Administrators may create later `manual` runs against current
tenant state. Each run, all ordered results, actor/token identity,
request/correlation IDs, and its audit event commit atomically; evaluator errors
leave no partial run. Definitions and configuration templates remain private.
Public responses expose only bounded guidance, check key/title/type, run counts,
and safe result evidence—never resource source, extension manifests, installed
configuration, or template values.

### Optional sample data

The implemented [optional sample-data contract](solution-pack-sample-data.md)
requires explicit
`--include-sample-data` selection, synthetic author attestation plus fail-closed
syntactic screening and trusted review, durable same-release identity
reservation with original-plan retry, private value
cleanup, ordinary audit and automation, default-context resolution, a visible
removable sample marker, and same-file acyclic relationships.

For larger or stateful demonstration data (statuses, assignments,
publications, histories), keep a [fixture generator](solution-pack-fixture-generators.md)
in the pack repository instead; it runs through the API after installation and
is never packaged.

Planning selects sample data only with `--include-sample-data`; omission is a
recorded non-selection and `apply` takes only the immutable plan ID. Inspection
and selected plans expose counts and digests, never scalar values, together
with the warning that ordinary audit and `record.created.v1` processing may run
automation and retain value copies. The feature does not
claim semantic or provenance proof and does not introduce record publication,
update, ownership, reconciliation, or record cleanup behavior. Undoing the
installation removes its sample records.

## Content that packs must not include

Packs cannot contain or confer authority through:

- workspace, user, role, record, context, blueprint, release, or installation
  UUIDs copied from another workspace;
- database dumps, SQL, migrations, triggers, procedures, or direct table data;
- executable install, upgrade, validation, or uninstall scripts;
- extension binaries disguised as pack assets;
- secrets, credentials, session material, signed URLs, or secret defaults;
- arbitrary authorization grants or membership changes;
- arbitrary workspace-settings replacement (the lexicon only appends);
- undeclared remote downloads; or
- customer production data in an official or reusable pack.

## CLI administration

Solution-pack inspection, dry-run planning, application, and application history are administrator-only CLI workflows.
The implemented inspection command uploads an archive to the authoritative
server for read-only validation and returns only safe metadata and resource
summaries:

```sh
acli solution-pack inspect --file pack.tar.zst
```

Inspection does not persist the archive, apply resources, or expose blueprint
source or normalized resource payloads in its response. The implemented uploaded-archive
planner uses an explicit prefix and blueprint publication preference:

```sh
acli solution-pack plan create --file pack.tar.zst --prefix ecom --blueprint-publication draft
acli solution-pack plan create --file pack.tar.zst --prefix ecom --blueprint-publication publish --include-sample-data
acli solution-pack plan create --file pack.tar.zst --prefix ecom --blueprint-publication publish \
  --map blueprints/product=shared_product --map blueprints/category=shared_category \
  --map-asset assets/brand-logo=<existing-asset-uuid>
acli solution-pack plan get <plan-id>
acli solution-pack apply <plan-id>
acli solution-pack applications list
acli solution-pack applications get <application-id>
acli solution-pack applications abandon <application-id>
acli solution-pack checks rerun <application-id>
acli solution-pack checks list <application-id> --limit 25 --offset 0
acli solution-pack checks get <application-id> <run-id>
```

`draft` and `publish` describe what a later apply operation would do; planning
never creates or publishes a blueprint. Prefixes are 1–32 bytes, begin with a
lowercase ASCII letter, contain only lowercase letters, digits, and underscores,
and do not end in an underscore. Optional v1 resources are conservatively
skipped; a selected required resource whose dependency would be skipped is
blocked. Existing target codes remain conflicts unless the administrator
explicitly supplies a `--map logical_key=existing_code` choice. A mapped target
must be a same-workspace, non-deleted published blueprint whose definition,
after the same parse/serialize canonicalization as the pack definition,
matches exactly, including kind, references, and effective include revisions.
Formatting, comments, and source table ordering do not affect compatibility;
the separately persisted raw stored-source hash remains an apply-time stale
precondition. Attricat never searches for or suggests mappings and never mutates a
mapped blueprint. Presentation assets similarly require `--map-asset logical_key=uuid`
for exact reuse; otherwise a distinct ordinary asset is created, even when another asset
has the same digest. `--map` and `--map-asset` may be used together; the
archive remains a raw `application/zstd` request. Pack
blueprints reject workspace-role publication policies and
extension-provided table renderers. Record-owned extension layouts are validated
against tenant-scoped immutable installed-release manifests. Planning snapshots
the exact release, lifecycle state, policy compatibility, declared contributions,
and configuration needed for requirements; role and grant state is not part of
requirement satisfaction.

Application accepts only an immutable plan ID and never recomputes choices from
CLI flags. Each create step commits its ordinary Attricat mutation together with
durable step evidence; retries verify completed targets and continue pending
steps without duplicate resources. Planning remains separate from application;
there is no repository-selection or remote-fetch path.

The CLI authenticates normally and the API requires a dedicated
`solution_packs.manage` permission, initially granted to workspace owner and
administrator roles. Possession of an archive or CLI access is not authority to
inspect, plan, or apply it; every operation is authorized by the server.

## Planning and application (implemented v1)

Validation produces no workspace changes. An authorized administrator uploads a
`.tar.zst` archive and creates an immutable, workspace-scoped plan with a prefix and
`draft` or `publish` blueprint choice.

Blueprint and workspace-setting plan actions include:

- `create`: create a selected blueprint or presentation asset at its persisted target;
- `map`: reuse only an explicitly selected exact published blueprint revision or immutable asset, or a blueprint a prerequisite pack installed;
- `append`: append absent Explore navigation entries (with the sections they
  use, after the workspace's own) or extension-layout entries, or
  add/refresh pack-supplied lexicon entries;
- `satisfied`: record exact workspace-setting entries without changing them;
- `skip`: omit an optional resource or unmet optional navigation/layout entry;
- `conflict`: a required target code, navigation entry, or contribution
  placement/promotion conflicts with current workspace state; or
- `blocked`: a selected dependency or required navigation/contribution reference
  is unavailable, incompatible, quarantined, policy-denied, or absent from the
  exact installed release manifest.

V1 does not emit `adopt`, `update`, or `keep`. Candidate mappings remain visible
in the plan, including skipped resources. The application mapping snapshot
contains mappings for executed `create`, `map`, `append`, and `satisfied`
actions. Existing mappings pin target ID, code, revision, raw definition hash,
canonical compatibility hash, kind, published status, and non-deletion as
immutable preconditions. A versioned server-computed plan evidence digest covers
mappings, actions, and extension-requirement evaluations so inconsistent
persisted choices fail closed before application.

Extension requirements are immutable plan evidence, not application steps.
Their status is `satisfied`, `install`, `blocked`, or `skipped`. An `install`
requirement pins one official release and reserves its installed-release ID, so
reviewed contribution evidence names the installation apply will create; the
plan evidence digest covers the pinned releases. A
compatible installed release satisfies a requirement when it is enabled or
disabled and its configuration recursively contains the optional template;
object extras are ignored, while arrays and scalar values match exactly.
Quarantined, missing, version-incompatible, or configuration-mismatched releases
do not satisfy a requirement. An unmet required requirement blocks readiness.
An unmet optional requirement is shown as `skipped` and does not block the plan.
Grants, host access, workspace emergency mode, and dependency enablement are not
inspected for satisfaction.

A manifest may declare at most 64 extension requirements, with unique logical
keys, extension IDs, and template paths. Configuration templates are literal
JSON objects at most 64 KiB, depth 16, and 256 total object members/array
elements; keys are at most 128 bytes and strings at most 4 KiB. They are distributed
pack material and must contain no secrets. Keys equal to or ending in
`password`, `secret`, `token`, `api_key`, `private_key`, `credential`, or
`authorization` (case-insensitive) are rejected recursively. Template values
and installed configuration values are never returned by inspection,
plan, application, or audit responses. Inspection exposes only requirement and
template path/digest summaries.

Before its other steps, applying a plan installs, configures, grants, and
enables each `install` requirement's pinned release without a separate operator
approval. It never upgrades, reconfigures, disables, quarantines, or removes an
extension, and never grants or enables an installation it did not create.
Administrators remediate blocked requirements with the ordinary
`acli extension install`, `sideload`, `upgrade`, `configure`, `grant`, and
`enable` lifecycle commands as appropriate, then upload the archive to create a
fresh plan. Apply revalidates each required requirement that was
satisfied when planned. Becoming missing, version-incompatible, quarantined, or
mismatched against the relevant configuration template makes the immutable plan
stale; a still-compatible release or enabled/disabled transition remains
satisfied. Optional skipped requirements remain skipped even if the workspace
later changes.

A new application may start only while its ready plan is unexpired. Each create
step revalidates its persisted `target_absent` code precondition. Every map step
and each downstream step revalidate the mapped blueprint's exact workspace, ID,
code, revision, definition hash, published status, and non-deletion. Map steps
record durable `reused` evidence but produce no blueprint mutation or domain
event. A target that
appears before or while the ordinary blueprint mutation runs makes the
application invalid with `plan_stale`; Attricat never adopts or overwrites it.
Once an application has started, plan expiry does not strand it: retries
revalidate completed and pending targets and resume durable work.

One durable application exists per immutable plan. Each resource mutation, step
result, audit event, and domain event commits atomically. Repeated and concurrent
apply requests lock the application and converge without duplicate resources.
If a client observes an ambiguous commit error, failure reconciliation checks
the exact attempted step; a step already committed as completed is continued,
not misreported against a later pending step.

Implemented application evidence contains the uploaded-archive source marker
and digest, pack ID/version, blueprint publication choice, executed mapping
snapshot, ordered blueprint/workspace-setting step results, state and
bounded diagnostics, actor token/user columns, timestamps, and
request/correlation identifiers. List
responses are compact and omit mappings and steps; get responses include both.
Neither response contains normalized payloads, blueprint definitions, archive
bytes, or secret values.

Remote source provenance, generic settings fragments, extension mutation outcomes,
and manual checklist completion are future design. Application records are
administrator-facing evidence, not controllers: they do not retain ownership,
lock resources, detect drift, or authorize later changes.

## Later releases and workspace changes

A pack is a one-time seed for a new installation. Upgrading an installed pack
is out of scope: planning has no lineage to an earlier application of the same
pack. A newer release is planned like any other archive, so its blueprints
conflict with the codes an earlier application created unless the
administrator chooses a new prefix or maps exactly matching blueprints with
`--map`. A new version cannot update what an earlier one created.

A successful application is not a continuing desired-state declaration.
Administrators may freely edit the resulting blueprints and settings,
extension configuration, and data through their ordinary workflows.

Application-history commands show the original mappings and recorded results.
They do not claim that the current resource still matches the pack.

## Undo an installation

Once a plan is applied, its created blueprints, settings, assets, and optional
sample records are ordinary workspace state. The application record remains as
audit and provenance history.

A workspace administrator can undo an installation from the web (**Manage** →
**Solutions** → the installed pack → **Undo installation**) or the API. A
preview lists everything that will be removed: the blueprints, records
(including sample data), rules, workflows, saved searches, and other resources
that installation created. Records people added to those blueprints, and
resources edited since installing, are removed only after the administrator
explicitly confirms. The undo is refused, with reasons, while something outside
the pack depends on what it would remove. It can also undo prerequisite packs
installed by the same install. It runs in one transaction: everything listed
goes, or nothing does.

Undo is not managed ownership, an upgrade, reconciliation, or drift detection.
Extensions the pack installed stay installed; they are ordinary installations
the pack does not own, managed through the existing extension lifecycle.

Administrators may also edit or remove individual resources through their
normal resource-specific commands, subject to ordinary authorization,
dependency, publication, data-retention, and destructive-change protections.
Removing an application record is not a supported way to remove resources.
