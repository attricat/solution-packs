// Mutates fresh fictional Quality fixtures on an explicitly disposable host.
import assert from "node:assert/strict";
import { fixtures } from "./fixtures.mjs";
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
} = await host("attricat.quality-management");
const h = { code, mapping, api, get, update, create, until };
console.log(JSON.stringify({ build: (await api("/system/health")).build }));
const member = await api("/auth/session"),
  me = `user:${member.user_id}`;
const {
  facts,
  unique,
  today,
  tomorrow,
  scope,
  specFields,
  specification,
  snapshot,
  inspection,
  result,
  nonconformance,
  action,
  closure,
  closeAction,
  finding,
  search,
} = fixtures(h, me);
let editor, editorToken;

try {
  editorToken = await api(
    "/personal-access-tokens",
    "POST",
    {
      label: "Quality ordinary operator",
      permissions: ["records.read", "records.write"],
    },
    201,
  );
  editor = { authorization: `Bearer ${editorToken.secret}` };

  await test("five local models reuse the exact PLM closure and install eight initial-state samples", async () => {
    const created = plan.actions.filter(
      (a) => a.resource_kind === "blueprint" && a.action === "create",
    );
    assert.deepEqual(created.map((a) => a.logical_key).sort(), [
      "blueprints/corrective-action",
      "blueprints/inspection",
      "blueprints/nonconformance",
      "blueprints/specification",
      "blueprints/test-result",
    ]);
    for (const key of [
      "product",
      "product_revision",
      "bom",
      "bom_item",
      "material",
      "supplier",
    ])
      assert.equal(mapping(`blueprints/${key}`).target_code, `plm_${key}`);
    assert.equal(plan.sample_record_count, 8);
    for (const key of [
      "bracket",
      "revision-a",
      "supplier",
      "width",
      "inspection",
      "failed-result",
      "nonconformance",
      "action",
    ])
      assert.equal((await get(id(key))).is_sample, true);
    const width = await facts(id("width"));
    assert.equal(width.specification_state, "draft");
    assert.equal(width.lower_limit, 9.8);
    assert.equal(width.upper_limit, 10.2);
    assert.equal((await facts(id("inspection"))).inspection_state, "planned");
    const failed = await facts(id("failed-result"));
    assert.equal(failed.result_state, "draft");
    assert.equal(failed.outcome, "fail");
    assert.equal(failed.measurement, 10.6);
    assert.equal((await facts(id("nonconformance"))).nc_state, "open");
    const act = await facts(id("action"));
    assert.equal(act.action_state, "open");
    assert.equal(act.responsible, undefined);
  });

  await test("business identities normalize; code/revision pairs and record codes reject duplicates and races", async () => {
    const s = await scope();
    const sc = (await facts(s.spec.id)).specification_code;
    await specification(s.revision.id, {
      specification_code: ` ${sc.toLowerCase()} `,
      revision_label: " a ",
    }).then(
      () => assert.fail("duplicate specification revision accepted"),
      (e) => assert.match(e.message, /unique_key_conflict/),
    );
    const b = await specification(s.revision.id, {
      specification_code: sc,
      revision_label: "B",
    });
    assert.ok(b.id, "a new business revision of the same code is allowed");
    const insp = await inspection(s, false);
    const ic = (await facts(insp.id)).inspection_code;
    await create(
      "inspection",
      {
        inspection_code: `  ${ic.toLowerCase()}`,
        lot_reference: "SAMPLE-LOT-T",
        inspection_date: "2026-10-01",
      },
      {
        product_revision: s.revision.id,
        supplier: s.supplier.id,
        specification: s.spec.id,
      },
      409,
      "unique_key_conflict",
    );
    const codes = [unique("QMS RACE"), ""];
    codes[1] = ` ${codes[0].toLowerCase().replace(" ", "   ")} `;
    const raced = await Promise.allSettled(
      codes.map((result_code) =>
        create(
          "test-result",
          { result_code, measurement: 10, outcome: "pass" },
          { inspection: insp.id, specification: s.spec.id },
        ),
      ),
    );
    assert.equal(raced.filter((r) => r.status === "fulfilled").length, 1);
    assert.match(
      raced.find((r) => r.status === "rejected").reason.message,
      /unique_key_conflict/,
    );
    const nc = await nonconformance(s, insp);
    await create(
      "nonconformance",
      {
        nc_code: (await facts(nc.id)).nc_code.toUpperCase(),
        severity: "minor",
        description: "Sample duplicate",
      },
      {
        inspection: insp.id,
        product_revision: s.revision.id,
        supplier: s.supplier.id,
      },
      409,
      "unique_key_conflict",
    );
    const a = await action(nc);
    await action(nc, {
      action_code: ` ${(await facts(a.id)).action_code} `,
    }).then(
      () => assert.fail("duplicate action accepted"),
      (e) => assert.match(e.message, /unique_key_conflict/),
    );
  });

  await test("specification limits are ordered, bounded and required; activation is permissioned and locks content", async () => {
    const s = await scope();
    await specification(s.revision.id, { lower_limit: 10.3 }).then(
      () => assert.fail("reversed limits accepted"),
      (e) => assert.match(e.message, /record_check_failed/),
    );
    await specification(s.revision.id, { upper_limit: 1e13 }).then(
      () => assert.fail("unbounded limit accepted"),
      (e) => assert.match(e.message, /attribute_value_schema_mismatch/),
    );
    await specification(s.revision.id, { method: "   " }).then(
      () => assert.fail("blank method accepted"),
      (e) => assert.match(e.message, /attribute_value_schema_mismatch/),
    );
    await create(
      "specification",
      specFields(),
      {},
      422,
      "record_schema_mismatch",
    );
    await create(
      "specification",
      specFields(),
      { product_revision: s.supplier.id },
      422,
      "relationship_target_type_mismatch",
    );
    const equal = await specification(s.revision.id, {
      lower_limit: 10,
      upper_limit: 10,
    });
    await create(
      "specification",
      { ...specFields(), specification_state: "active" },
      { product_revision: s.revision.id },
      422,
      "attribute_value_schema_mismatch",
    );
    await update(
      equal.id,
      { specification_state: "active" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(
      equal.id,
      { title: "Sample draft width edited" },
      200,
      undefined,
      editor,
    );
    await update(equal.id, { specification_state: "active" });
    await update(equal.id, { upper_limit: 10.1 }, 409, "record_locked");
    await update(
      equal.id,
      { specification_state: "draft" },
      422,
      "attribute_value_schema_mismatch",
    );
    await update(
      equal.id,
      { specification_state: "superseded" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(equal.id, { specification_state: "superseded" });
    await update(equal.id, { title: "Changed" }, 409, "record_locked");
    await update(
      equal.id,
      { specification_state: "active" },
      422,
      "attribute_value_schema_mismatch",
    );
  });

  await test("inspection scope matches its specification; start needs an inspector and Active specification", async () => {
    const s = await scope();
    const other = await create(
      "product_revision",
      { name: "Sample other revision", revision_code: "B", currency: "EUR" },
      { product: s.product.id },
    );
    await create(
      "inspection",
      {
        inspection_code: unique("QMS-T-INSP"),
        lot_reference: "SAMPLE-LOT-T",
        inspection_date: "2026-10-01",
      },
      {
        product_revision: other.id,
        supplier: s.supplier.id,
        specification: s.spec.id,
      },
      422,
      "record_check_failed",
    );
    const draft = await specification(s.revision.id);
    const insp = await create(
      "inspection",
      {
        inspection_code: unique("QMS-T-INSP"),
        lot_reference: "SAMPLE-LOT-T",
        inspection_date: "2026-10-01",
      },
      {
        product_revision: s.revision.id,
        supplier: s.supplier.id,
        specification: draft.id,
      },
    );
    await update(
      insp.id,
      { inspection_state: "in_progress" },
      422,
      "record_schema_mismatch",
      editor,
    );
    await update(
      insp.id,
      { inspector: "Sample inspection team" },
      422,
      "attribute_value_schema_mismatch",
    );
    await update(
      insp.id,
      { inspector: "user:00000000-0000-4000-8000-000000000099" },
      422,
      "attribute_value_schema_mismatch",
    );
    await update(
      insp.id,
      { inspector: me, inspection_state: "in_progress" },
      422,
      "transition_conditions_unmet",
      editor,
    );
    await update(
      insp.id,
      { inspection_state: "completed" },
      422,
      "attribute_value_schema_mismatch",
    );
    await update(insp.id, {}, 200, undefined, auth, true, [
      replace("specification", s.spec.id),
    ]);
    await update(
      insp.id,
      { inspector: me, inspection_state: "in_progress" },
      200,
      undefined,
      editor,
    );
    await update(
      insp.id,
      { lot_reference: "SAMPLE-LOT-X" },
      409,
      "record_locked",
      editor,
    );
    await update(
      insp.id,
      { inspection_date: "2026-10-02" },
      409,
      "record_locked",
      editor,
    );
    await update(insp.id, {}, 409, "record_locked", editor, true, [
      replace("specification", draft.id),
    ]);
  });

  await test("results copy the exact specification snapshot; outcomes agree with inclusive limits", async () => {
    const s = await scope();
    const insp = await inspection(s);
    const snap = await snapshot(s.spec.id);
    const draft = await create(
      "test-result",
      { result_code: unique("QMS-T-RES"), measurement: 10.2, outcome: "pass" },
      { inspection: insp.id, specification: s.spec.id },
    );
    for (const [field, wrong] of [
      ["snapshot_code", `${snap.snapshot_code} `],
      ["snapshot_revision", "a"],
      ["snapshot_method", "Caliper"],
      ["snapshot_unit", "MM"],
      ["snapshot_lower", 9.81],
      ["snapshot_upper", 10.19],
    ])
      await update(
        draft.id,
        { ...snap, [field]: wrong },
        422,
        "record_check_failed",
      );
    await update(
      draft.id,
      { result_state: "recorded" },
      422,
      "record_schema_mismatch",
      editor,
    );
    await update(draft.id, snap, 200, undefined, editor);
    await update(
      draft.id,
      { result_state: "recorded" },
      422,
      "record_schema_mismatch",
      editor,
    );
    await update(
      draft.id,
      { evidence: "Sample boundary reading", result_state: "recorded" },
      200,
      undefined,
      editor,
    );
    await update(draft.id, { measurement: 10.1 }, 409, "record_locked", editor);
    for (const [measurement, outcome] of [
      [10.2, "fail"],
      [9.8, "fail"],
      [10.21, "pass"],
      [9.79, "pass"],
    ])
      await create(
        "test-result",
        { result_code: unique("QMS-T-RES"), measurement, outcome, ...snap },
        { inspection: insp.id, specification: s.spec.id },
        422,
        "record_check_failed",
      );
    await create(
      "test-result",
      {
        result_code: unique("QMS-T-RES"),
        measurement: 9.8,
        outcome: "pass",
        ...snap,
      },
      { inspection: insp.id, specification: s.spec.id },
    );
    await create(
      "test-result",
      {
        result_code: unique("QMS-T-RES"),
        measurement: 10.21,
        outcome: "fail",
        ...snap,
      },
      { inspection: insp.id, specification: s.spec.id },
    );
    const inconclusive = await create(
      "test-result",
      {
        result_code: unique("QMS-T-RES"),
        outcome: "inconclusive",
        evidence: "Sample gauge unavailable",
        ...snap,
      },
      { inspection: insp.id, specification: s.spec.id },
    );
    await update(
      inconclusive.id,
      { result_state: "recorded" },
      422,
      "record_schema_mismatch",
    );
    await update(inconclusive.id, {
      inconclusive_reason: "Sample gauge outside calibration window",
      result_state: "recorded",
    });
    const pending = await create(
      "test-result",
      {
        result_code: unique("QMS-T-RES"),
        outcome: "pass",
        evidence: "Sample",
        ...snap,
      },
      { inspection: insp.id, specification: s.spec.id },
    );
    await update(
      pending.id,
      { result_state: "recorded" },
      422,
      "record_schema_mismatch",
    );
    const otherSpec = await specification(s.revision.id);
    await create(
      "test-result",
      { result_code: unique("QMS-T-RES"), measurement: 10, outcome: "pass" },
      { inspection: insp.id, specification: otherSpec.id },
      422,
      "record_check_failed",
    );
    await create(
      "test-result",
      {
        result_code: unique("QMS-T-RES"),
        measurement: 10,
        outcome: "pass",
        result_state: "recorded",
      },
      { inspection: insp.id, specification: s.spec.id },
      422,
      "attribute_value_schema_mismatch",
    );
  });

  await test("completion needs recorded results, ordered dates and notes; only publishers complete or correct", async () => {
    const s = await scope();
    const insp = await inspection(s);
    const done = {
      completed_on: "2026-10-02",
      review_notes: "Sample review complete",
    };
    await update(
      insp.id,
      { ...done, inspection_state: "completed" },
      422,
      "transition_conditions_unmet",
    );
    const r = await result(s, insp, {}, false);
    await update(
      insp.id,
      { ...done, inspection_state: "completed" },
      422,
      "transition_conditions_unmet",
    );
    await update(r.id, {
      ...(await snapshot(s.spec.id)),
      evidence: "Sample caliper reading",
      result_state: "recorded",
    });
    await update(
      insp.id,
      { inspection_state: "completed" },
      422,
      "record_schema_mismatch",
    );
    await update(
      insp.id,
      { ...done, completed_on: "2026-09-30", inspection_state: "completed" },
      422,
      "record_check_failed",
    );
    await update(
      insp.id,
      { ...done, inspection_state: "completed" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(insp.id, { ...done, inspection_state: "completed" });
    await update(insp.id, { review_notes: "Changed" }, 409, "record_locked");
    await create(
      "test-result",
      { result_code: unique("QMS-T-RES"), measurement: 10, outcome: "pass" },
      { inspection: insp.id, specification: s.spec.id },
      422,
      "record_check_failed",
    );
    await update(
      insp.id,
      { inspection_state: "in_progress" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(insp.id, { inspection_state: "in_progress" });
    await update(
      insp.id,
      { review_notes: "Sample corrected review" },
      200,
      undefined,
      editor,
    );
    await update(
      insp.id,
      { inspection_state: "planned" },
      422,
      "transition_conditions_unmet",
    );
    await update(
      r.id,
      { result_state: "draft" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(r.id, { result_state: "draft" });
    await update(insp.id, { inspection_state: "planned" });
    await update(
      insp.id,
      { lot_reference: "SAMPLE-LOT-REPLANNED" },
      200,
      undefined,
      editor,
    );
  });

  await test("nonconformances keep inspection scope and accept only recorded failures from that inspection", async () => {
    const s = await scope();
    const insp = await inspection(s);
    const other = await inspection(s);
    const failed = await result(s, insp);
    const passed = await result(s, insp, { measurement: 10, outcome: "pass" });
    const foreign = await result(s, other);
    const otherSupplier = await create("supplier", {
      supplier_code: unique("QMS-T-SUP"),
      name: "Sample other supplier",
    });
    await create(
      "nonconformance",
      { nc_code: unique("QMS-T-NC"), severity: "major", description: "Sample" },
      {
        inspection: insp.id,
        product_revision: s.revision.id,
        supplier: otherSupplier.id,
      },
      422,
      "record_check_failed",
    );
    await create(
      "nonconformance",
      {
        nc_code: unique("QMS-T-NC"),
        severity: "severe",
        description: "Sample",
      },
      {
        inspection: insp.id,
        product_revision: s.revision.id,
        supplier: s.supplier.id,
      },
      422,
      "attribute_value_schema_mismatch",
    );
    const nc = await nonconformance(s, insp);
    for (const wrong of [passed.id, foreign.id])
      await update(nc.id, {}, 422, "record_check_failed", auth, true, [
        replace("failed_results", [failed.id, wrong]),
      ]);
    await update(
      nc.id,
      { nc_state: "under_review" },
      422,
      "record_schema_mismatch",
      editor,
    );
    await update(nc.id, { reviewer: me }, 200, undefined, editor, true, [
      replace("failed_results", failed.id),
    ]);
    const draftFailure = await result(s, insp, {}, false);
    await update(nc.id, {}, 200, undefined, editor, true, [
      replace("failed_results", [failed.id, draftFailure.id]),
    ]);
    // The reviewed-failures record check rejects before the transition condition.
    await update(
      nc.id,
      { nc_state: "under_review" },
      422,
      "record_check_failed",
      editor,
    );
    await update(nc.id, {}, 200, undefined, editor, true, [
      replace("failed_results", failed.id),
    ]);
    await update(nc.id, { nc_state: "under_review" }, 200, undefined, editor);
    await update(
      failed.id,
      { result_state: "draft" },
      422,
      "transition_conditions_unmet",
    );
    await update(
      nc.id,
      { nc_state: "open" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(nc.id, { nc_state: "open" });
    await update(failed.id, { result_state: "draft" });
  });

  await test("corrective actions require real responsibility, review evidence and a non-future closure date", async () => {
    const s = await scope();
    const insp = await inspection(s);
    const failed = await result(s, insp);
    const nc = await nonconformance(s, insp, [failed.id]);
    await action(nc, { due_date: "2026-09-30" }).then(
      () => assert.fail("due before opening accepted"),
      (e) => assert.match(e.message, /record_check_failed/),
    );
    const a = await action(nc);
    await update(
      a.id,
      { action_state: "in_progress" },
      422,
      "record_schema_mismatch",
      editor,
    );
    await update(
      a.id,
      { responsible: "Sample quality team" },
      422,
      "attribute_value_schema_mismatch",
      editor,
    );
    await update(
      a.id,
      { action_state: "closed" },
      422,
      "attribute_value_schema_mismatch",
    );
    await update(
      a.id,
      { responsible: me, action_state: "in_progress" },
      200,
      undefined,
      editor,
    );
    await update(
      a.id,
      { action_state: "ready_for_review" },
      422,
      "record_schema_mismatch",
      editor,
    );
    const { reviewer, ...noReviewer } = closure;
    await update(
      a.id,
      { ...noReviewer, action_state: "ready_for_review" },
      422,
      "record_schema_mismatch",
      editor,
    );
    await update(
      a.id,
      { ...closure, action_state: "ready_for_review" },
      200,
      undefined,
      editor,
    );
    await update(
      a.id,
      { action_state: "closed" },
      422,
      "record_schema_mismatch",
    );
    await update(
      a.id,
      { closed_on: "2026-09-30", action_state: "closed" },
      422,
      "record_check_failed",
    );
    await update(
      a.id,
      { closed_on: tomorrow, action_state: "closed" },
      422,
      "transition_conditions_unmet",
    );
    await update(
      a.id,
      { closed_on: today, action_state: "closed" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(
      a.id,
      { action_state: "in_progress" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(a.id, { action_state: "in_progress" });
    await update(
      a.id,
      { root_cause: "Sample refined root cause" },
      200,
      undefined,
      editor,
    );
    await update(
      a.id,
      { action_state: "ready_for_review" },
      200,
      undefined,
      editor,
    );
    await update(a.id, { closed_on: today, action_state: "closed" });
    await update(a.id, { closure_evidence: "Changed" }, 409, "record_locked");
    await update(
      a.id,
      { action_state: "in_progress" },
      403,
      "status_transition_forbidden",
      editor,
    );
  });

  await test("resolution is gated by closed actions; resolved records lock and correction reopens in order", async () => {
    const s = await scope();
    const insp = await inspection(s);
    const failed = await result(s, insp);
    const nc = await nonconformance(s, insp, [failed.id]);
    await update(nc.id, { reviewer: me, nc_state: "under_review" });
    const a = await action(nc);
    const resolve = {
      disposition: "Sample rework",
      review_notes: "Sample review complete",
      nc_state: "resolved",
    };
    await update(
      nc.id,
      { nc_state: "resolved" },
      422,
      "record_schema_mismatch",
    );
    await update(nc.id, resolve, 422, "transition_conditions_unmet");
    await closeAction(a);
    await update(nc.id, resolve, 403, "status_transition_forbidden", editor);
    await update(nc.id, resolve);
    await update(nc.id, { disposition: "Changed" }, 409, "record_locked");
    await action(nc).then(
      () => assert.fail("action added to resolved nonconformance"),
      (e) => assert.match(e.message, /record_check_failed/),
    );
    await update(
      a.id,
      { action_state: "in_progress" },
      422,
      "record_check_failed",
    );
    await update(
      nc.id,
      { nc_state: "open" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(nc.id, { nc_state: "open" });
    await update(a.id, { action_state: "in_progress" });
    await update(
      nc.id,
      { description: "Sample corrected description" },
      200,
      undefined,
      editor,
    );
  });

  await test("status changes require optimistic preconditions; stale or skipped decisions are atomic rejections", async () => {
    const s = await scope();
    const insp = await inspection(s, false);
    await update(
      insp.id,
      { inspector: me, inspection_state: "in_progress" },
      428,
      "status_precondition_required",
      editor,
      false,
    );
    const before = await get(insp.id);
    await update(insp.id, { lot_reference: "SAMPLE-LOT-STALE" });
    await api(
      `/v1/records/${insp.id}`,
      "PUT",
      {
        expected_updated_at: before.updated_at,
        values: [
          scalar("inspector", me),
          scalar("inspection_state", "in_progress"),
        ],
      },
      409,
      "stale_record",
      editor,
    );
    assert.equal((await facts(insp.id)).inspection_state, "planned");
    assert.equal((await facts(insp.id)).inspector, undefined);
    const current = await get(insp.id);
    await api(
      `/v1/records/${insp.id}`,
      "PUT",
      {
        expected_updated_at: current.updated_at,
        values: [],
        remove_values: [
          { attribute_code: "inspection_state", context_id: null },
        ],
      },
      422,
    );
    await update(
      insp.id,
      { inspector: me, inspection_state: "in_progress" },
      200,
      undefined,
      editor,
    );
  });

  await test("the full operator scenario runs through separate saves with incoming traceability", async () => {
    const s = await scope();
    const insp = await inspection(s);
    const failed = await result(s, insp);
    const passed = await result(s, insp, {
      measurement: 10.05,
      outcome: "pass",
    });
    await update(insp.id, {
      completed_on: "2026-10-02",
      review_notes: "Sample: one of two characteristics failed",
      inspection_state: "completed",
    });
    const nc = await nonconformance(s, insp, [failed.id]);
    await update(
      nc.id,
      { reviewer: me, nc_state: "under_review" },
      200,
      undefined,
      editor,
    );
    const a = await action(nc);
    await closeAction(a);
    await update(nc.id, {
      disposition: "Sample rework and re-inspect",
      review_notes: "Sample containment verified",
      nc_state: "resolved",
    });
    const results = await search("test-result", {
      relationship_filters: [
        { field: "inspection", selected_target_ids: [insp.id] },
      ],
    });
    assert.deepEqual(
      results.items.map((e) => e.id).sort(),
      [failed.id, passed.id].sort(),
    );
    const ncs = await search("nonconformance", {
      relationship_filters: [
        { field: "failed_results", selected_target_ids: [failed.id] },
      ],
    });
    assert.deepEqual(
      ncs.items.map((e) => e.id),
      [nc.id],
    );
    const actions = await search("corrective-action", {
      relationship_filters: [
        { field: "nonconformance", selected_target_ids: [nc.id] },
      ],
    });
    assert.deepEqual(
      actions.items.map((e) => e.id),
      [a.id],
    );
    assert.deepEqual((await api(`/v1/records/${nc.id}/approvals`)).items, []);
    await update(s.spec.id, { specification_state: "superseded" });
    assert.equal((await facts(failed.id)).snapshot_upper, 10.2);
    assert.equal((await facts(insp.id)).inspection_state, "completed");
  });

  await test("presence and current-member queues find unassigned and assigned corrective actions", async () => {
    const s = await scope();
    const insp = await inspection(s);
    const nc = await nonconformance(s, insp, [(await result(s, insp)).id]);
    const open = await action(nc);
    const mine = await action(nc, { title: "Sample assigned adjustment" });
    await update(mine.id, { responsible: me });
    const missing = await search("corrective-action", {
      filters: [{ field: "responsible", operator: "is_set", value: false }],
    });
    assert.ok(missing.items.some((e) => e.id === open.id));
    assert.ok(!missing.items.some((e) => e.id === mine.id));
    const present = await search("corrective-action", {
      filters: [{ field: "responsible", operator: "is_set", value: true }],
    });
    assert.ok(present.items.some((e) => e.id === mine.id));
    const current = await search("corrective-action", {
      filters: [{ field: "responsible", operator: "eq", value: "@me" }],
    });
    assert.ok(current.items.some((e) => e.id === mine.id));
    assert.ok(!current.items.some((e) => e.id === open.id));
    await search("corrective-action", {
      filters: [{ field: "responsible", operator: "is_set", value: "false" }],
    }).then(
      () => assert.fail("non-boolean presence accepted"),
      (e) => assert.match(e.message, /422|400/),
    );
    const saved = await api(
      `/saved-views/${mapping("saved-searches/unassigned-actions").target_id}`,
    );
    assert.equal(saved.state.blueprint, code("corrective-action"));
    assert.deepEqual(saved.state.attributeFilters, [
      { field: "responsible", operator: "is_set", value: false },
    ]);
  });

  await test("warning rules report overdue, scope and evidence findings without changing records", async () => {
    const s = await scope();
    const insp = await inspection(s);
    const failed = await result(s, insp);
    const nc = await nonconformance(s, insp, [failed.id]);
    const late = await action(nc, {
      opened_on: "2026-01-01",
      due_date: "2026-01-02",
    });
    await finding("overdue-actions", late.id);
    assert.equal((await facts(late.id)).action_state, "open");
    await closeAction(late);
    await finding("overdue-actions", late.id, "resolved");
    await finding("failed-results", failed.id);
    assert.equal((await facts(failed.id)).result_state, "recorded");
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
