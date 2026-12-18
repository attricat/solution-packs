// Mutates fresh fictional catalog fixtures on an explicitly disposable host.
import assert from "node:assert/strict";
import { fixtures } from "./fixtures.mjs";
import { host } from "./host.mjs";
const {
  plan,
  id,
  code,
  mapping,
  api,
  scalar,
  get,
  update,
  create,
  replace,
  test,
  until,
  finish,
} = await host("attricat.software-service-catalog");
console.log(JSON.stringify({ build: (await api("/system/health")).build }));
const {
  facts,
  unique,
  today,
  day,
  team,
  license,
  application,
  service,
  apiRecord,
  dependency,
  finding,
  search,
  incoming,
} = fixtures({ code, mapping, api, get, create, until });
const rejects = (promise, error) =>
  promise.then(
    () => assert.fail(`expected ${error}`),
    (e) => assert.match(e.message, new RegExp(error)),
  );
let editor, editorToken;

try {
  editorToken = await api(
    "/personal-access-tokens",
    "POST",
    {
      label: "Catalog ordinary editor",
      permissions: ["records.read", "records.write"],
    },
    201,
  );
  editor = { authorization: `Bearer ${editorToken.secret}` };

  await test("six standalone models install with ten safe samples and no addresses", async () => {
    assert.equal(
      plan.actions.filter(
        (a) => a.resource_kind === "blueprint" && a.action === "create",
      ).length,
      6,
    );
    assert.equal(plan.sample_record_count, 10);
    for (const m of plan.mappings.filter(
      (m) => m.resource_kind === "sample_record",
    )) {
      const e = await get(m.target_id);
      assert.equal(e.is_sample, true);
      assert.doesNotMatch(JSON.stringify(e.projections), /https?:\/\//);
    }
    assert.equal((await facts(id("reporting"))).ownership_status, "unassigned");
    assert.equal((await facts(id("reporting"))).license_review, "unknown");
    assert.equal((await facts(id("checkout"))).lifecycle, "proposed");
    assert.equal(
      (await facts(id("checkout-pricing"))).verification,
      "verified",
    );
    assert.equal(
      (await facts(id("pricing-identity"))).verification,
      "unverified",
    );
  });

  await test("catalog identifiers, license identifiers and dependency edges are normalized and race-safe", async () => {
    const a = await application();
    await rejects(
      application({
        catalog_id: ` ${(await facts(a.id)).catalog_id.toLowerCase()} `,
      }),
      "unique_key_conflict",
    );
    const s = await service();
    await rejects(
      service({ catalog_id: (await facts(s.id)).catalog_id.toUpperCase() }),
      "unique_key_conflict",
    );
    const l = await license();
    await rejects(
      create("license", {
        name: "Dup",
        identifier: (await facts(l.id)).identifier.toLowerCase(),
        category: "other",
      }),
      "unique_key_conflict",
    );
    await dependency(a, s);
    await rejects(dependency(a, s), "unique_key_conflict");
    await dependency(a, s, { environment: "staging" });
    await dependency(a, s, { dependency_type: "requires" });
    const b = await application(),
      t = await service();
    const raced = await Promise.allSettled([
      dependency(b, t),
      dependency(b, t),
    ]);
    assert.equal(raced.filter((r) => r.status === "fulfilled").length, 1);
    assert.match(
      raced.find((r) => r.status === "rejected").reason.message,
      /unique_key_conflict/,
    );
  });

  await test("ownership status and owning team agree in one ordinary save", async () => {
    const owner = await team();
    await rejects(
      application({ ownership_status: "assigned" }),
      "record_schema_mismatch",
    );
    await rejects(
      application({}, { owner: owner.id }),
      "record_schema_mismatch",
    );
    const a = await application();
    await update(
      a.id,
      { ownership_status: "assigned" },
      422,
      "record_schema_mismatch",
      editor,
    );
    await update(
      a.id,
      { ownership_status: "assigned" },
      200,
      undefined,
      editor,
      true,
      [replace("owner", owner.id)],
    );
    await update(
      a.id,
      { ownership_status: "unassigned" },
      422,
      "record_schema_mismatch",
      editor,
    );
    await update(
      a.id,
      { ownership_status: "unassigned" },
      200,
      undefined,
      editor,
      true,
      [replace("owner", [])],
    );
    await rejects(
      apiRecord({ ownership_status: "assigned" }),
      "record_schema_mismatch",
    );
    await rejects(
      application({}, { owner: (await license()).id }),
      "relationship_target_type_mismatch",
    );
  });

  await test("license review states need licenses or a reason", async () => {
    const l = await license();
    await rejects(
      application({ license_review: "recorded" }),
      "record_schema_mismatch",
    );
    await rejects(
      application({ license_review: "not_applicable" }),
      "record_schema_mismatch",
    );
    await application({ license_review: "recorded" }, { licenses: [l.id] });
    await application({
      license_review: "not_applicable",
      not_applicable_reason: "Sample internal tool",
    });
    await rejects(
      application({ license_review: "approved" }),
      "attribute_value_schema_mismatch",
    );
  });

  await test("addresses must be HTTP or HTTPS on every write path", async () => {
    for (const bad of [
      "ftp://example.test/repo",
      "javascript:alert(1)",
      "not a url",
      "https:// spaced",
    ])
      await rejects(
        application({ repository_url: bad }),
        "attribute_value_schema_mismatch",
      );
    const a = await application({
      repository_url: "https://example.test/sample/repo",
    });
    await api(
      `/records/${a.id}/values`,
      "POST",
      { values: [scalar("documentation_url", "mailto:sample@example.test")] },
      422,
      "attribute_value_schema_mismatch",
    );
    await update(
      a.id,
      { documentation_url: "http://docs.example.test/sample" },
      200,
      undefined,
      editor,
    );
  });

  await test("dependencies link exactly one allowed source and target and never point at themselves", async () => {
    const a = await application(),
      s = await service(),
      p = await apiRecord();
    await rejects(dependency(a, a), "record_check_failed");
    await rejects(
      dependency(a, await team()),
      "relationship_target_type_mismatch",
    );
    await rejects(
      create(
        "dependency",
        {
          name: "Sample",
          dependency_type: "calls",
          environment: "production",
          verification: "unverified",
        },
        { source: a.id },
      ),
      "record_schema_mismatch",
    );
    await rejects(
      create(
        "dependency",
        {
          name: "Sample",
          dependency_type: "calls",
          environment: "production",
          verification: "unverified",
        },
        { source: [a.id, s.id], target: p.id },
      ),
      "relationship_cardinality_conflict|record_schema_mismatch",
    );
    await dependency(s, p, { dependency_type: "consumes" });
    await dependency(p, a, { dependency_type: "requires" });
  });

  await test("verified dependencies record evidence and a non-future date", async () => {
    const a = await application(),
      s = await service();
    const d = await dependency(a, s);
    await update(
      d.id,
      { verification: "verified" },
      422,
      "record_schema_mismatch",
      editor,
    );
    await update(
      d.id,
      {
        verification: "verified",
        evidence: "Sample trace",
        verified_on: day(1),
      },
      422,
      "record_check_failed",
      editor,
    );
    await update(
      d.id,
      {
        verification: "verified",
        evidence: "Sample trace",
        evidence_source: "Sample review",
        verified_on: today,
      },
      200,
      undefined,
      editor,
    );
  });

  await test("lifecycle is descriptive: any correction is allowed but needs an optimistic precondition", async () => {
    const a = await application();
    for (const state of ["retired", "active", "deprecated", "proposed"])
      await update(a.id, { lifecycle: state }, 200, undefined, editor);
    await update(
      a.id,
      { lifecycle: "active" },
      428,
      "status_precondition_required",
      editor,
      false,
    );
    const before = await get(a.id);
    await update(a.id, { description: "Sample stale-making edit" });
    await api(
      `/v1/records/${a.id}`,
      "PUT",
      {
        expected_updated_at: before.updated_at,
        values: [scalar("lifecycle", "active")],
      },
      409,
      "stale_record",
      editor,
    );
    assert.equal((await facts(a.id)).lifecycle, "proposed");
    await update(
      a.id,
      { lifecycle: "obsolete" },
      422,
      "attribute_value_schema_mismatch",
    );
  });

  await test("impact follows incoming dependencies one step at a time across applications, services and APIs", async () => {
    const app = await application(),
      svc = await service(),
      endpoint = await apiRecord({}, { provider: svc.id });
    const d1 = await dependency(app, svc),
      d2 = await dependency(svc, endpoint, { dependency_type: "requires" });
    const onApi = JSON.stringify(
      await incoming(endpoint.id, "dependency", "target"),
    );
    assert.match(onApi, new RegExp(d2.id));
    assert.doesNotMatch(
      onApi,
      new RegExp(d1.id),
      "No automatic transitive closure",
    );
    assert.match(
      JSON.stringify(await incoming(svc.id, "dependency", "target")),
      new RegExp(d1.id),
    );
    const bySource = await search("dependency", {
      filters: [{ field: "environment", operator: "eq", value: "production" }],
    });
    assert.ok(bySource.items.some((e) => e.id === d2.id));
    assert.match(
      JSON.stringify(await incoming(svc.id, "api", "provider")),
      new RegExp(endpoint.id),
    );
  });

  await test("owning teams record accountability only and grant no permissions", async () => {
    const owner = await team();
    const a = await application(
      { ownership_status: "assigned" },
      { owner: owner.id },
    );
    const token = await api(
      "/personal-access-tokens",
      "POST",
      { label: "Catalog reader", permissions: ["records.read"] },
      201,
    );
    try {
      await api(
        `/v1/records/${a.id}`,
        "PUT",
        { values: [scalar("description", "Cannot edit")] },
        403,
        "forbidden",
        { authorization: `Bearer ${token.secret}` },
      );
    } finally {
      await api(
        `/personal-access-tokens/${token.id ?? token.token.id}`,
        "DELETE",
        undefined,
        204,
      );
    }
    assert.match(
      JSON.stringify(await incoming(owner.id, "software-application", "owner")),
      new RegExp(a.id),
    );
  });

  await test("queues and warning findings cover ownership gaps, unknown licenses, stale evidence and retired targets", async () => {
    const orphan = await application();
    await update(orphan.id, { lifecycle: "active" });
    await finding("unowned-applications", orphan.id);
    await finding("unknown-licenses", orphan.id);
    const queue = await search("software-application", {
      filters: [
        { field: "ownership_status", operator: "eq", value: "unassigned" },
      ],
    });
    assert.ok(queue.items.some((e) => e.id === orphan.id));
    const svc = await service();
    const old = await dependency(orphan, svc, {
      verification: "verified",
      evidence: "Sample",
      verified_on: day(-200),
    });
    await finding("stale-dependencies", old.id);
    await update(svc.id, { lifecycle: "retired" });
    await finding("retired-targets", old.id);
    await update(svc.id, { lifecycle: "active" });
    await finding("retired-targets", old.id, "resolved");
    const s2 = await service();
    await update(s2.id, { lifecycle: "active" });
    await finding("unowned-services", s2.id);
    for (const key of [
      "unowned-applications",
      "unverified-dependencies",
      "deprecated-services",
    ])
      assert.ok(
        (
          await api(
            `/saved-views/${mapping(`saved-searches/${key}`).target_id}`,
          )
        ).state.blueprint,
      );
  });
} finally {
  if (editorToken)
    await api(
      `/personal-access-tokens/${editorToken.id ?? editorToken.token.id}`,
      "DELETE",
      undefined,
      204,
    );
}
finish();
