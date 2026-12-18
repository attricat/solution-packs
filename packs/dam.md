# DAM

Register digital media, organize it into collections, record licenses and conduct controlled review. **Recorded rights are not legal clearance; approval is not per-use eligibility.**

| | |
| --- | --- |
| Status | Implemented, qualified and merged to `main` (merge `0a4a1a4`); no immutable release published |
| Sources | [`packs/dam/`](dam/) |
| Domain issue | [attricat#303](https://github.com/attricat/attricat/issues/303) |
| Pack identity | `attricat.dam` 0.1.0; suggested prefix `dam` |
| Core alignment | Aligned with Core `d1b5816` (YAML definitions); pack resources are YAML. Inspects, plans and applies with sample data on a fresh local `d1b5816` server; every post-apply check passes and every reused blueprint matches. Archive SHA-256 `de7d0a2ed2bea347327e2d5e8645f2df63cd6e2b547cdc98ea954076fb56b7d6` |
| Archive SHA-256 | `42ac7c7ad6657ffec4113cf3ae9ac7c185dcd8b90eff99ab02578bcb6c7ba9fa` |

## Delivered model

| Blueprint | Records and links |
| --- | --- |
| Digital Asset | Metadata and original Core file; many Collections and Licenses; independent approval, review notes/date and re-review flag |
| Collection | Flat reusable media grouping with purpose; not a Museum Collection Object |
| License | Rights Holder, evidence summary/files, inclusive dates or explicit perpetual start, web/print/social permissions, attribution, territory, restrictions and controlled review |
| Rights Holder | Person/organization classification and notes without unnecessary contact data |
| Rendition | Existing Core file registered against an approved source asset; not generated media |

The seed is standalone: no master-data duplication, prerequisite installation or inferred PIM/PLM/Museum integration. All facts are default-context-only. General-media files use native controls, with a 64 MiB per-file policy. Twelve optional synthetic records reuse one harmless bundled text payload; initial states remain Draft.

## Review and recorded use

Asset approval requires a different actor from the latest submitter, publication permission, original media, metadata and reviewed licenses with evidence. Approved content/files lock and receive a local content digest. License review/correction/revocation and rendition registration also use permissioned transitions and locks.

A bounded v2 workflow flags at most 100 direct assets after license changes. The flag voids asset approval and returns it to Pending Review. This is eventual, per-target work—not atomic or transitive. File-only events, deletion, unlinked records and rights-holder changes require operational review. The domain-specific `dam_licenses` selector avoids a generic `licenses` collision, but selectors remain workspace-scoped rather than installation-prefix-scoped.

Six hourly warning rules report expired/future/missing evidence, changed license review, review flags and rendition-source discrepancies. Six searches cover pending/re-review/approved assets, dated-license candidates, revoked licenses and draft renditions. The dated queue is not an invented moving-date expired-only filter; inspect live expiry findings.

For each proposed use, choose one reviewed, non-revoked license and inspect evidence, channel, inclusive dates, territory, attribution and restrictions together. Never combine partial permissions from different licenses. Report recorded support, recorded non-support or undetermined/review required. Channel permissions default false; unknown channels and inaccessible evidence do not imply permission.

## Qualification

- 24 offline tests, authoritative host inspection and reviewed immutable application.
- 11 business, five alternate-write-path and two authorization groups, including independent approval, native file controls, 428/409 concurrency, direct invalidation, real findings and migration bypass rejection.
- Ten installation groups: clean/conflicting/exact mappings, preservation, concurrent/interrupted apply, stale targets, permanent sample reservation and retries preserving later edits.
- Real object-storage-503 recovery after 23/32 steps; the same application reached 32/32 without rewriting completed steps. The explicitly identified probe changed only one synthetic sample name, not the delivered domain resources.
- 10/10 informational checks, full English label/plural coverage, actual native saved-view queries and six inspected light/dark screenshots.

See the pack's [validation record](dam/docs/validation.md), [model](dam/docs/domain-model.md) and [walkthrough](dam/docs/walkthrough.md).

## Boundaries

The current implementation adopts the shipped comparison, linked-check, transition, controlled-record, workflow, rule, search, sample-file and lexicon contracts summarized in [Core dependencies](core-dependencies.md). Historical manual-only workarounds in issue #1 are superseded for these delivered features. Core #378/#380 fixes used in verification are merged.

No custom calculator, delivery connector, rendition generation, external notification, license-based download restriction, retention guarantee, assignment-driven permissions, field-level redaction, external publishing, upgrade or ongoing ownership controller is installed. Optional follow-ons are not prerequisites to this reviewed initial slice.
