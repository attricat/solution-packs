# Domain model and review policy

Pack identity: `attricat.dam`, version `0.1.0`. Names and titles are labels, not unique identifiers. Text is nonblank when present and bounded to 2,000 characters. Rights, relationships, files and lifecycle facts are editable only in Default; existing workspace contexts inherit them.

| Blueprint | Responsibility and relationships |
| --- | --- |
| Digital Asset | Required title and media kind; description, searchable keywords, one original Core file, many Collections and many Licenses; review notes/date, review-required flag and approval state |
| Collection | Required name and purpose, optional Markdown description; flat reusable grouping of media, not a Museum Collection Object |
| License | Recorded terms applying to **every** linked asset; one Rights Holder, evidence summary/files, typed dates, perpetual flag, web/print/social permissions, attribution, territory, restrictions and review information |
| Rights Holder | Required name and person/organization classification; optional notes, no unnecessary contact data |
| Rendition | Required name, source Digital Asset and purpose; one existing Core file, technical notes and registration state |

Reverse relationships are incoming views, never mirrored writable links. Asset → License uses `dam_licenses`: the domain-specific code avoids a generic workspace workflow accidentally targeting another model's `licenses` field. Collections, rights holders and licenses are reusable; there is no hierarchy, cycle policy, polymorphic subject or master-data duplication.

## Files

Originals, evidence and rendition files accept general media supported by Core, up to 64 MiB per file. Original and rendition cardinality is one; evidence is many. No image-only renderer is attached to a general-media field. Ordinary Core authorization, upload validation, storage and processing remain authoritative. The synthetic text attachment is training material, not a legal instrument. The file-reference API reorders/removes existing attachments; it is not an arbitrary cross-record file-linking API.

## Licenses and dates

Dated licenses require start and end, with **start ≤ end**. Both endpoints are inclusive calendar dates, not time-of-day instants. Perpetual licenses forbid an end date and still require a start before review. The absence of an end is never silently interpreted as perpetual.

Web, print and social permissions default false. Other channels are undetermined. Attribution, territory and restrictions remain human-interpreted text, not a geography or legal-reasoning engine. A reviewed license may be future-dated or historical: review records that its terms/evidence were inspected, not that it applies today.

One selected license must independently support all aspects of the proposed use. Never combine one license's channel permission with another's dates or territory. Asset-specific exceptions need a separate license. Conflicting or ambiguous terms require review even if another record looks permissive.

## Asset lifecycle

```text
absent → draft → pending_review → approved → retired
                    ↘ rejected → draft         ↘ draft
                    ↘ draft
approved → pending_review
```

- The latest `submit` actor cannot take `approve`; approval also requires `records.publish` for the record and in the caller's token. Assignment is not an authorization mechanism.
- Approval requires original media, description, keywords, at least one license, review notes/date, and an acknowledged false review-required flag. Every linked license must be Reviewed with evidence files. Review date cannot be in the future.
- Approved content, relationships and files lock. Only the approval status and `dam_review_required` remain outside that explicit lock list. Retired locks all other attributes and prevents deletion.
- Approval covers all local content, including relationship identities, file references/hashes and the review flag. It does **not** hash the transitive contents of license or rights-holder records.
- Changing the flag from false to true voids the approval and returns the asset to Pending Review. Ordinary editors may request that safe downgrade; only an independent authorized reviewer can approve again.
- Reopen, retire and restore require publication permission. Leaving a lock is a status-only operation; changing content in that same save fails.

After a workflow-initiated return to Pending Review, separation is still measured against the latest explicit `submit` transition. A fresh submission is not synthesized by the workflow. Reviewers must inspect changes rather than merely clear the flag. Discussion belongs in native comments; authoritative review information belongs in the fields and controlled transition/audit record.

## License and rendition lifecycles

License: absent → Draft → Reviewed; Reviewed → Draft for correction or → Revoked. Review, correction and revocation require publication permission. Reviewed requires holder, evidence summary/files, start date, attribution, territory, restrictions and dated review notes. Reviewed locks all content and records an all-content approval. Revoked locks all content and is terminal: create a new license rather than rewrite the revoked record. License review does not require a second actor; asset approval does.

Rendition: absent → Draft → Ready; Ready → Draft or Retired, all post-draft transitions requiring publication permission. Ready needs its file, technical notes and an approved source with no review flag. Ready locks content and records a content approval; Retired is terminal. Readiness is a registration-time check, not continuing source approval or usage permission. The live source rule reports later source changes; no transitive rewrite occurs.

All three status attributes are required, start Draft and have no clearing edge. Status writes require the current `expected_updated_at`; missing/stale preconditions are rejected. Locks also apply to appends, history restoration, file uploads/references, deletion and source-side migration validation.

## Direct change review

The enabled v2 workflow watches license scalar/relationship changes, value appends/restores and migrations. It sets `dam_review_required = true` on at most 100 directly referencing records per action. Each target is a separate transaction; exceeding the bound fails the attempt, and other failures may leave partial progress. Check run diagnostics and manually review the complete affected set.

File-only mutations and deletion do not provide the watched events. Reviewed files are protected by locks, so correct the license to Draft before replacement; that status change triggers re-review. Unlinked assets, changes to a rights holder's descriptive record and rendition dependents still need manual review. Do not claim an atomic or transitive invalidation guarantee.

Workflows select by relationship attribute code, workspace-wide—not by installation prefix. Multiple copies of this seed can therefore create redundant listeners. Do not install duplicate listeners to manage one graph. Test utilities disable only their own extra listener copies; this is not a pack uninstall or ownership controller.

## Composition

This seed has no prerequisites or shared-master reuse. It does not duplicate Product, Supplier, Creator or Museum objects. PIM/PLM/Museum integration requires a separately reviewed model and exact resource mappings, not automatic adoption or inferred ownership. Installation prefixes prevent many physical-code collisions; they do not namespace business meaning or workflow attribute selectors.
