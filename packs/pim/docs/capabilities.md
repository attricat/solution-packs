# Capability matrix

| Requirement | Implementation | Boundary |
| --- | --- | --- |
| Product / Variant management | Canonical Product + one-to-one Product Information; Variant owns one parent link | Marketing extension, not a duplicated master or PLM BOM |
| Category-specific typed attributes | Apparel size and drinkware integer mL capacity; profile checks and irrelevant-field rejection | Two explicit profiles, not an arbitrary attribute-builder service |
| Brand / Category / Channel / Market | Native typed reference records and unique business codes | Business Channel/Market are not automatically host contexts |
| Two localized enrichment contexts | Declarative contexts, optional contextual samples and no-fallback marketing fields | Default-only structure; metadata of explicitly mapped contexts is preserved |
| Localized labels | English/French lexicon, blueprint plurals and native status labels | French dictionary does not add French application chrome |
| Editorial workflow | Draft/Enriching/Reviewed/Retired, native transition guards | Ordinary editable review, no lock, digest approval or independent approver |
| Review queues / views | Six saved searches, table/detail/edit/dropdown views, incoming variants, Markdown and color components | No duplicate dashboard or extension required |
| Readiness feedback | Native findings and publication readiness plus contextual CLI findings | Findings are informational/asynchronous; publication checks are synchronous |
| Publication gate | Thirteen enabled rules per seeded channel and valid-record requirement | Only matching blueprint/context rules apply; operators control installed rules |
| Complete product export | Authorized graph reads, pagination, profile/identity checks and closed versioned JSON schema | Explicit selection; 100 products, 1000 variants/product, 5000 source records |
| Reliable output | Deterministic ordering, serialized-schema validation, optimistic rereads and atomic exclusive creation | No transactional snapshot, continuous synchronization or external delivery |
| Safe installation | Authoritative prerequisite mapping, immutable reviewed plan, explicit samples and informational setup checks | Only the web install adds a missing prerequisite; no ownership adoption or upgrades |

## Dependencies and versions

The archive uses delivered Core contracts for typed value/record schemas, unique keys, linked/incoming checks, conditional native statuses, contexts, publication-channel required rules, lexicon seeds, contextual samples and saved searches. It was aligned with example baseline `6623d58`.

Real-host qualification used Core API `d33dd9ad87477f40876ebd574424d9be3a007cc4`, CLI `cc46767` and web `07eadd5`. The latter includes [Core PR #378](https://github.com/attricat/attricat/pull/378), which preserves conditional statuses in the native renderer. The CLI includes [PR #380](https://github.com/attricat/attricat/pull/380), aligning exact-map code validation with planner-generated hyphenated codes. Both supporting fixes have merged. The component hashes identify the tested builds; they do not imply a particular published release version.

The exact PLM Product master comes from PLM implementation `9d365b7`. No extension capability, permission grant or executable companion is installed by applying this pack. Read-only companion operations do not need `solution_packs.manage`; native findings viewing/running uses ordinary `rules.read`/`rules.manage` as appropriate.

## Explicit exclusions

No asset ingest/rendition or bundled image is necessary for this initial PIM scope. No DAM lifecycle, compliance approval, price/inventory engine, external publishing/syndication, connector credentials, schedule-based integration, multi-pack ownership reconciliation or background readiness-state propagation is supplied. Future business-specific additions are not prerequisites to use this implementation.
