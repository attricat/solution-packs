# Museum & collections

Internal collections management: objects, accessions, attributions, provenance, locations, movements, exhibitions, loans and condition reports.

| | |
| --- | --- |
| Status | Implemented, qualified and merged to `main` (merge `b9271fb`); no immutable release published |
| Sources | [`packs/museum-collections/`](museum-collections/) |
| Domain issue | [attricat#302](https://github.com/attricat/attricat/issues/302) |
| Pack identity | `attricat.museum-collections` 0.1.0; standalone, no prerequisites |
| Core alignment | Aligned with Core `d1b5816` (YAML definitions); pack resources are YAML. Inspects, plans and applies with sample data on a fresh local `d1b5816` server; every post-apply check passes and every reused blueprint matches. Archive SHA-256 `750ca2c7f46350711456b63b3fb19f33b2754f4f206478c209cd3f8c27933d3b` |
| Archive SHA-256 | `de0201930827c263a96e109f0d33e9ae34b859e39ba319eea25b01f0e8b81540` |

## Delivered model

Twelve blueprints: Collection Object, Accession, Creator, Attribution, Classification, Provenance Event, Party, Collection Location, Movement, Exhibition, Loan, Condition Report; seven normalized identities.

Owned objects are accessioned only after a recorded accession; borrowed objects carry none. Competing attributions remain separate; firm or disputed ones need rationale, date and assessor. Loans keep ordered periods, distinct parties and a linked exhibition inside the loan period; reports and loan movements concern loan objects; outgoing activation needs a completed report and closure two reports and finished movements. Recording, verification, activation, closure, reopening and deaccession need `entities.publish`; final records lock. A movement and the current location commit in one atomic batch. Seven queues, five warning rules, nineteen samples.

## Qualification

All on merged Core `45cb18a3` (API, CLI and web); the CI artifact is byte-identical to the qualified archive.

- 22 offline tests; reviewed sample plan applied 45/45; unfiltered 14 business + 7 additional host groups and 11 installation groups.
- Real scoped-account security matrix: a member granted viewer only on Collection Object is refused accessions, loans and reports across entity reads, incoming lists, labels, file downloads, search and member administration.
- 24/24 setup checks, composed English 471/471, accession-to-return walkthrough on samples, seven native queue queries, five real scheduled runs, 12 inspected screenshots; storage-fault probe (installation does not read storage).

See the pack's [validation record](museum-collections/docs/validation.md).

## Boundaries

Core has no attribute-level read restriction (#346; follow-ups #366–#369): restrict whole blueprints. No loan-overlap exclusion, hierarchical locations, valuation, public publishing, signatures, notifications or upgrades.
