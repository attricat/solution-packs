// Mutates fresh opt-in synthetic records; never run against production.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
} = await host("attricat.dam");
const session = JSON.parse(
  await readFile(process.env.REVIEWER_SESSION_FILE, "utf8"),
);
const reviewer = {
  cookie: `attricat_session=${session.session}; attricat_csrf=${session.csrf}`,
  "x-attricat-csrf": session.csrf,
};
const today = new Date().toISOString().slice(0, 10);
const facts = async (key) => (await get(id(key))).projections.preview.default;
const fileIds = async (key, attribute) =>
  (await api(`/v1/records/${id(key)}`)).values
    .filter((v) => v.kind === "file" && v.attribute_code === attribute)
    .flatMap((v) => v.files.map((f) => f.id));
const reviewInfo = {
  review_notes: "Fictional recorded terms and media reviewed for training",
  review_date: today,
};
const approve = async (key) => {
  await update(id(key), { ...reviewInfo, dam_review_required: false });
  await update(id(key), { approval_state: "pending_review" });
  await update(
    id(key),
    { approval_state: "approved" },
    200,
    undefined,
    reviewer,
  );
};
const runRule = async (key, record) =>
  api(
    `/rules/${mapping(`rules/${key}`).target_id}/run-now`,
    "POST",
    {
      dry_run: false,
      record_id: id(record),
      idempotency_key: `dam-${key}-${Date.now()}`,
    },
    202,
  );
await test("standalone installation creates five native models and twelve marked draft samples", async () => {
  assert.equal(plan.sample_record_count, 12);
  assert.equal(
    plan.actions.filter(
      (a) => a.resource_kind === "blueprint" && a.action === "create",
    ).length,
    5,
  );
  for (const key of [
    "asset-current",
    "asset-future",
    "asset-expired",
    "asset-missing",
    "asset-incomplete",
  ]) {
    assert.equal((await get(id(key))).is_sample, true);
    assert.equal((await facts(key)).approval_state, "draft");
  }
  assert.equal((await facts("license-current")).allow_print, false);
  assert.equal((await facts("license-current")).allow_social, false);
  const files = await fileIds("asset-current", "original_file");
  assert.equal(files.length, 1);
  assert.ok(
    JSON.stringify(await api(`/files/${files[0]}`)).includes("text/plain"),
  );
});
await test("nonblank fields, enums, typed links, inclusive date order and perpetual shape reject bad data", async () => {
  await update(
    id("asset-current"),
    { title: "  " },
    422,
    "attribute_value_schema_mismatch",
  );
  await update(
    id("asset-current"),
    { media_kind: "unknown" },
    422,
    "attribute_value_schema_mismatch",
  );
  await update(
    id("license-current"),
    { valid_from: "2100-01-01" },
    422,
    "record_check_failed",
  );
  await update(
    id("license-current"),
    { perpetual: true },
    422,
    "record_schema_mismatch",
  );
  await update(
    id("asset-current"),
    {},
    422,
    "relationship_target_type_mismatch",
    auth,
    true,
    [replace("dam_licenses", id("launch"))],
  );
  const perpetual = await create("license", {
    name: "Sample perpetual draft",
    perpetual: true,
    valid_from: "2020-01-01",
  });
  assert.ok(perpetual.id);
  const singleDay = await create("license", {
    name: "Sample inclusive one-day draft",
    valid_from: "2026-01-01",
    valid_until: "2026-01-01",
  });
  assert.ok(singleDay.id);
});
await test("status skipping, missing and stale preconditions fail without partial writes", async () => {
  await update(
    id("asset-current"),
    { approval_state: "approved" },
    422,
    "attribute_value_schema_mismatch",
  );
  await update(
    id("asset-current"),
    { approval_state: "pending_review" },
    428,
    "status_precondition_required",
    auth,
    false,
  );
  const before = await get(id("asset-current"));
  await update(id("asset-current"), {
    keywords: "sample lantern launch current reviewed metadata",
  });
  await api(
    `/v1/records/${id("asset-current")}`,
    "PUT",
    {
      expected_updated_at: before.updated_at,
      values: [scalar("approval_state", "pending_review")],
    },
    409,
    "stale_record",
  );
  await update(id("asset-incomplete"), { approval_state: "pending_review" });
  await update(
    id("asset-incomplete"),
    { approval_state: "approved" },
    422,
    "transition_conditions_unmet",
    reviewer,
  );
});
await test("license review requires file evidence, terms, review date and publication permission", async () => {
  await update(
    id("license-missing"),
    { ...reviewInfo, license_state: "reviewed" },
    422,
    "transition_conditions_unmet",
  );
  await update(
    id("license-current"),
    { ...reviewInfo, review_date: "2099-01-01", license_state: "reviewed" },
    422,
    "transition_conditions_unmet",
  );
  const t = await api(
    "/personal-access-tokens",
    "POST",
    {
      label: "DAM ordinary editor",
      permissions: ["records.read", "records.write"],
    },
    201,
  );
  try {
    await update(
      id("license-current"),
      { ...reviewInfo, license_state: "reviewed" },
      403,
      "status_transition_forbidden",
      { authorization: `Bearer ${t.secret}` },
    );
  } finally {
    await api(
      `/personal-access-tokens/${t.id ?? t.token.id}`,
      "DELETE",
      undefined,
      204,
    );
  }
});
await test("reviewed current, future and historical license terms are content-bound and locked", async () => {
  for (const key of ["current", "future", "expired"]) {
    await update(id(`license-${key}`), {
      ...reviewInfo,
      license_state: "reviewed",
    });
    await until(
      `license change flags ${key}`,
      () => facts(`asset-${key}`),
      (v) => v.dam_review_required === true,
    );
  }
  await update(
    id("license-current"),
    { allow_print: true },
    409,
    "record_locked",
  );
  await api(
    `/records/${id("license-current")}`,
    "DELETE",
    undefined,
    409,
    "record_locked",
  );
  const files = await fileIds("license-current", "evidence_files");
  await api(
    `/records/${id("license-current")}/file-attributes/evidence_files/references`,
    "PUT",
    { context_id: null, expected_file_ids: files, file_ids: [] },
    409,
    "record_locked",
  );
  assert.ok(
    JSON.stringify(
      await api(`/v1/records/${id("license-current")}/approvals`),
    ).includes("digest"),
  );
});
await test("asset approval requires reviewed linked evidence, acknowledged changes and an independent reviewer", async () => {
  await update(id("asset-missing"), {
    ...reviewInfo,
    approval_state: "pending_review",
    dam_review_required: false,
  });
  await update(
    id("asset-missing"),
    { approval_state: "approved" },
    422,
    "transition_conditions_unmet",
    reviewer,
  );
  await update(id("asset-current"), {
    ...reviewInfo,
    approval_state: "pending_review",
  });
  await update(
    id("asset-current"),
    { approval_state: "approved" },
    422,
    "transition_conditions_unmet",
    reviewer,
  );
  await update(id("asset-current"), { dam_review_required: false });
  await update(
    id("asset-current"),
    { approval_state: "approved" },
    403,
    "status_separation_of_duties",
  );
  const transitions = await api(
    `/v1/records/${id("asset-current")}/status-transitions`,
  );
  assert.ok(
    JSON.stringify(transitions).includes("status_separation_of_duties"),
  );
  await update(
    id("asset-current"),
    { approval_state: "approved" },
    200,
    undefined,
    reviewer,
  );
  for (const key of ["asset-future", "asset-expired"]) await approve(key);
  await update(
    id("asset-current"),
    { title: "Cannot rewrite approved content" },
    409,
    "record_locked",
  );
  await update(id("asset-current"), {}, 409, "record_locked", auth, true, [
    replace("collections", []),
  ]);
  const files = await fileIds("asset-current", "original_file");
  await api(
    `/records/${id("asset-current")}/file-attributes/original_file/references`,
    "PUT",
    { context_id: null, expected_file_ids: files, file_ids: [] },
    409,
    "record_locked",
  );
  await update(
    id("asset-current"),
    { approval_state: "pending_review", title: "Cannot edit while unlocking" },
    409,
    "record_locked",
    reviewer,
  );
});
await test("rendition registration uses existing Core media and an approved source, with content locks", async () => {
  await update(id("rendition"), { registration_state: "ready" });
  await update(
    id("rendition"),
    { technical_notes: "Cannot rewrite registration" },
    409,
    "record_locked",
  );
  assert.ok(
    JSON.stringify(
      await api(`/v1/records/${id("rendition")}/approvals`),
    ).includes("digest"),
  );
  const incomplete = await create(
    "rendition",
    { name: "Sample incomplete rendition", purpose: "Training" },
    { source_asset: id("asset-incomplete") },
  );
  await update(
    incomplete.id,
    { registration_state: "ready" },
    422,
    "transition_conditions_unmet",
  );
});
await test("metadata and collection discovery expose records for a human recorded-use assessment", async () => {
  const found = await api("/v1/records/search", "POST", {
    blueprint: { code: code("digital_asset") },
    filters: [{ field: "keywords", operator: "contains", value: "lantern" }],
    relationship_filters: [
      { field: "collections", selected_target_ids: [id("launch")] },
    ],
  });
  assert.ok(found.items.some((e) => e.id === id("asset-current")));
  // These assertions verify the facts used by the documented manual walkthrough,
  // not an exposed calculator or an assertion of actual legal clearance.
  const current = await facts("license-current");
  assert.equal((await facts("asset-current")).approval_state, "approved");
  assert.equal(current.license_state, "reviewed");
  assert.equal(current.allow_web, true);
  assert.equal(current.allow_print, false);
  assert.ok(
    current.valid_from <= "2026-06-01" && current.valid_until >= "2026-06-01",
  );
  assert.equal(current.territory, "Sample North region");
  assert.equal(current.attribution, "Credit Sample Lantern Studio");
  assert.ok((await facts("license-future")).valid_from > "2026-06-01");
  assert.ok((await facts("license-expired")).valid_until < "2026-06-01");
  assert.equal((await fileIds("license-missing", "evidence_files")).length, 0);
  assert.equal((await facts("asset-missing")).approval_state, "pending_review");
  console.log(
    "Recorded-use fixtures: web/date/territory/attribution/restrictions inspected together; print/future/expired do not support use; unknown channel, missing evidence or pending approval are undetermined.",
  );
});
await test("authorized license correction asynchronously voids direct asset approval without cascading renditions", async () => {
  await update(
    id("license-current"),
    { license_state: "draft", allow_print: true },
    409,
    "record_locked",
  );
  await update(id("license-current"), { license_state: "draft" });
  await until(
    "license correction returns approved asset to review",
    () => facts("asset-current"),
    (v) =>
      v.dam_review_required === true && v.approval_state === "pending_review",
  );
  assert.ok(
    JSON.stringify(
      await api(`/v1/records/${id("asset-current")}/approvals`),
    ).includes("content_changed"),
  );
  await update(id("asset-current"), { dam_review_required: false });
  await update(
    id("asset-current"),
    { approval_state: "approved" },
    422,
    "transition_conditions_unmet",
    reviewer,
  );
  assert.equal((await facts("rendition")).registration_state, "ready");
  await runRule("rendition-source", "rendition");
  await until(
    "live source finding",
    () => api(`/rule-findings?record_id=${id("rendition")}`),
    (v) =>
      v.some(
        (f) =>
          f.rule_id === mapping("rules/rendition-source").target_id &&
          f.state === "open",
      ),
  );
  await update(id("license-current"), { license_state: "reviewed" });
  await until(
    "review again flags asset",
    () => facts("asset-current"),
    (v) => v.dam_review_required === true,
  );
  await update(id("asset-current"), { dam_review_required: false });
  await update(
    id("asset-current"),
    { approval_state: "approved" },
    200,
    undefined,
    reviewer,
  );
});
await test("expiry, future and missing-evidence rules produce live findings rather than rewriting status", async () => {
  for (const [rule, key] of [
    ["license-not-expired", "license-expired"],
    ["license-started", "license-future"],
    ["license-evidence", "license-missing"],
  ]) {
    await runRule(rule, key);
    await until(
      `${key} finding`,
      () => api(`/rule-findings?record_id=${id(key)}`),
      (v) =>
        v.some(
          (f) =>
            f.rule_id === mapping(`rules/${rule}`).target_id &&
            f.state === "open",
        ),
    );
  }
  assert.equal((await facts("license-expired")).license_state, "reviewed");
  assert.equal((await facts("asset-expired")).approval_state, "approved");
  const wf = await api(
    `/workflows/${mapping("workflows/review-license-changes").target_id}`,
  );
  assert.equal(wf.enabled_version, 1);
  assert.equal(wf.compiled_plan.actions[0].max_targets, 100);
});
await test("revoked terms invalidate affected assets and cannot be silently restored or edited", async () => {
  await update(id("license-future"), { license_state: "revoked" });
  await until(
    "revocation re-review",
    () => facts("asset-future"),
    (v) =>
      v.approval_state === "pending_review" && v.dam_review_required === true,
  );
  await update(
    id("license-future"),
    { license_state: "draft" },
    422,
    "attribute_value_schema_mismatch",
  );
  await update(
    id("license-future"),
    { restrictions: "Cannot rewrite revoked terms" },
    409,
    "record_locked",
  );
});
finish();
