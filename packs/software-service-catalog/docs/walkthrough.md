# Manual catalog walkthrough

Use a disposable workspace and review the immutable plan before applying. Select the optional sample data deliberately. It creates two owning teams, one descriptive license, applications **Sample Checkout** (`APP-100`, owned, licensed) and **Sample Legacy Reporting** (`APP-200`, ownerless, unknown license), services **Sample Pricing Service** and **Sample Identity Service**, **Sample Identity API**, a verified dependency _checkout calls pricing_ and an unverified dependency _pricing requires identity_. It contains no addresses, people or credentials. Lifecycles start at Proposed because the host does not let samples set status values.

Each step is a separate ordinary save; refresh and review after a stale-screen error.

## 1. Set lifecycles

Mark Checkout, Pricing, Identity and the Identity API **Active** and Legacy Reporting **Deprecated**. Lifecycle has no transition graph: corrections are always allowed.

## 2. Close ownership and license gaps

Open **Catalog: applications without an owner**. Legacy Reporting is listed. Set ownership status Assigned and choose an owning team in the same save; the team records accountability only. Record its license review as Not Applicable with a reason, or as Recorded with a license.

## 3. Add links

Enter approved repository and documentation addresses. Only absolute HTTP or HTTPS addresses are accepted; they are displayed, never fetched.

## 4. Verify a dependency

Open _pricing requires identity_, record where it was observed, the evidence and today's date, and save Verified. Unverified dependencies, and those verified more than 180 days ago, appear as findings.

## 5. Follow impact

Open the Identity API and its **Dependents** list: _pricing requires identity_ shows Pricing depends on it. Open Pricing's **Dependents**: _checkout calls pricing_ shows Checkout depends on Pricing. Repeat step by step; no transitive result is computed. Retiring a target produces a finding on every dependency that still points at it.

## Installation recovery

Retry the original reviewed plan after an ambiguous disconnect or recoverable failure. Do not create a new plan to reserve the same sample dataset again; already edited records are not reset.
