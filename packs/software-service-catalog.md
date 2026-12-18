# Software & service catalog

Applications, services and APIs with owning teams, links, license review and typed, directional dependencies with recorded evidence.

| | |
| --- | --- |
| Status | Implemented, qualified and merged to `main` (merge `5a1cc5d`); no immutable release published |
| Sources | [`packs/software-service-catalog/`](software-service-catalog/) |
| Domain issue | [attricat#308](https://github.com/attricat/attricat/issues/308) |
| Pack identity | `attricat.software-service-catalog` 0.1.0; standalone, no prerequisites |
| Core alignment | Aligned with Core `d1b5816` (YAML definitions); pack resources are YAML. Inspects, plans and applies with sample data on a fresh local `d1b5816` server; every post-apply check passes and every reused blueprint matches. Archive SHA-256 `2cf121da667afef2eece6f452e343b5756b00f290041d11b3f198d6fd9cf95f6` |
| Archive SHA-256 | `e840ddf60f227c799804c9c839d4b8c7c7d4d13e9001d55087b956f98a6493dc` |

## Delivered model

Six blueprints: Owning Team, License, Software Application, Software Service, API, Dependency. Dependencies have exactly one source and one target, each restricted to applications, services and APIs (shipped #340); self-dependencies and duplicate edges (source, target, type, environment) are rejected, including races. Ownership status/team, license review/licenses and verification/evidence agree; addresses are HTTP(S) on every write path. Lifecycle is a descriptive native status without a graph; samples start at Proposed because the host forbids status values in samples. Seven queues, five warning rules, ten samples without addresses.

## Qualification

All on merged Core `45cb18a3` (API, CLI and web); the CI artifact is byte-identical to the qualified archive.

- 21 offline tests; reviewed sample plan applied 30/30; unfiltered 11 business + 5 additional host groups and 11 installation groups.
- 12/12 setup checks, composed English 505/505, walkthrough with one-step impact traversal, seven native queue queries, five real scheduled runs, 12 inspected screenshots; storage-fault probe.

See the pack's [validation record](software-service-catalog/docs/validation.md).

## Boundaries

Owning teams grant no access. No synchronization, observability, transitive impact computation, legal conclusions, member assignments, approvals or upgrades. Cycles are allowed.
