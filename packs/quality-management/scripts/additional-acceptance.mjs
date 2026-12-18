// Independent synthetic probes; safe to repeat only in a disposable workspace.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parse, stringify } from "yaml";
import { fixtures } from "./fixtures.mjs";
import { host } from "./host.mjs";
const {
  auth,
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
} = await host("attricat.quality-management");
const h = { code, mapping, api, get, update, create, until };
console.log(JSON.stringify({ build: (await api("/system/health")).build }));
const member = await api("/auth/session"),
  me = `user:${member.user_id}`,
  suffix = Date.now().toString(36);
const {
  facts,
  unique,
  today,
  scope,
  specification,
  snapshot,
  inspection,
  result,
  nonconformance,
  action,
  closure,
  finding,
  search,
} = fixtures(h, me);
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
const mine = (credential = auth) =>
  api(
    "/v1/records/search",
    "POST",
    {
      blueprint: { code: code("corrective-action") },
      filters: [{ field: "responsible", operator: "eq", value: "@me" }],
      page: { size: 100 },
    },
    200,
    undefined,
    credential,
  );
const history = (record) => api(`/records/${record}/values/history`);
const restore = (record, entry, expected, error, before, credential = auth) =>
  api(
    `/records/${record}/values/history/${entry}/restore${
      before
        ? `?expected_updated_at=${encodeURIComponent(before.updated_at)}`
        : ""
    }`,
    "POST",
    undefined,
    expected,
    error,
    credential,
  );
async function openAction() {
  const s = await scope();
  const insp = await inspection(s);
  const nc = await nonconformance(s, insp, [(await result(s, insp)).id]);
  return { s, insp, nc, a: await action(nc) };
}

await test("user and team responsibility resolve @me per caller, follow membership and keep deleted labels", async () => {
  const team = await api(
      "/workspace/teams",
      "POST",
      {
        code: `quality_${suffix}`,
        name: "Sample quality team",
        member_user_ids: [member.user_id],
      },
      201,
    ),
    ref = `team:${team.id}`;
  const { nc } = await openAction();
  const personal = await action(nc, { responsible: me }),
    group = await action(nc, { responsible: ref }),
    fresh = await action(nc);
  assert.ok((await mine()).items.some((e) => e.id === personal.id));
  assert.ok((await mine()).items.some((e) => e.id === group.id));
  assert.ok(!(await mine(reviewer)).items.some((e) => e.id === group.id));
  await api(`/workspace/teams/${team.id}`, "PATCH", {
    member_user_ids: [member.user_id, other.user_id],
  });
  assert.ok((await mine(reviewer)).items.some((e) => e.id === group.id));
  assert.ok(!(await mine(reviewer)).items.some((e) => e.id === personal.id));
  await update(
    fresh.id,
    { responsible: "@me" },
    422,
    "attribute_value_schema_mismatch",
  );
  await api(`/workspace/teams/${team.id}`, "DELETE", undefined, 204);
  assert.ok(
    (await api("/directory")).teams.some((t) => t.id === team.id && t.deleted),
  );
  assert.ok(!(await mine()).items.some((e) => e.id === group.id));
  await update(group.id, {
    title: "Sample old team assignment stays editable",
  });
  assert.equal((await facts(group.id)).responsible, ref);
  await update(
    fresh.id,
    { responsible: ref },
    422,
    "attribute_value_schema_mismatch",
  );
});

await test("a second publisher may close an action naming someone else: reviewers route work, not authorize it", async () => {
  const { a } = await openAction();
  await update(a.id, { responsible: me, action_state: "in_progress" });
  await update(a.id, { ...closure, action_state: "ready_for_review" });
  assert.equal((await facts(a.id)).reviewer, me);
  await update(
    a.id,
    { closed_on: today, action_state: "closed" },
    200,
    undefined,
    reviewer,
  );
  assert.equal((await facts(a.id)).action_state, "closed");
  assert.deepEqual((await api(`/v1/records/${a.id}/approvals`)).items, []);
});

await test("locks also stop appends, batches, history restoration and deletion of fixed records", async () => {
  const s = await scope();
  const spec = s.spec.id;
  const draft = await specification(s.revision.id);
  await update(draft.id, { title: "Sample earlier draft title" });
  await update(draft.id, { title: "Sample later draft title" });
  const earlier = (await history(draft.id)).find(
    (v) => v.value === "Sample earlier draft title",
  );
  assert.ok(earlier);
  await update(draft.id, { specification_state: "active" });
  await api(
    `/records/${draft.id}/values`,
    "POST",
    { values: [scalar("title", "Sample appended title")] },
    409,
    "record_locked",
  );
  await restore(draft.id, earlier.id, 409, "record_locked");
  const before = await get(spec);
  await api(
    "/v1/records/batch",
    "POST",
    {
      operations: [
        {
          op: "update",
          record_id: spec,
          expected_updated_at: before.updated_at,
          values: [scalar("upper_limit", 10.5)],
        },
      ],
    },
    409,
    "record_locked",
  );
  await api(`/records/${spec}`, "DELETE", undefined, 409, "record_locked");
  assert.equal((await get(spec)).updated_at, before.updated_at);
  const insp = await inspection(s);
  const recorded = await result(s, insp);
  await api(
    `/records/${recorded.id}/values`,
    "POST",
    { values: [scalar("measurement", 10.1)] },
    409,
    "record_locked",
  );
  await api(
    `/records/${recorded.id}`,
    "DELETE",
    undefined,
    409,
    "record_locked",
  );
  assert.equal((await facts(recorded.id)).measurement, 10.6);
});

await test("identities and chronology are revalidated on append and history restoration", async () => {
  const s = await scope();
  const draft = await specification(s.revision.id);
  const original = (await facts(draft.id)).specification_code;
  await update(draft.id, { specification_code: unique("QMS-T-RENAMED") });
  await specification(s.revision.id, { specification_code: original });
  const old = (await history(draft.id)).find((v) => v.value === original);
  assert.ok(old);
  await restore(draft.id, old.id, 409, "unique_key_conflict");
  const insp = await inspection(s);
  const one = await result(s, insp, {}, false);
  const two = await result(s, insp, {}, false);
  await api(
    `/records/${two.id}/values`,
    "POST",
    {
      values: [
        scalar(
          "result_code",
          ` ${(await facts(one.id)).result_code.toLowerCase()} `,
        ),
      ],
    },
    409,
    "unique_key_conflict",
  );
  const nc = await nonconformance(s, insp, [(await result(s, insp)).id]);
  const a = await action(nc, {
    opened_on: "2026-09-20",
    due_date: "2026-09-25",
  });
  await api(
    `/records/${a.id}/values`,
    "POST",
    { values: [scalar("due_date", "2026-09-19")] },
    422,
    "record_check_failed",
  );
  await update(a.id, { due_date: "2026-10-30" });
  await update(a.id, { opened_on: "2026-09-28" });
  const prior = (await history(a.id)).find((v) => v.value === "2026-09-25");
  assert.ok(prior);
  await restore(a.id, prior.id, 422, "record_check_failed");
});

await test("operational facts are default-context only and status graphs cannot be skipped or rewound", async () => {
  const s = await scope();
  const c = await api(
    "/contexts",
    "POST",
    { code: `quality_${suffix}`, data: {} },
    201,
  );
  const draft = await specification(s.revision.id);
  const denied = await api(
    `/v1/records/${draft.id}`,
    "PUT",
    {
      values: [
        { ...scalar("title", "Sample contextual title"), context_id: c.id },
      ],
    },
    422,
    "invalid_input",
  );
  assert.match(denied.error.message, /only be edited in the default context/);
  await api(
    `/records/${draft.id}/values`,
    "POST",
    {
      expected_updated_at: (await get(draft.id)).updated_at,
      values: [scalar("specification_state", "superseded")],
    },
    422,
    "attribute_value_schema_mismatch",
  );
  // History restoration follows the same status graph and edge permissions.
  await update(draft.id, { specification_state: "active" });
  const drafted = (await history(draft.id)).find((v) => v.value === "draft");
  assert.ok(drafted);
  const fixed = await get(draft.id);
  await restore(
    draft.id,
    drafted.id,
    422,
    "attribute_value_schema_mismatch",
    fixed,
  );
  assert.equal((await get(draft.id)).updated_at, fixed.updated_at);
  const insp = await inspection(s, false);
  await update(insp.id, { inspector: me, inspection_state: "in_progress" });
  const planned = (await history(insp.id)).find((v) => v.value === "planned");
  assert.ok(planned);
  const token = await api(
    "/personal-access-tokens",
    "POST",
    {
      label: "Quality restore operator",
      permissions: ["records.read", "records.write"],
    },
    201,
  );
  try {
    const before = await get(insp.id);
    await restore(
      insp.id,
      planned.id,
      403,
      "status_transition_forbidden",
      before,
      { authorization: `Bearer ${token.secret}` },
    );
    assert.equal((await get(insp.id)).updated_at, before.updated_at);
  } finally {
    await api(
      `/personal-access-tokens/${token.id ?? token.token.id}`,
      "DELETE",
      undefined,
      204,
    );
  }
  // A publisher restoring Planned performs the declared, condition-checked replan edge.
  await restore(insp.id, planned.id, 201, undefined, await get(insp.id));
  assert.equal((await facts(insp.id)).inspection_state, "planned");
});

await test("the ordinary batch endpoint cannot bypass Quality checks and rolls back earlier operations", async () => {
  const s = await scope();
  const insp = await inspection(s);
  const draft = await specification(s.revision.id);
  const r = await result(s, insp, { measurement: 10, outcome: "pass" }, false);
  const spec = await get(draft.id),
    res = await get(r.id);
  const rejected = await api(
    "/v1/records/batch",
    "POST",
    {
      operations: [
        {
          op: "update",
          record_id: spec.id,
          expected_updated_at: spec.updated_at,
          values: [scalar("title", "Sample change that must roll back")],
        },
        {
          op: "update",
          record_id: res.id,
          expected_updated_at: res.updated_at,
          values: [
            ...Object.entries(await snapshot(s.spec.id)).map(([k, v]) =>
              scalar(k, v),
            ),
            scalar("outcome", "fail"),
          ],
        },
      ],
    },
    422,
    "record_check_failed",
  );
  assert.equal(rejected.error.details.operation_index, 1);
  assert.equal((await get(spec.id)).updated_at, spec.updated_at);
  assert.equal((await get(res.id)).updated_at, res.updated_at);
});

await test("a manually created migration fixture must satisfy the Quality outcome constraints", async () => {
  const s = await scope();
  const insp = await inspection(s);
  const original = await api(
      `/blueprints/${mapping("blueprints/test-result").target_id}`,
    ),
    d = parse(original.blueprint.definition);
  d.code = `quality_migration_${suffix}`;
  for (const view of Object.values(d.views ?? {}))
    if (view.children)
      view.children = view.children.filter(
        (c) => c.type !== "incoming_relationship_list",
      );
  const completeSchema = d.record_schema,
    relaxed = JSON.parse(completeSchema);
  relaxed["x-attricat-checks"] = relaxed["x-attricat-checks"].filter(
    (c) => c.code !== "consistent-fail",
  );
  d.record_schema = JSON.stringify(relaxed);
  const bp = (
    await api("/blueprints", "POST", { definition: stringify(d) }, 201)
  ).blueprint;
  await api(`/blueprints/${bp.id}/versions/1/publish`, "POST", {});
  const snap = await snapshot(s.spec.id);
  const record = await api(
    "/v1/records",
    "POST",
    {
      blueprint: { code: d.code },
      values: [
        scalar("result_code", unique("QMS-T-MIGRATE")),
        scalar("measurement", 10),
        scalar("outcome", "fail"),
        ...Object.entries(snap).map(([k, v]) => scalar(k, v)),
        relationship("inspection", insp.id),
        relationship("specification", s.spec.id),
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
    values: [scalar("outcome", "pass")],
  });
  assert.equal((await get(record.id)).blueprint_version, 2);
});

await test("later Draft specification edits surface as findings without rewriting inspections or results", async () => {
  const s = await scope();
  const draft = await specification(s.revision.id);
  const insp = await create(
    "inspection",
    {
      inspection_code: unique("QMS-T-INSP"),
      lot_reference: "SAMPLE-LOT-DRIFT",
      inspection_date: "2026-10-01",
    },
    {
      product_revision: s.revision.id,
      supplier: s.supplier.id,
      specification: draft.id,
    },
  );
  const r = await create(
    "test-result",
    {
      result_code: unique("QMS-T-RES"),
      measurement: 10,
      outcome: "pass",
      ...(await snapshot(draft.id)),
    },
    { inspection: insp.id, specification: draft.id },
  );
  await update(draft.id, { upper_limit: 10.4 });
  await finding("result-traceability", r.id);
  assert.equal((await facts(r.id)).snapshot_upper, 10.2);
  await update(draft.id, { upper_limit: 10.2 });
  await finding("result-traceability", r.id, "resolved");
  const other = await create(
    "product_revision",
    { name: "Sample drift revision", revision_code: "B", currency: "EUR" },
    { product: s.product.id },
  );
  await update(draft.id, {}, 200, undefined, auth, true, [
    replace("product_revision", other.id),
  ]);
  await finding("inspection-scope", insp.id);
  assert.equal(
    (await get(insp.id)).projections.preview.default.inspection_state,
    "planned",
  );
  await update(draft.id, {}, 200, undefined, auth, true, [
    replace("product_revision", s.revision.id),
  ]);
  await finding("inspection-scope", insp.id, "resolved");
});

await test("read-only and no-read callers cannot mutate or disclose quality records or administration", async () => {
  const { a } = await openAction();
  for (const permissions of [["records.read"], ["records.write"]]) {
    const token = await api(
        "/personal-access-tokens",
        "POST",
        { label: "Quality permission probe", permissions },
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
          `/v1/records/${a.id}`,
          "GET",
          undefined,
          200,
          undefined,
          credential,
        );
        await api(
          `/v1/records/${a.id}`,
          "PUT",
          { values: [scalar("title", "Cannot edit")] },
          403,
          "forbidden",
          credential,
        );
      } else {
        await api(
          `/v1/records/${a.id}`,
          "GET",
          undefined,
          403,
          "forbidden",
          credential,
        );
        await api(
          "/v1/records/search",
          "POST",
          { blueprint: { code: code("corrective-action") } },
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
  assert.ok((await search("corrective-action", {})).items.length > 0);
});
finish();
