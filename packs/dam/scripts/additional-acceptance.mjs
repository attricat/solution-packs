// Alternate mutation paths on an explicitly disposable host after acceptance.mjs.
import assert from "node:assert/strict";
import { parse, stringify } from "yaml";
import { host } from "./host.mjs";
const {
  auth,
  id,
  code,
  mapping,
  api,
  scalar,
  values,
  get,
  update,
  create,
  test,
  until,
  finish,
} = await host("attricat.dam");
const facts = async (key) => (await get(id(key))).projections.preview.default;
const upload = async (record, expected) => {
  const body = new FormData();
  body.append(
    "files",
    new Blob(["Fictional training evidence. No legal rights granted."], {
      type: "text/plain",
    }),
    "Sample evidence.txt",
  );
  const response = await fetch(
    `${process.env.ATTRICAT_SERVER}/records/${record}/file-attributes/evidence_files/uploads`,
    { method: "POST", headers: auth, body },
  );
  const data = await response.json();
  assert.equal(response.status, expected, JSON.stringify(data));
  return data;
};
await test("value appends and history restores cannot bypass approved content locks", async () => {
  await api(
    `/records/${id("asset-current")}/values`,
    "POST",
    { values: [scalar("title", "Cannot bypass asset lock")] },
    409,
    "record_locked",
  );
  await api(
    `/records/${id("license-current")}/values`,
    "POST",
    { values: [scalar("allow_print", true)] },
    409,
    "record_locked",
  );
  assert.equal(
    (await upload(id("license-current"), 409)).error.code,
    "record_locked",
  );
  const history = await api(`/records/${id("asset-current")}/values/history`);
  const prior = history.find(
    (v) => v.value === "sample lantern launch current",
  );
  assert.ok(prior);
  await api(
    `/records/${id("asset-current")}/values/history/${prior.id}/restore`,
    "POST",
    undefined,
    409,
    "record_locked",
  );
  await api(
    `/records/${id("asset-current")}/values`,
    "POST",
    { values: [scalar("approval_state", "pending_review")] },
    428,
    "status_precondition_required",
  );
});
await test("initial state gates and alternate-path date comparisons remain enforced", async () => {
  await create(
    "digital_asset",
    {
      title: "Sample forbidden initial approval",
      media_kind: "document",
      approval_state: "approved",
    },
    {},
    422,
    "attribute_value_schema_mismatch",
  );
  await create(
    "license",
    {
      name: "Sample forbidden initial review",
      perpetual: true,
      license_state: "reviewed",
    },
    {},
    422,
    "attribute_value_schema_mismatch",
  );
  const e = await create("license", {
    name: "Sample alternate date paths",
    valid_from: "2020-01-01",
    valid_until: "2025-12-31",
  });
  await api(
    `/records/${e.id}/values`,
    "POST",
    { values: [scalar("valid_from", "2026-01-01")] },
    422,
    "record_check_failed",
  );
  await update(e.id, { valid_until: "2030-12-31" });
  await update(e.id, { valid_from: "2026-01-01" });
  const history = await api(`/records/${e.id}/values/history`);
  const prior = history.find((v) => v.value === "2025-12-31");
  assert.ok(prior);
  await api(
    `/records/${e.id}/values/history/${prior.id}/restore`,
    "POST",
    undefined,
    422,
    "record_check_failed",
  );
});
await test("rights facts cannot acquire non-default contextual overrides", async () => {
  const c = await api(
    "/contexts",
    "POST",
    { code: `dam_context_${Date.now()}`, data: {} },
    201,
  );
  const denied = await api(
    `/v1/records/${id("license-missing")}`,
    "PUT",
    { values: [{ ...scalar("allow_web", true), context_id: c.id }] },
    422,
    "invalid_input",
  );
  assert.match(denied.error.message, /only be edited in the default context/);
  assert.equal((await facts("license-missing")).allow_web, false);
});
await test("direct review workflow handles value appends, history restoration and relationship changes", async () => {
  await update(id("license-current"), { license_state: "draft" });
  await until(
    "correction flag",
    () => facts("asset-current"),
    (v) => v.dam_review_required === true,
  );
  await update(id("asset-current"), { dam_review_required: false });
  await api(
    `/records/${id("license-current")}/values`,
    "POST",
    {
      values: [
        scalar("restrictions", "Fictional revised training restrictions"),
      ],
    },
    201,
  );
  await until(
    "append flag",
    () => facts("asset-current"),
    (v) => v.dam_review_required === true,
  );
  await update(id("asset-current"), { dam_review_required: false });
  const history = await api(
    `/records/${id("license-current")}/values/history`,
  );
  const prior = history.find((v) => v.value === "Fictional training use only");
  assert.ok(prior);
  await api(
    `/records/${id("license-current")}/values/history/${prior.id}/restore`,
    "POST",
    undefined,
    201,
  );
  await until(
    "restore flag",
    () => facts("asset-current"),
    (v) => v.dam_review_required === true,
  );
  const holder = await create("rights_holder", {
    name: "Sample alternate studio",
    holder_kind: "organization",
  });
  await update(id("asset-current"), { dam_review_required: false });
  await api(`/v1/records/${id("license-current")}`, "PUT", {
    relationships: [
      {
        attribute_code: "rights_holder",
        context_id: null,
        target_record_ids: [holder.id],
      },
    ],
  });
  await until(
    "relationship flag",
    () => facts("asset-current"),
    (v) => v.dam_review_required === true,
  );
});
await test("migration cannot use a relaxed target revision to rewrite source-locked license content", async () => {
  const original = await api(
    `/blueprints/${mapping("blueprints/license").target_id}`,
  );
  const d = parse(original.blueprint.definition);
  d.code = `dam_migration_${Date.now()}`;
  d.views.detail.children = d.views.detail.children.filter(
    (c) => c.type !== "incoming_relationship_list",
  );
  const created = await api(
    "/blueprints",
    "POST",
    { definition: stringify(d) },
    201,
  );
  const bp = created.blueprint;
  await api(`/blueprints/${bp.id}/versions/1/publish`, "POST", {});
  const e = await api(
    "/v1/records",
    "POST",
    {
      blueprint: { code: d.code },
      values: [
        ...values({
          name: "Sample migration guard",
          evidence_summary: "Fictional supporting terms",
          valid_from: "2020-01-01",
          valid_until: "2099-12-31",
          allow_web: true,
          attribution: "Sample credit",
          territory: "Sample region",
          restrictions: "Training only",
          review_notes: "Fictional review",
          review_date: new Date().toISOString().slice(0, 10),
        }),
        {
          kind: "relationship",
          attribute_code: "rights_holder",
          context_id: null,
          target_record_id: id("studio"),
        },
      ],
    },
    201,
  );
  await upload(e.id, 201);
  await update(e.id, { license_state: "reviewed" });
  const status = d.attributes.find((a) => a.code === "license_state"),
    s = JSON.parse(status.value_schema);
  for (const o of s["x-attricat-status"].options) {
    delete o.lock;
    delete o.approval;
  }
  status.value_schema = JSON.stringify(s);
  await api(
    `/blueprints/${bp.id}/versions`,
    "POST",
    { definition: stringify(d) },
    201,
  );
  await api(`/blueprints/${bp.id}/versions/2/publish`, "POST", {});
  const before = await get(e.id),
    preview = await api(
      `/v1/records/${e.id}/blueprint-migration/preview`,
      "POST",
      {},
    );
  await api(
    `/v1/records/${e.id}/blueprint-migration?expected_updated_at=${encodeURIComponent(before.updated_at)}`,
    "POST",
    {
      migration_id: preview.migration_id,
      expected_target_version: 2,
      values: [scalar("allow_web", false)],
    },
    409,
    "record_locked",
  );
  assert.equal((await get(e.id)).updated_at, before.updated_at);
});
finish();
