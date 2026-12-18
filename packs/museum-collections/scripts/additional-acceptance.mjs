// Independent synthetic probes, including a real scoped-account security matrix.
// Safe to repeat only in a disposable workspace with a local test mail catcher.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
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
} = await host("attricat.museum-collections");
console.log(JSON.stringify({ build: (await api("/system/health")).build }));
const server = process.env.ATTRICAT_SERVER,
  mail = process.env.MAIL_CATCHER_API,
  suffix = Date.now().toString(36);
assert.ok(mail, "MAIL_CATCHER_API is required for the scoped-account matrix");
const { facts, unique, today, world, accession, loan, report, object, search } =
  fixtures({ code, mapping, api, get, update, create, until });
const VIEWER_ROLE = "00000000-0000-4000-8000-000000000104";
const history = (record) => api(`/records/${record}/values/history`);
const restore = (record, entry, expected, error) =>
  api(
    `/records/${record}/values/history/${entry}/restore`,
    "POST",
    undefined,
    expected,
    error,
  );
const png = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010806000000" +
    "1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082",
  "hex",
);
async function upload(
  record,
  attribute,
  bytes,
  type,
  filename,
  expected,
  credential = auth,
) {
  const body = new FormData();
  body.append("files", new Blob([bytes], { type }), filename);
  const r = await fetch(
    `${server}/records/${record}/file-attributes/${attribute}/uploads`,
    { method: "POST", headers: credential, body },
  );
  const data = await r.json();
  assert.equal(r.status, expected, JSON.stringify(data));
  return data;
}
// Creates and signs in a fresh member whose only grant is viewer on one blueprint family.
async function scopedViewer(blueprintKey) {
  const email = `pack-scoped-${suffix}@example.test`;
  await api(
    "/workspace/users",
    "POST",
    {
      email,
      display_name: "Sample scoped viewer",
      role_id: VIEWER_ROLE,
      scope_type: "blueprint_family",
      scope_target_id: mapping(blueprintKey).target_id,
      expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
    },
    201,
  );
  const message = await until(
    "onboarding mail",
    async () =>
      (await (await fetch(`${mail}/search?query=to:${email}`)).json())
        .messages?.[0],
    Boolean,
  );
  const full = await (await fetch(`${mail}/message/${message.ID}`)).json();
  const body = `${full.Text ?? ""}${full.HTML ?? ""}`;
  const onboarding = body.match(/cat_onb_[A-Za-z0-9_-]+/)?.[0],
    invitation = body.match(/cat_inv_[A-Za-z0-9_-]+/)?.[0];
  // The host password policy requires a symbol, an upper-case letter and a digit.
  const password = `${randomBytes(24).toString("base64url")}!Aa1`;
  const done = await fetch(`${server}/onboarding/complete`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      onboarding_secret: onboarding,
      invitation_secret: invitation,
      password,
    }),
  });
  assert.equal(done.ok, true, await done.text());
  const login = await fetch(`${server}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      login_identifier: "default.local",
      email,
      password,
    }),
  });
  assert.equal(login.ok, true);
  const cookies = Object.fromEntries(
    login.headers.getSetCookie().map((c) => {
      const [pair] = c.split(";");
      const i = pair.indexOf("=");
      return [pair.slice(0, i), pair.slice(i + 1)];
    }),
  );
  return {
    cookie: `attricat_session=${cookies.attricat_session}; attricat_csrf=${cookies.attricat_csrf}`,
    "x-attricat-csrf": cookies.attricat_csrf,
  };
}

await test("a viewer scoped to collection objects cannot read loans, accessions or reports through any surface", async () => {
  const w = await world();
  const a = await accession(w.museum, w.museum);
  await update(w.item.id, {}, 200, undefined, auth, true, [
    replace("accession", a.id),
  ]);
  const l = await loan(w);
  const r = await report(w, { loan: l.id }, false);
  await upload(
    w.item.id,
    "photographs",
    png,
    "image/png",
    "Sample object.png",
    201,
  );
  const reportPhoto = (
    await upload(
      r.id,
      "photographs",
      png,
      "image/png",
      "Sample report.png",
      201,
    )
  ).files[0].id;
  const viewer = await scopedViewer("blueprints/collection-object");
  const form = await api(
    `/v1/records/${w.item.id}`,
    "GET",
    undefined,
    200,
    undefined,
    viewer,
  );
  assert.equal(form.record.id, w.item.id);
  const serialized = JSON.stringify(form);
  assert.doesNotMatch(
    serialized,
    new RegExp((await facts(a.id)).accession_number),
  );
  for (const hidden of [l.id, a.id, r.id])
    await api(
      `/v1/records/${hidden}`,
      "GET",
      undefined,
      403,
      "forbidden",
      viewer,
    );
  await api(
    `/v1/records/${w.item.id}`,
    "PUT",
    { values: [scalar("title", "Cannot edit")] },
    403,
    "forbidden",
    viewer,
  );
  await api(
    "/v1/records/search",
    "POST",
    { blueprint: { code: code("collection-object") } },
    403,
    "forbidden",
    viewer,
  );
  const incoming = (credential) =>
    api(
      `/v1/records/${w.item.id}/incoming-relationships`,
      "POST",
      {
        relationships: [{ source_blueprint: code("loan"), field: "objects" }],
        page: { size: 50 },
      },
      200,
      undefined,
      credential,
    );
  const ids = (page) => JSON.stringify(page);
  assert.match(ids(await incoming(auth)), new RegExp(l.id));
  assert.doesNotMatch(ids(await incoming(viewer)), new RegExp(l.id));
  const labels = await api(
    "/v1/records/labels",
    "POST",
    { record_ids: [w.item.id, l.id, a.id] },
    200,
    undefined,
    viewer,
  );
  const labelled = JSON.stringify(labels);
  assert.match(labelled, new RegExp(w.item.id));
  assert.doesNotMatch(labelled, new RegExp(`${l.id}|${a.id}`));
  await api(
    `/files/${reportPhoto}/download`,
    "GET",
    undefined,
    403,
    "forbidden",
    viewer,
  );
  await api("/workspace/members", "GET", undefined, 403, "forbidden", viewer);
});

await test("photographs accept images only; evidence files accept PDF, text and images", async () => {
  const w = await world();
  const pdf = Buffer.from(
    "%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n",
  );
  await upload(
    w.item.id,
    "photographs",
    pdf,
    "application/pdf",
    "Sample.pdf",
    415,
  );
  await upload(w.item.id, "photographs", png, "image/png", "Sample.png", 201);
  const a = await accession(w.museum, w.museum);
  await upload(
    a.id,
    "evidence_files",
    pdf,
    "application/pdf",
    "Sample deed.pdf",
    201,
  );
  await upload(
    a.id,
    "evidence_files",
    Buffer.from("Fictional note"),
    "text/plain",
    "Sample note.txt",
    201,
  );
});

await test("locks cover appends, batches, history restoration, files and deletion of recorded and completed records", async () => {
  const w = await world();
  const a = await accession(w.museum, w.museum);
  await update(a.id, { legal_basis: "Sample earlier basis" });
  await update(a.id, { legal_basis: "Sample deed of gift" });
  await update(a.id, { accession_state: "recorded" });
  const before = await get(a.id);
  await api(
    `/records/${a.id}/values`,
    "POST",
    { values: [scalar("evidence", "Sample appended")] },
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
          record_id: a.id,
          expected_updated_at: before.updated_at,
          values: [scalar("evidence", "Sample batch")],
        },
      ],
    },
    409,
    "record_locked",
  );
  const earlier = (await history(a.id)).find(
    (v) => v.value === "Sample earlier basis",
  );
  assert.ok(earlier);
  await restore(a.id, earlier.id, 409, "record_locked");
  await upload(
    a.id,
    "evidence_files",
    Buffer.from("Late"),
    "text/plain",
    "Late.txt",
    409,
  );
  await api(`/records/${a.id}`, "DELETE", undefined, 409, "record_locked");
  assert.equal((await get(a.id)).updated_at, before.updated_at);
  const r = await report(w);
  await upload(r.id, "photographs", png, "image/png", "Late.png", 409);
});

await test("identities are revalidated on append and history restoration", async () => {
  const w = await world();
  const original = (await facts(w.item.id)).object_number;
  await update(w.item.id, { object_number: unique("OBJ-RENAMED") });
  await object({}, { object_number: original });
  const old = (await history(w.item.id)).find((v) => v.value === original);
  assert.ok(old);
  await restore(w.item.id, old.id, 409, "unique_key_conflict");
});

await test("operational facts are default-context only", async () => {
  const c = await api(
    "/contexts",
    "POST",
    { code: `museum_${suffix}`, data: {} },
    201,
  );
  const w = await world();
  const denied = await api(
    `/v1/records/${w.item.id}`,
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

await test("a manually created migration fixture must satisfy the loan period constraints", async () => {
  const w = await world();
  const original = await api(
      `/blueprints/${mapping("blueprints/loan").target_id}`,
    ),
    d = parse(original.blueprint.definition);
  d.code = `museum_migration_${suffix}`;
  delete d.unique_keys;
  for (const view of Object.values(d.views ?? {}))
    if (view.children)
      view.children = view.children.filter(
        (c) => c.type !== "incoming_relationship_list",
      );
  const complete = d.record_schema,
    relaxed = JSON.parse(complete);
  relaxed["x-attricat-checks"] = relaxed["x-attricat-checks"].filter(
    (c) => c.code !== "expected-order",
  );
  d.record_schema = JSON.stringify(relaxed);
  const bp = (
    await api("/blueprints", "POST", { definition: stringify(d) }, 201)
  ).blueprint;
  await api(`/blueprints/${bp.id}/versions/1/publish`, "POST", {});
  const record = await api(
    "/v1/records",
    "POST",
    {
      blueprint: { code: d.code },
      values: [
        scalar("loan_number", unique("LN-MIGRATE")),
        scalar("direction", "outgoing"),
        scalar("expected_start", "2026-12-01"),
        scalar("expected_end", "2026-11-01"),
        relationship("objects", w.item.id),
      ],
    },
    201,
  );
  d.record_schema = complete;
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
    values: [scalar("expected_end", "2027-01-01")],
  });
});

await test("read-only and no-read tokens cannot mutate or disclose collection records", async () => {
  const w = await world();
  for (const permissions of [["records.read"], ["records.write"]]) {
    const token = await api(
        "/personal-access-tokens",
        "POST",
        { label: "Collections permission probe", permissions },
        201,
      ),
      credential = { authorization: `Bearer ${token.secret}` };
    try {
      if (permissions[0] === "records.read") {
        await api(
          `/v1/records/${w.item.id}`,
          "GET",
          undefined,
          200,
          undefined,
          credential,
        );
        await api(
          `/v1/records/${w.item.id}`,
          "PUT",
          { values: [scalar("title", "Cannot edit")] },
          403,
          "forbidden",
          credential,
        );
      } else {
        await api(
          `/v1/records/${w.item.id}`,
          "GET",
          undefined,
          403,
          "forbidden",
          credential,
        );
        await api(
          "/v1/records/search",
          "POST",
          { blueprint: { code: code("loan") } },
          403,
          "forbidden",
          credential,
        );
      }
      await api(
        "/solution-packs/applications",
        "GET",
        undefined,
        403,
        "forbidden",
        credential,
      );
    } finally {
      await api(
        `/personal-access-tokens/${token.id ?? token.token.id}`,
        "DELETE",
        undefined,
        204,
      );
    }
  }
  assert.ok((await search("collection-object", {})).items.length > 0);
});
finish();
