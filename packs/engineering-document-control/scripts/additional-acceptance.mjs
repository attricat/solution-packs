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
} = await host("attricat.engineering-document-control");
console.log(JSON.stringify({ build: (await api("/system/health")).build }));
const member = await api("/auth/session"),
  me = `user:${member.user_id}`,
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
const h = { code, mapping, api, get, update, create, replace, until };
const {
  facts,
  unique,
  today,
  upload,
  document,
  revision,
  review,
  decide,
  submit,
  approved,
  release,
  transmittal,
  search,
} = fixtures(h, me, { auth, reviewer });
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
const pending = (credential) =>
  search(
    "approval",
    {
      filters: [
        { field: "reviewer", operator: "eq", value: "@me" },
        { field: "decision", operator: "eq", value: "pending" },
      ],
    },
    credential,
  );

await test("team reviewers resolve @me through current membership and keep deleted labels", async () => {
  const team = await api(
      "/workspace/teams",
      "POST",
      {
        code: `edc_${suffix}`,
        name: "Sample document review team",
        member_user_ids: [member.user_id],
      },
      201,
    ),
    ref = `team:${team.id}`;
  const rev = await revision(await document(), "A");
  const group = await review(rev),
    fresh = await review(rev);
  await update(group.id, { reviewer: ref });
  assert.ok((await pending()).items.some((e) => e.id === group.id));
  assert.ok(!(await pending(reviewer)).items.some((e) => e.id === group.id));
  await api(`/workspace/teams/${team.id}`, "PATCH", {
    member_user_ids: [member.user_id, other.user_id],
  });
  assert.ok((await pending(reviewer)).items.some((e) => e.id === group.id));
  await update(
    fresh.id,
    { reviewer: "@me" },
    422,
    "attribute_value_schema_mismatch",
  );
  await api(`/workspace/teams/${team.id}`, "DELETE", undefined, 204);
  assert.ok(!(await pending()).items.some((e) => e.id === group.id));
  assert.equal((await facts(group.id)).reviewer, ref);
  await update(
    fresh.id,
    { reviewer: ref },
    422,
    "attribute_value_schema_mismatch",
  );
});

await test("approval voiding and locks cover appends, batches, history restoration and deletion", async () => {
  const doc = await document();
  const rev = await approved(doc, "A");
  await api(
    `/records/${rev.id}/values`,
    "POST",
    {
      expected_updated_at: (await get(rev.id)).updated_at,
      values: [scalar("title", "Sample appended title")],
    },
    201,
  );
  assert.equal((await facts(rev.id)).revision_state, "draft");
  const locked = await revision(doc, "B");
  await update(locked.id, { title: "Sample earlier title" });
  await update(locked.id, { title: "Sample test guard B" });
  await submit(locked);
  await decide(await review(locked));
  await update(
    locked.id,
    { revision_state: "approved" },
    200,
    undefined,
    reviewer,
  );
  await release(locked, doc);
  const before = await get(locked.id);
  await api(
    `/records/${locked.id}/values`,
    "POST",
    { values: [scalar("change_summary", "Sample late append")] },
    409,
    "record_locked",
  );
  await api(
    "/v1/records/batch",
    "POST",
    {
      operations: [
        {
          op: "update",
          record_id: locked.id,
          expected_updated_at: before.updated_at,
          values: [scalar("title", "Sample batch edit")],
        },
      ],
    },
    409,
    "record_locked",
  );
  const earlier = (await history(locked.id)).find(
    (v) => v.value === "Sample earlier title",
  );
  assert.ok(earlier);
  await restore(locked.id, earlier.id, 409, "record_locked");
  await upload(locked.id, 409);
  await api(
    `/records/${locked.id}`,
    "DELETE",
    undefined,
    409,
    "record_locked",
  );
  assert.equal((await get(locked.id)).updated_at, before.updated_at);
});

await test("released file bytes receive a native retention hold", async () => {
  const doc = await document();
  const rev = await approved(doc, "A");
  await release(rev, doc);
  const form = await api(`/v1/records/${rev.id}`);
  const file = form.values.find(
    (v) => v.kind === "file" && v.attribute_code === "principal_file",
  ).files[0];
  const holds = await api(`/files/${file.id}/retention-holds`);
  const items = holds.items ?? holds;
  const hold = items.find((x) => x.source !== "explicit" && !x.released_at);
  assert.ok(hold, JSON.stringify(holds).slice(0, 400));
  const days =
    (new Date(hold.held_until ?? hold.expires_at) - Date.now()) / 86400000;
  assert.ok(days > 3640 && days <= 3650, `hold of ${days} days`);
  assert.deepEqual(
    (await api(`/v1/records/${rev.id}/retention-holds`)).items?.length ??
      (await api(`/v1/records/${rev.id}/retention-holds`)).length,
    items.length,
  );
});

await test("identities are revalidated on append and history restoration", async () => {
  const doc = await document();
  const a = await revision(doc, "A", {}, false);
  await update(a.id, { revision_label: "A1" });
  await revision(doc, "A", {}, false);
  const old = (await history(a.id)).find((v) => v.value === "A");
  assert.ok(old);
  await restore(a.id, old.id, 409, "unique_key_conflict");
  const b = await revision(doc, "B", {}, false);
  await api(
    `/records/${b.id}/values`,
    "POST",
    { values: [scalar("revision_label", " a1 ")] },
    409,
    "unique_key_conflict",
  );
});

await test("history restoration follows the status graph, permissions and separation of duties", async () => {
  const doc = await document();
  const rev = await revision(doc, "A");
  await submit(rev);
  const drafted = (await history(rev.id)).find((v) => v.value === "draft");
  assert.ok(drafted);
  const token = await api(
    "/personal-access-tokens",
    "POST",
    {
      label: "Document control restore editor",
      permissions: ["records.read", "records.write"],
    },
    201,
  );
  try {
    await restore(
      rev.id,
      drafted.id,
      403,
      "status_transition_forbidden",
      await get(rev.id),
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
  await review(rev).then((r) =>
    update(
      r.id,
      { reviewer: me, decided_on: today, decision: "approved" },
      200,
      undefined,
      reviewer,
    ),
  );
  await update(
    rev.id,
    { revision_state: "approved" },
    200,
    undefined,
    reviewer,
  );
  await update(rev.id, { revision_state: "draft" });
  await submit(rev, reviewer);
  const approvedEntry = (await history(rev.id)).find(
    (v) => v.value === "approved",
  );
  assert.ok(approvedEntry);
  await restore(
    rev.id,
    approvedEntry.id,
    403,
    "status_separation_of_duties",
    await get(rev.id),
    reviewer,
  );
});

await test("operational facts are default-context only", async () => {
  const c = await api(
    "/contexts",
    "POST",
    { code: `edc_${suffix}`, data: {} },
    201,
  );
  const doc = await document();
  const denied = await api(
    `/v1/records/${doc.id}`,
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
});

await test("a manually created migration fixture must satisfy the revision release constraints", async () => {
  const doc = await document(),
    other = await document();
  const original = await api(
      `/blueprints/${mapping("blueprints/document-revision").target_id}`,
    ),
    d = parse(original.blueprint.definition);
  d.code = `edc_migration_${suffix}`;
  delete d.unique_keys;
  // The probe copy links to the real revisions, so it cannot declare their hierarchy.
  delete d.attributes.find((x) => x.code === "predecessor").acyclic;
  for (const view of Object.values(d.views ?? {}))
    if (view.children)
      view.children = view.children.filter(
        (c) => c.type !== "incoming_relationship_list",
      );
  const completeSchema = d.record_schema,
    relaxed = JSON.parse(completeSchema);
  relaxed["x-attricat-checks"] = relaxed["x-attricat-checks"].filter(
    (c) => c.code !== "predecessor-document",
  );
  d.record_schema = JSON.stringify(relaxed);
  const bp = (
    await api("/blueprints", "POST", { definition: stringify(d) }, 201)
  ).blueprint;
  await api(`/blueprints/${bp.id}/versions/1/publish`, "POST", {});
  const foreign = await revision(other, "A", {}, false);
  const record = await api(
    "/v1/records",
    "POST",
    {
      blueprint: { code: d.code },
      values: [
        scalar("revision_label", unique("MIGRATE")),
        scalar("title", "Sample migration probe"),
        relationship("document", doc.id),
        relationship("predecessor", foreign.id),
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
});

await test("read-only and no-read callers cannot mutate or disclose records, files or administration", async () => {
  const doc = await document();
  const rev = await revision(doc, "A");
  const file = (await api(`/v1/records/${rev.id}`)).values.find(
    (v) => v.kind === "file" && v.attribute_code === "principal_file",
  ).files[0].id;
  await until(
    "uploaded file processed",
    () => api(`/files/${file}`),
    (f) => f.status === "ready",
  );
  for (const permissions of [["records.read"], ["records.write"]]) {
    const token = await api(
        "/personal-access-tokens",
        "POST",
        { label: "Document control permission probe", permissions },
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
          `/v1/records/${rev.id}`,
          "GET",
          undefined,
          200,
          undefined,
          credential,
        );
        await api(
          `/v1/records/${rev.id}`,
          "PUT",
          { values: [scalar("title", "Cannot edit")] },
          403,
          "forbidden",
          credential,
        );
        const download = await fetch(
          `${process.env.ATTRICAT_SERVER}/files/${file}/download`,
          { headers: credential, redirect: "error" },
        );
        assert.equal(download.status, 200, await download.clone().text());
        assert.match(await download.text(), /^%PDF-/);
        await upload(rev.id, 403, credential);
      } else {
        await api(
          `/v1/records/${rev.id}`,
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
        await api(
          "/v1/records/search",
          "POST",
          { blueprint: { code: code("document-revision") } },
          403,
          "forbidden",
          credential,
        );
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
