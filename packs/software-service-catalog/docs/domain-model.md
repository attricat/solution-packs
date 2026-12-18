# Software and Service Catalog model

This standalone pack registers software and its accountable teams, licenses and directional dependencies. It does not synchronize repositories or clouds, observe runtime traffic, compute transitive impact, draw legal conclusions or approve anything.

## Records

| Record               | Identity and purpose                                                                                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Owning team          | Name, description and status. Organizational accountability, not workspace membership or an authorization grant.                                                                     |
| License              | Unique identifier, name, category, reference address and notes. Descriptive, not an entitlement or compliance certificate.                                                           |
| Software application | Unique catalog ID, name, description, lifecycle, ownership status and owning team, repository/documentation addresses, license review and licenses.                                  |
| Software service     | The application fields plus an optional parent application.                                                                                                                          |
| API                  | Unique catalog ID, name, description, lifecycle, protocol, definition/documentation addresses, ownership status and owning team, optional providing service.                         |
| Dependency           | Name, type (`calls`, `consumes`, `requires`), environment, exactly one source and one target among applications, services and APIs, evidence source and text, verification and date. |

A dependency means **its source depends on its target**. Impact is followed from a target back to its sources through each endpoint's incoming dependency list, one step at a time. No transitive result is computed; cycles may exist and are not rejected, because real software dependencies can be cyclic and each edge is a record. A record cannot depend on itself, and the database rejects a second edge with the same source, target, type and environment. Environment is a business value, not an Attricat context. All facts and links are default-context only.

## Rules of consistency

- Ownership status Assigned requires one owning team; Unassigned requires none. Registration without an owner and later assignment each work in one ordinary save.
- License review Recorded requires at least one license; Not Applicable requires a reason; Unknown is the starting point.
- Verified dependencies need evidence and a non-future verification date. Verification records a human review, not live telemetry.
- Addresses must be absolute HTTP or HTTPS addresses on every write path. Native URL controls render them; nothing fetches them.
- Lifecycle — Proposed, Active, Deprecated, Retired — is a native status without a transition graph, so inventories can record existing and retired systems and correct mistakes. Status changes still need optimistic preconditions. Host sample screening forbids status values in samples, so sample lifecycles start at Proposed and the walkthrough sets them.

## Findings and queues

Five warning rules run hourly (UTC) and on demand: applications and services in use without an owner, applications in use without a license review, dependencies unverified or verified more than 180 days ago, and dependencies whose target is retired. Seven literal queues list ownership gaps, unknown license reviews, deprecated applications and services, unverified dependencies and production dependencies. Findings never change records.

There are no prerequisites, contexts, workflows, extensions or member assignments. Owning teams grant no access.
