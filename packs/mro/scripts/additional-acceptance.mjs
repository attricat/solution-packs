// Independent synthetic probes; safe to repeat only in a disposable workspace.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parse, stringify } from "yaml";
import { host } from "./host.mjs";
const {
  auth,
  id,
  code,
  mapping,
  api,
  scalar,
  relationship,
  get,
  update,
  create,
  replace,
  test,
  until,
  finish,
} = await host("attricat.mro");
console.log(JSON.stringify({ build: (await api("/system/health")).build }));
const member = await api("/auth/session"),
  assigned = `user:${member.user_id}`,
  suffix = Date.now().toString(36);
const reviewerSession = JSON.parse(
  await readFile(process.env.REVIEWER_SESSION_FILE, "utf8"),
);
const reviewer = {
  cookie: `attricat_session=${reviewerSession.session}; attricat_csrf=${reviewerSession.csrf}`,
  "x-attricat-csrf": reviewerSession.csrf,
};
const other = await api(
  "/auth/session",
  "GET",
  undefined,
  200,
  undefined,
  reviewer,
);
const order = async (label, assignee) =>
  create(
    "work-order",
    {
      order_code: `MRO-${label}-${suffix}`,
      title: `Sample ${label} order`,
      instructions: "Fictional validation exercise",
      due_date: "2026-10-01",
      ...(assignee ? { assignee } : {}),
    },
    { asset: id("compressor") },
  );
const mine = async (credential = auth) =>
  api(
    "/v1/records/search",
    "POST",
    {
      blueprint: { code: code("work-order") },
      filters: [{ field: "assignee", operator: "eq", value: "@me" }],
      page: { size: 100 },
    },
    200,
    undefined,
    credential,
  );
const upload = async (
  record,
  attribute,
  expected,
  credential = auth,
  filename = "Sample maintenance note.txt",
) => {
  const body = new FormData();
  body.append(
    "files",
    new Blob(["Fictional maintenance evidence for training only."], {
      type: "text/plain",
    }),
    filename,
  );
  const r = await fetch(
    `${process.env.ATTRICAT_SERVER}/records/${record}/file-attributes/${attribute}/uploads`,
    { method: "POST", headers: credential, body },
  );
  const data = await r.json();
  assert.equal(r.status, expected, JSON.stringify(data));
  return data;
};
await test("user and team assignments resolve @me for each caller and track team membership", async () => {
  const team = await api(
      "/workspace/teams",
      "POST",
      {
        code: `mro_${suffix}`,
        name: "Sample maintenance team",
        member_user_ids: [member.user_id],
      },
      201,
    ),
    ref = `team:${team.id}`;
  const personal = await order("PERSONAL", assigned),
    group = await order("TEAM", ref),
    historic = await order("TEAM-HISTORY", ref);
  assert.ok((await mine()).items.some((e) => e.id === personal.id));
  assert.ok((await mine()).items.some((e) => e.id === group.id));
  assert.ok(!(await mine(reviewer)).items.some((e) => e.id === group.id));
  await api(`/workspace/teams/${team.id}`, "PATCH", {
    member_user_ids: [member.user_id, other.user_id],
  });
  assert.ok((await mine(reviewer)).items.some((e) => e.id === group.id));
  await update(
    personal.id,
    { assignee: "@me" },
    422,
    "attribute_value_schema_mismatch",
  );
  await update(historic.id, { assignee: assigned });
  const history = await api(`/records/${historic.id}/values/history`),
    previous = history.find((v) => v.value === ref);
  assert.ok(previous);
  await api(`/workspace/teams/${team.id}`, "DELETE", undefined, 204);
  assert.ok(
    (await api("/directory")).teams.some((t) => t.id === team.id && t.deleted),
  );
  assert.ok(!(await mine()).items.some((e) => e.id === group.id));
  await update(group.id, {
    title: "Sample old team assignment remains editable",
  });
  assert.equal((await get(group.id)).projections.preview.default.assignee, ref);
  await update(
    personal.id,
    { assignee: ref },
    422,
    "attribute_value_schema_mismatch",
  );
  await api(
    `/records/${historic.id}/values/history/${previous.id}/restore`,
    "POST",
    undefined,
    422,
    "attribute_value_schema_mismatch",
  );
});
await test("hierarchy checks cover raw appends and restoration of an old cyclic edge", async () => {
  for (const [root, child] of [
    ["site", "bay"],
    ["compressor", "motor"],
  ])
    await api(
      `/records/${id(root)}/values`,
      "POST",
      { values: [relationship("parent", id(child))] },
      409,
      "relationship_cycle",
    );
  const a = await create("location", {
      location_code: `MRO-HISTORY-A-${suffix}`,
      name: "Sample history root A",
    }),
    b = await create("location", {
      location_code: `MRO-HISTORY-B-${suffix}`,
      name: "Sample history root B",
    });
  await update(a.id, {}, 200, undefined, auth, true, [replace("parent", b.id)]);
  await update(a.id, {}, 200, undefined, auth, true, [replace("parent", [])]);
  const history = await api(`/records/${a.id}/values/history`),
    old = history.find((v) => v.relationship_target_record_id === b.id);
  assert.ok(old);
  await update(b.id, {}, 200, undefined, auth, true, [replace("parent", a.id)]);
  await api(
    `/records/${a.id}/values/history/${old.id}/restore`,
    "POST",
    undefined,
    409,
    "relationship_cycle",
  );
});
await test("unique identifiers and chronology are revalidated by append and history paths", async () => {
  const a = await create(
    "asset",
    { asset_code: `MRO-HISTORY-ID-${suffix}`, name: "Sample identity history" },
    { location: id("bay") },
  );
  await update(a.id, { asset_code: `MRO-HISTORY-NEW-${suffix}` });
  await create(
    "asset",
    { asset_code: `MRO-HISTORY-ID-${suffix}`, name: "Sample identity reuse" },
    { location: id("bay") },
  );
  const h = await api(`/records/${a.id}/values/history`),
    old = h.find((v) => v.value === `MRO-HISTORY-ID-${suffix}`);
  assert.ok(old);
  await api(
    `/records/${a.id}/values/history/${old.id}/restore`,
    "POST",
    undefined,
    409,
    "unique_key_conflict",
  );
  await api(
    `/records/${a.id}/values`,
    "POST",
    { values: [scalar("asset_code", " mro-asset-100 ")] },
    409,
    "unique_key_conflict",
  );
  const w = await order("DATE-HISTORY");
  await update(w.id, { started_on: "2026-09-01", completed_on: "2026-09-20" });
  await api(
    `/records/${w.id}/values`,
    "POST",
    { values: [scalar("completed_on", "2026-08-31")] },
    422,
    "record_check_failed",
  );
  await update(w.id, { completed_on: "2026-09-30" });
  await update(w.id, { started_on: "2026-09-25" });
  const dates = await api(`/records/${w.id}/values/history`),
    prior = dates.find((v) => v.value === "2026-09-20");
  assert.ok(prior);
  await api(
    `/records/${w.id}/values/history/${prior.id}/restore`,
    "POST",
    undefined,
    422,
    "record_check_failed",
  );
});
await test("default-only physical facts and initial state graphs cannot be bypassed", async () => {
  const c = await api(
    "/contexts",
    "POST",
    { code: `mro_${suffix}`, data: {} },
    201,
  );
  const denied = await api(
    `/v1/records/${id("bay")}`,
    "PUT",
    {
      values: [
        { ...scalar("name", "Sample contextual location"), context_id: c.id },
      ],
    },
    422,
    "invalid_input",
  );
  assert.match(denied.error.message, /only be edited in the default context/);
  await create(
    "work-order",
    {
      order_code: `MRO-SKIP-${suffix}`,
      title: "Sample forbidden direct completion",
      instructions: "Fictional",
      due_date: "2026-10-01",
      assignee: assigned,
      started_on: "2026-09-29",
      completed_on: "2026-09-30",
      completion_summary: "Fictional",
      order_state: "completed",
    },
    { asset: id("compressor") },
    422,
    "attribute_value_schema_mismatch",
  );
  const before = await get(id("planned-order"));
  await api(
    `/records/${before.id}/values`,
    "POST",
    {
      expected_updated_at: before.updated_at,
      values: [scalar("order_state", "open")],
    },
    422,
    "attribute_value_schema_mismatch",
  );
  const history = await api(`/records/${before.id}/values/history`),
    opened = history.find((v) => v.value === "open");
  assert.ok(opened);
  await api(
    `/records/${before.id}/values/history/${opened.id}/restore?expected_updated_at=${encodeURIComponent(before.updated_at)}`,
    "POST",
    undefined,
    422,
    "attribute_value_schema_mismatch",
  );
  assert.equal((await get(before.id)).updated_at, before.updated_at);
});
await test("later work-order asset changes surface on inspections without rewriting them", async () => {
  const w = await order("INSPECTION-SOURCE"),
    i = await create(
      "inspection",
      {
        inspection_code: `MRO-SOURCE-${suffix}`,
        inspection_date: "2026-10-01",
        inspector: assigned,
        outcome: "pass",
        findings: "Sample directly linked observation",
      },
      { asset: id("compressor"), work_order: w.id },
    );
  await update(w.id, {}, 200, undefined, auth, true, [
    replace("asset", id("motor")),
  ]);
  const rule = mapping("rules/inspection-order-asset").target_id;
  await api(
    `/rules/${rule}/run-now`,
    "POST",
    {
      dry_run: false,
      record_id: i.id,
      idempotency_key: `inspection-source-${suffix}`,
    },
    202,
  );
  await until(
    "inspection scope finding",
    () => api(`/rule-findings?record_id=${i.id}`),
    (v) => v.some((f) => f.rule_id === rule && f.state === "open"),
  );
  await update(
    i.id,
    { findings: "Cannot save while asset scope disagrees" },
    422,
    "record_check_failed",
  );
  await update(w.id, {}, 200, undefined, auth, true, [
    replace("asset", id("compressor")),
  ]);
});
await test("a fresh ordinary-operator asset to plan to work to inspection scenario uses no precompleted seed", async () => {
  const token = await api(
      "/personal-access-tokens",
      "POST",
      {
        label: "MRO manual scenario",
        permissions: ["records.read", "records.write"],
      },
      201,
    ),
    credential = { authorization: `Bearer ${token.secret}` };
  const add = (bp, facts, links = {}) =>
    api(
      "/v1/records",
      "POST",
      {
        blueprint: { code: code(bp) },
        values: [
          ...Object.entries(facts).map(([k, v]) => scalar(k, v)),
          ...Object.entries(links).map(([k, v]) => relationship(k, v)),
        ],
      },
      201,
      undefined,
      credential,
    );
  try {
    const a = await add(
      "asset",
      {
        asset_code: `MRO-FLOW-${suffix}`,
        name: "Sample freshly registered maintenance asset",
      },
      { location: id("bay") },
    );
    const p = await add(
      "maintenance-plan",
      {
        plan_code: `MRO-FLOW-${suffix}`,
        name: "Sample fresh maintenance plan",
        instructions: "Inspect the fictional assembly and record the work",
        responsible: assigned,
      },
      { asset: a.id },
    );
    await update(p.id, { plan_state: "active" }, 200, undefined, credential);
    const w = await add(
      "work-order",
      {
        order_code: `MRO-FLOW-${suffix}`,
        title: "Sample fresh manual service",
        instructions: "Record fictional work and evidence",
        due_date: "2026-10-01",
        assignee: assigned,
      },
      { asset: a.id, maintenance_plan: p.id },
    );
    await update(
      w.id,
      { order_state: "in_progress", started_on: "2026-09-29" },
      200,
      undefined,
      credential,
    );
    const u = await add(
      "part-usage",
      { quantity: 2, unit: "each", usage_date: "2026-09-29" },
      { work_order: w.id, spare_part: id("seal") },
    );
    await upload(w.id, "completion_files", 201, credential);
    await update(
      w.id,
      {
        order_state: "completed",
        completed_on: "2026-09-30",
        completion_summary:
          "Sample work completed with a fictional evidence note",
      },
      200,
      undefined,
      credential,
    );
    const i = await add(
      "inspection",
      {
        inspection_code: `MRO-FLOW-${suffix}`,
        inspection_date: "2026-10-01",
        inspector: assigned,
        outcome: "pass",
        findings: "Sample post-completion observation",
      },
      { asset: a.id, work_order: w.id },
    );
    for (const [bp, field, target, expected] of [
      ["work-order", "asset", a.id, w.id],
      ["part-usage", "work_order", w.id, u.id],
      ["inspection", "asset", a.id, i.id],
    ]) {
      const found = await api(
        "/v1/records/search",
        "POST",
        {
          blueprint: { code: code(bp) },
          relationship_filters: [{ field, selected_target_ids: [target] }],
        },
        200,
        undefined,
        credential,
      );
      assert.ok(found.items.some((e) => e.id === expected));
    }
  } finally {
    await api(
      `/personal-access-tokens/${token.id ?? token.token.id}`,
      "DELETE",
      undefined,
      204,
    );
  }
});
await test("the ordinary batch endpoint cannot bypass MRO checks and rolls back earlier operations", async () => {
  const location = await get(id("bay")),
    work = await get(id("planned-order"));
  const rejected = await api(
    "/v1/records/batch",
    "POST",
    {
      operations: [
        {
          op: "update",
          record_id: location.id,
          expected_updated_at: location.updated_at,
          values: [scalar("name", "Sample change that must roll back")],
        },
        {
          op: "update",
          record_id: work.id,
          expected_updated_at: work.updated_at,
          values: [scalar("completed_on", "2026-09-28")],
        },
      ],
    },
    422,
    "record_check_failed",
  );
  assert.equal(rejected.error.details.operation_index, 1);
  assert.equal((await get(location.id)).updated_at, location.updated_at);
  assert.equal((await get(work.id)).updated_at, work.updated_at);
});
await test("a manually created migration fixture must satisfy the MRO target constraints", async () => {
  const original = await api(
      `/blueprints/${mapping("blueprints/work-order").target_id}`,
    ),
    d = parse(original.blueprint.definition);
  d.code = `mro_migration_${suffix}`;
  d.views.detail.children = d.views.detail.children.filter(
    (c) => c.type !== "incoming_relationship_list",
  );
  const completeSchema = d.record_schema,
    relaxed = JSON.parse(completeSchema);
  relaxed["x-attricat-checks"] = relaxed["x-attricat-checks"].filter(
    (c) => c.code !== "completion-after-start",
  );
  d.record_schema = JSON.stringify(relaxed);
  const created = await api(
      "/blueprints",
      "POST",
      { definition: stringify(d) },
      201,
    ),
    bp = created.blueprint;
  await api(`/blueprints/${bp.id}/versions/1/publish`, "POST", {});
  const record = await api(
    "/v1/records",
    "POST",
    {
      blueprint: { code: d.code },
      values: [
        scalar("order_code", `MRO-MIGRATE-${suffix}`),
        scalar("title", "Sample migration constraint probe"),
        scalar("instructions", "Fictional migration probe, not a pack upgrade"),
        scalar("due_date", "2026-10-01"),
        scalar("started_on", "2026-09-30"),
        scalar("completed_on", "2026-09-01"),
        relationship("asset", id("compressor")),
      ],
    },
    201,
  );
  d.record_schema = completeSchema;
  await api(
    `/blueprints/${bp.id}/versions`,
    "POST",
    { definition: stringify(d) },
    201,
  );
  await api(`/blueprints/${bp.id}/versions/2/publish`, "POST", {});
  const before = await get(record.id),
    preview = await api(
      `/v1/records/${record.id}/blueprint-migration/preview`,
      "POST",
      {},
    ),
    route = `/v1/records/${record.id}/blueprint-migration?expected_updated_at=${encodeURIComponent(before.updated_at)}`;
  await api(
    route,
    "POST",
    { migration_id: preview.migration_id, expected_target_version: 2 },
    422,
    "record_check_failed",
  );
  assert.equal((await get(record.id)).updated_at, before.updated_at);
  await api(route, "POST", {
    migration_id: preview.migration_id,
    expected_target_version: 2,
    values: [scalar("completed_on", "2026-09-30")],
  });
  assert.equal((await get(record.id)).blueprint_version, 2);
});
await test("an ordinary operator may add native evidence to completed editable work; unsupported files fail", async () => {
  const token = await api(
      "/personal-access-tokens",
      "POST",
      {
        label: "MRO file operator",
        permissions: ["records.read", "records.write"],
      },
      201,
    ),
    credential = { authorization: `Bearer ${token.secret}` };
  try {
    assert.equal(
      (await get(id("planned-order"))).projections.preview.default.order_state,
      "completed",
    );
    await upload(id("planned-order"), "completion_files", 201, credential);
    const denied = await upload(
      id("planned-order"),
      "completion_files",
      415,
      credential,
      "Sample unsupported.bin",
    );
    assert.equal(denied.error.code, "unsupported_media_type");
  } finally {
    await api(
      `/personal-access-tokens/${token.id ?? token.token.id}`,
      "DELETE",
      undefined,
      204,
    );
  }
});
await test("read-only and no-read callers cannot mutate or disclose related records, files or administration", async () => {
  const form = await api(`/v1/records/${id("compressor")}`),
    file = form.values.find(
      (v) => v.kind === "file" && v.attribute_code === "technical_files",
    ).files[0].id;
  for (const permissions of [["records.read"], ["records.write"]]) {
    const token = await api(
        "/personal-access-tokens",
        "POST",
        { label: "MRO permission probe", permissions },
        201,
      ),
      credential = { authorization: `Bearer ${token.secret}` };
    try {
      await api(
        "/solution-packs/applications",
        "GET",
        undefined,
        403,
        "forbidden",
        credential,
      );
      if (permissions[0] === "records.read") {
        await api(
          `/v1/records/${id("compressor")}`,
          "GET",
          undefined,
          200,
          undefined,
          credential,
        );
        await api(
          `/v1/records/${id("compressor")}`,
          "PUT",
          { values: [scalar("name", "Cannot edit")] },
          403,
          "forbidden",
          credential,
        );
        const download = await fetch(
          `${process.env.ATTRICAT_SERVER}/files/${file}/download`,
          { headers: credential, redirect: "error" },
        );
        assert.equal(download.status, 200);
        assert.match(
          await download.text(),
          /Fictional maintenance training note/,
        );
        assert.equal(
          (await upload(id("compressor"), "technical_files", 403, credential))
            .error.code,
          "forbidden",
        );
      } else {
        await api(
          `/v1/records/${id("compressor")}`,
          "GET",
          undefined,
          403,
          "forbidden",
          credential,
        );
        await api(
          "/v1/records/labels",
          "POST",
          { record_ids: [id("site"), id("motor")] },
          403,
          "forbidden",
          credential,
        );
        await api(
          "/v1/records/search",
          "POST",
          { blueprint: { code: code("asset") } },
          403,
          "forbidden",
          credential,
        );
        await api(
          `/files/${file}`,
          "GET",
          undefined,
          403,
          "forbidden",
          credential,
        );
        await api(
          `/files/${file}/download`,
          "GET",
          undefined,
          403,
          "forbidden",
          credential,
        );
        await api("/directory", "GET", undefined, 403, "forbidden", credential);
      }
    } finally {
      await api(
        `/personal-access-tokens/${token.id ?? token.token.id}`,
        "DELETE",
        undefined,
        204,
      );
    }
  }
});
finish();
