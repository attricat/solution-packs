# Capability ledger

The implementation issue is the current seed-only delivery contract; the Core domain outline (#308) is not permission to add a pack upgrade/removal manager. Proposed syntax in issues was not used as an API contract.

The authoring baseline is example `6623d58`. Vendored schemas match unmodified merged Core `45cb18a306756bcbc666f3b2f6917e6201e67907`; see [provenance](../contracts/README.md). Runtime evidence records the actual API, CLI and web revisions separately.

| Capability                              | Core tracking    | Decision and verification                                                                                                                    |
| --------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Native seed/planner/declaration archive | #166, #359       | Six standalone blueprints, ten opt-in samples without addresses, immutable original-plan retries                                             |
| Restricted multi-blueprint endpoints    | #340             | One `source` and one `target`, each limited to applications, services and APIs; other targets refused; incoming lists on every endpoint type |
| Endpoint inequality                     | #335, #347, #348 | Self-dependency refused on writes and migration                                                                                              |
| Business and edge identity              | #338             | Normalized catalog and license identifiers; unique source/target/type/environment edges, including concurrent races and history restoration  |
| Rules and queues                        | #351, #352       | Five warning rules; seven literal saved searches                                                                                             |
| Status labels                           | #358             | English lexicon references and plurals; raw codes in filters and JSON                                                                        |

## Not adopted

- No lifecycle transition graph: a descriptive inventory must accept existing and corrected states.
- No member assignments (#357): owning teams are catalog records; a member-aware responsibility field needs a separate decision.
- No acyclic dependency constraint (#339): cycles can be real.
- No composition with document control or supplier packs (#353); no linked-state gates, locks, approvals, atomic commands, retention, restricted fields, referencing automation, contexts, sample files or publication gates (#336–#337, #341–#346, #349–#350, #354–#356).
- No repository/cloud synchronization, credentials, runtime observability, transitive impact computation, legal conclusions, notifications or extensions.
- No ownership reconciliation, upgrade or migration delivery. An administrator can undo the installation. A manually constructed migration test fixture is not an upgrade feature.
