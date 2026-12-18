// Mutates fresh optional MRO fixtures on an explicitly disposable host.
import assert from "node:assert/strict";
import { host } from "./host.mjs";
const {
  plan,
  auth,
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
} = await host("attricat.mro");
console.log(JSON.stringify({ build: (await api("/system/health")).build }));
const member = await api("/auth/session"),
  assigned = `user:${member.user_id}`;
const facts = async (key) => (await get(id(key))).projections.preview.default;
const start = {
  assignee: assigned,
  started_on: "2026-09-29",
  order_state: "in_progress",
};
let usage, inspection, editor, editorToken;
const finding = async (rule, record, state = "open") => {
  await api(
    `/rules/${mapping(`rules/${rule}`).target_id}/run-now`,
    "POST",
    {
      dry_run: false,
      record_id: record,
      idempotency_key: `mro-${rule}-${Date.now()}`,
    },
    202,
  );
  return until(
    `${rule} ${state}`,
    () => api(`/rule-findings?record_id=${record}`),
    (v) =>
      v.some(
        (f) =>
          f.rule_id === mapping(`rules/${rule}`).target_id && f.state === state,
      ),
  );
};
try {
  await test("seven standalone models install self-referencing trees, incoming views and eight safe samples", async () => {
    assert.equal(plan.sample_record_count, 8);
    assert.equal(
      plan.actions.filter(
        (a) => a.resource_kind === "blueprint" && a.action === "create",
      ).length,
      7,
    );
    for (const key of [
      "site",
      "bay",
      "compressor",
      "motor",
      "plan",
      "seal",
      "planned-order",
      "reactive-order",
    ])
      assert.equal((await get(id(key))).is_sample, true);
    assert.equal((await facts("compressor")).operational_state, "active");
    assert.equal((await facts("plan")).plan_state, "draft");
    assert.equal((await facts("planned-order")).order_state, "open");
    const form = await api(`/v1/records/${id("compressor")}`);
    const f = form.values.find(
      (v) => v.kind === "file" && v.attribute_code === "technical_files",
    );
    assert.equal(f.files.length, 1);
    assert.ok(
      JSON.stringify(await api(`/files/${f.files[0].id}`)).includes(
        "text/plain",
      ),
    );
  });
  await test("identifiers normalize case and whitespace; concurrent duplicate registration has one winner", async () => {
    await create(
      "location",
      { location_code: " mro-loc-100 ", name: "Sample duplicate location" },
      {},
      409,
      "unique_key_conflict",
    );
    await create(
      "asset",
      { asset_code: " mro-asset-100 ", name: "Sample duplicate asset" },
      { location: id("bay") },
      409,
      "unique_key_conflict",
    );
    await create(
      "maintenance-plan",
      {
        plan_code: " mro-plan-100 ",
        name: "Sample duplicate plan",
        instructions: "Fictional steps",
      },
      { asset: id("compressor") },
      409,
      "unique_key_conflict",
    );
    await create(
      "work-order",
      {
        order_code: " mro-wo-100 ",
        title: "Sample duplicate order",
        instructions: "Fictional steps",
        due_date: "2026-10-01",
      },
      { asset: id("compressor") },
      409,
      "unique_key_conflict",
    );
    await create(
      "spare-part",
      {
        part_reference: " mro-part-100 ",
        name: "Sample duplicate reference",
        unit: "each",
      },
      {},
      409,
      "unique_key_conflict",
    );
    const suffix = Date.now().toString(36),
      codes = [`MRO RACE ${suffix}`, ` mro   race  ${suffix} `];
    const raced = await Promise.allSettled(
      codes.map((asset_code, n) =>
        create(
          "asset",
          { asset_code, name: `Sample concurrent asset ${n}` },
          { location: id("bay") },
        ),
      ),
    );
    assert.equal(raced.filter((r) => r.status === "fulfilled").length, 1);
    assert.match(
      raced.find((r) => r.status === "rejected").reason.message,
      /unique_key_conflict/,
    );
  });
  await test("physical trees reject self, indirect and concurrent cycles and a second parent", async () => {
    for (const [blueprint, root, child, key] of [
      ["location", "site", "bay", "location_code"],
      ["asset", "compressor", "motor", "asset_code"],
    ]) {
      await update(id(root), {}, 409, "relationship_cycle", auth, true, [
        replace("parent", id(root)),
      ]);
      await update(id(root), {}, 409, "relationship_cycle", auth, true, [
        replace("parent", id(child)),
      ]);
      const suffix = Date.now().toString(36);
      const links = blueprint === "asset" ? { location: id("bay") } : {};
      const a = await create(
          blueprint,
          { [key]: `TREE-A-${suffix}`, name: "Sample tree A" },
          links,
        ),
        b = await create(
          blueprint,
          { [key]: `TREE-B-${suffix}`, name: "Sample tree B" },
          links,
        );
      await update(
        id(child),
        {},
        409,
        "relationship_cardinality_conflict",
        auth,
        true,
        [replace("parent", [a.id, b.id])],
      );
      const raced = await Promise.allSettled(
        [
          [a.id, b.id],
          [b.id, a.id],
        ].map(([source, target]) =>
          update(source, {}, 200, undefined, auth, true, [
            replace("parent", target),
          ]),
        ),
      );
      assert.equal(raced.filter((r) => r.status === "fulfilled").length, 1);
      assert.match(
        raced.find((r) => r.status === "rejected").reason.message,
        /relationship_cycle/,
      );
    }
  });
  await test("required metadata, relationship targets and directly linked assets are enforced", async () => {
    await update(
      id("compressor"),
      { name: "  " },
      422,
      "attribute_value_schema_mismatch",
    );
    await update(
      id("compressor"),
      {},
      422,
      "record_schema_mismatch",
      auth,
      true,
      [replace("location", [])],
    );
    await update(
      id("compressor"),
      {},
      422,
      "relationship_target_type_mismatch",
      auth,
      true,
      [replace("location", id("seal"))],
    );
    await update(
      id("planned-order"),
      {},
      422,
      "record_check_failed",
      auth,
      true,
      [replace("asset", id("motor"))],
    );
    await create(
      "inspection",
      {
        inspection_code: "MRO-INVALID-SCOPE",
        inspection_date: "2026-10-01",
        inspector: assigned,
        outcome: "pass",
        findings: "Fictional observation",
      },
      { asset: id("motor"), work_order: id("planned-order") },
      422,
      "record_check_failed",
    );
  });
  await test("workspace assignments are required at activation and start, without publisher-only permissions", async () => {
    await update(
      id("plan"),
      { plan_state: "active" },
      422,
      "record_schema_mismatch",
    );
    await update(
      id("plan"),
      { responsible: "user:00000000-0000-4000-8000-000000000099" },
      422,
      "attribute_value_schema_mismatch",
    );
    await update(
      id("planned-order"),
      { assignee: "Sample maintenance team" },
      422,
      "attribute_value_schema_mismatch",
    );
    editorToken = await api(
      "/personal-access-tokens",
      "POST",
      {
        label: "MRO ordinary operator",
        permissions: ["records.read", "records.write"],
      },
      201,
    );
    editor = { authorization: `Bearer ${editorToken.secret}` };
    await update(
      id("plan"),
      { responsible: assigned, plan_state: "active" },
      200,
      undefined,
      editor,
    );
    await update(
      id("planned-order"),
      { order_state: "in_progress" },
      422,
      "record_schema_mismatch",
      editor,
    );
  });
  await test("work status edges, 428 and 409 preconditions reject invalid decisions atomically", async () => {
    await update(
      id("planned-order"),
      start,
      428,
      "status_precondition_required",
      editor,
      false,
    );
    await update(
      id("planned-order"),
      {
        ...start,
        order_state: "completed",
        completed_on: "2026-09-30",
        completion_summary: "Fictional completion",
      },
      422,
      "attribute_value_schema_mismatch",
      editor,
    );
    const before = await get(id("planned-order"));
    await update(id("planned-order"), {
      title: "Sample Planned Compressor Service revised",
    });
    await api(
      `/v1/records/${id("planned-order")}`,
      "PUT",
      {
        expected_updated_at: before.updated_at,
        values: [
          scalar("order_state", "in_progress"),
          scalar("assignee", assigned),
          scalar("started_on", "2026-09-29"),
        ],
      },
      409,
      "stale_record",
      editor,
    );
    await update(id("planned-order"), start, 200, undefined, editor);
  });
  await test("part usage records positive quantities and agreeing units, not stock balances", async () => {
    await create(
      "part-usage",
      { quantity: 0, unit: "each", usage_date: "2026-09-29" },
      { work_order: id("planned-order"), spare_part: id("seal") },
      422,
      "attribute_value_schema_mismatch",
    );
    await create(
      "part-usage",
      { quantity: -1, unit: "each", usage_date: "2026-09-29" },
      { work_order: id("planned-order"), spare_part: id("seal") },
      422,
      "attribute_value_schema_mismatch",
    );
    await create(
      "part-usage",
      { quantity: 2, unit: "kg", usage_date: "2026-09-29" },
      { work_order: id("planned-order"), spare_part: id("seal") },
      422,
      "record_check_failed",
    );
    usage = await create(
      "part-usage",
      {
        quantity: 2,
        unit: "each",
        usage_date: "2026-09-29",
        notes: "Fictional seal consumption without inventory reservation",
      },
      { work_order: id("planned-order"), spare_part: id("seal") },
    );
    assert.ok(usage.id);
  });
  await test("completion validates dates and summary; terminal records remain editable operational history", async () => {
    await update(
      id("planned-order"),
      { order_state: "completed" },
      422,
      "record_schema_mismatch",
      editor,
    );
    const invalidDate = await update(
      id("planned-order"),
      {
        order_state: "completed",
        completed_on: "2026-09-28",
        completion_summary: "Fictional work recorded",
      },
      422,
      "record_check_failed",
      editor,
    );
    assert.deepEqual(invalidDate.error.details.violations[0].attributes, [
      "completed_on",
      "started_on",
    ]);
    await update(
      id("planned-order"),
      {
        order_state: "completed",
        completed_on: "2026-09-30",
        completion_summary: "Sample seals replaced and observations recorded",
      },
      200,
      undefined,
      editor,
    );
    await update(
      id("planned-order"),
      { order_state: "in_progress" },
      422,
      "attribute_value_schema_mismatch",
      editor,
    );
    await update(
      id("planned-order"),
      {
        completion_summary:
          "Sample seals replaced and reviewed operational notes corrected",
      },
      200,
      undefined,
      editor,
    );
    assert.deepEqual(
      (await api(`/v1/records/${id("planned-order")}/approvals`)).items,
      [],
    );
  });
  await test("inspection can follow completion and remains an outcome rather than an approval", async () => {
    inspection = await create(
      "inspection",
      {
        inspection_code: "MRO-INSP-100",
        inspection_date: "2026-10-01",
        inspector: assigned,
        outcome: "pass",
        findings: "Sample post-service observation without detected issue",
      },
      {
        asset: id("compressor"),
        work_order: id("planned-order"),
        referenced_parts: id("seal"),
      },
    );
    await create(
      "inspection",
      {
        inspection_code: " mro-insp-100 ",
        inspection_date: "2026-10-01",
        inspector: assigned,
        outcome: "pass",
        findings: "Sample duplicate observation",
      },
      { asset: id("compressor") },
      409,
      "unique_key_conflict",
    );
    await update(inspection.id, {
      outcome: "fail",
      findings: "Sample follow-up observation needs further work",
    });
    await finding("inspection-result", inspection.id);
    await update(inspection.id, {
      outcome: "pass",
      findings: "Sample corrected observation recorded",
    });
    await finding("inspection-result", inspection.id, "resolved");
    const orders = await api("/v1/records/search", "POST", {
      blueprint: { code: code("work-order") },
      relationship_filters: [
        { field: "asset", selected_target_ids: [id("compressor")] },
      ],
    });
    assert.ok(orders.items.some((e) => e.id === id("planned-order")));
    const inspections = await api("/v1/records/search", "POST", {
      blueprint: { code: code("inspection") },
      relationship_filters: [
        { field: "work_order", selected_target_ids: [id("planned-order")] },
      ],
    });
    assert.ok(inspections.items.some((e) => e.id === inspection.id));
    const consumed = await api("/v1/records/search", "POST", {
      blueprint: { code: code("part-usage") },
      relationship_filters: [
        { field: "work_order", selected_target_ids: [id("planned-order")] },
      ],
    });
    assert.ok(consumed.items.some((e) => e.id === usage.id));
  });
  await test("later source changes create live consistency findings without silently rewriting history", async () => {
    await update(id("plan"), {}, 200, undefined, auth, true, [
      replace("asset", id("motor")),
    ]);
    await finding("work-order-plan-asset", id("planned-order"));
    assert.equal((await facts("planned-order")).order_state, "completed");
    await update(
      id("planned-order"),
      { completion_summary: "Cannot save while linked asset disagrees" },
      422,
      "record_check_failed",
    );
    await update(id("plan"), {}, 200, undefined, auth, true, [
      replace("asset", id("compressor")),
    ]);
    await finding("work-order-plan-asset", id("planned-order"), "resolved");
    await update(id("seal"), { unit: "kg" });
    await finding("part-usage-unit", usage.id);
    assert.equal(
      (await get(usage.id)).projections.preview.default.unit,
      "each",
    );
    await update(id("seal"), { unit: "each" });
    await finding("part-usage-unit", usage.id, "resolved");
  });
  await test("overdue work produces findings; cancellation requires a reason and resolves the finding", async () => {
    await finding("work-order-due", id("reactive-order"));
    await update(
      id("reactive-order"),
      { order_state: "cancelled" },
      422,
      "record_schema_mismatch",
      editor,
    );
    await update(
      id("reactive-order"),
      {
        order_state: "cancelled",
        cancellation_reason: "Sample duplicate maintenance request",
      },
      200,
      undefined,
      editor,
    );
    await finding("work-order-due", id("reactive-order"), "resolved");
    await update(
      id("reactive-order"),
      { order_state: "open" },
      422,
      "attribute_value_schema_mismatch",
      editor,
    );
  });
  await test("asset service states and plan retirement use the declared ordinary transition graphs", async () => {
    await update(
      id("compressor"),
      { operational_state: "out_of_service" },
      200,
      undefined,
      editor,
    );
    await update(
      id("compressor"),
      { operational_state: "active" },
      200,
      undefined,
      editor,
    );
    await update(id("plan"), { plan_state: "retired" }, 200, undefined, editor);
    await update(
      id("plan"),
      { plan_state: "active" },
      422,
      "attribute_value_schema_mismatch",
      editor,
    );
    await update(
      id("plan"),
      { instructions: "Sample retired plan notes remain editable" },
      200,
      undefined,
      editor,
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
