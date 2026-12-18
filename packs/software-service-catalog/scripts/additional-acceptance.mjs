// Independent synthetic probes; safe to repeat only in a disposable workspace.
import assert from "node:assert/strict";
import { parse, stringify } from "yaml";
import { fixtures } from "./fixtures.mjs";
import { host } from "./host.mjs";
const {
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
} = await host("attricat.software-service-catalog");
console.log(JSON.stringify({ build: (await api("/system/health")).build }));
const suffix = Date.now().toString(36);
const { facts, unique, team, application, service, dependency, search } =
  fixtures({ code, mapping, api, get, create, until });
const history = (record) => api(`/records/${record}/values/history`);

await test("identities and dependency edges are revalidated on history restoration", async () => {
  const a = await application();
  const original = (await facts(a.id)).catalog_id;
  await update(a.id, { catalog_id: unique("CAT-RENAMED") });
  await application({ catalog_id: original });
  const old = (await history(a.id)).find((v) => v.value === original);
  assert.ok(old);
  await api(
    `/records/${a.id}/values/history/${old.id}/restore`,
    "POST",
    undefined,
    409,
    "unique_key_conflict",
  );
  const s = await service(),
    t = await service();
  const d = await dependency(a, s);
  await update(d.id, {}, 200, undefined, undefined, true, [
    replace("target", t.id),
  ]);
  await dependency(a, s);
  const previous = (await history(d.id)).find(
    (v) => v.relationship_target_record_id === s.id,
  );
  assert.ok(previous);
  const refused = await api(
    `/records/${d.id}/values/history/${previous.id}/restore`,
    "POST",
    undefined,
    409,
  );
  assert.match(
    refused.error.code,
    /unique_key_conflict|relationship_cardinality_conflict/,
  );
  assert.match(
    JSON.stringify((await api(`/v1/records/${d.id}`)).values),
    new RegExp(t.id),
  );
});

await test("the batch endpoint cannot bypass ownership consistency and rolls back earlier operations", async () => {
  const a = await application(),
    b = await application();
  const first = await get(a.id),
    second = await get(b.id);
  const rejected = await api(
    "/v1/records/batch",
    "POST",
    {
      operations: [
        {
          op: "update",
          record_id: a.id,
          expected_updated_at: first.updated_at,
          values: [scalar("description", "Sample change that must roll back")],
        },
        {
          op: "update",
          record_id: b.id,
          expected_updated_at: second.updated_at,
          values: [scalar("ownership_status", "assigned")],
        },
      ],
    },
    422,
    "record_schema_mismatch",
  );
  assert.equal(rejected.error.details.operation_index, 1);
  assert.equal((await get(a.id)).updated_at, first.updated_at);
  const owner = await team();
  await api("/v1/records/batch", "POST", {
    operations: [
      {
        op: "update",
        record_id: b.id,
        expected_updated_at: second.updated_at,
        values: [scalar("ownership_status", "assigned")],
        relationships: [replace("owner", owner.id)],
      },
    ],
  });
  assert.equal((await facts(b.id)).ownership_status, "assigned");
});

await test("catalog facts are default-context only", async () => {
  const c = await api(
    "/contexts",
    "POST",
    { code: `catalog_${suffix}`, data: {} },
    201,
  );
  const a = await application();
  const denied = await api(
    `/v1/records/${a.id}`,
    "PUT",
    {
      values: [
        { ...scalar("description", "Sample contextual"), context_id: c.id },
      ],
    },
    422,
    "invalid_input",
  );
  assert.match(denied.error.message, /only be edited in the default context/);
});

await test("a manually created migration fixture must satisfy the self-dependency check", async () => {
  const original = await api(
      `/blueprints/${mapping("blueprints/dependency").target_id}`,
    ),
    d = parse(original.blueprint.definition);
  d.code = `catalog_migration_${suffix}`;
  delete d.unique_keys;
  const complete = d.record_schema,
    relaxed = JSON.parse(complete);
  relaxed["x-attricat-checks"] = relaxed["x-attricat-checks"].filter(
    (c) => c.code !== "not-self",
  );
  d.record_schema = JSON.stringify(relaxed);
  const bp = (
    await api("/blueprints", "POST", { definition: stringify(d) }, 201)
  ).blueprint;
  await api(`/blueprints/${bp.id}/versions/1/publish`, "POST", {});
  const a = await application(),
    s = await service();
  const record = await api(
    "/v1/records",
    "POST",
    {
      blueprint: { code: d.code },
      values: [
        scalar("name", "Sample self dependency"),
        scalar("dependency_type", "calls"),
        scalar("environment", "production"),
        scalar("verification", "unverified"),
        relationship("source", a.id),
        relationship("target", a.id),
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
    relationships: [replace("target", s.id)],
  });
});

await test("read-only and no-read tokens cannot mutate or disclose catalog records or administration", async () => {
  const a = await application();
  for (const permissions of [["records.read"], ["records.write"]]) {
    const token = await api(
        "/personal-access-tokens",
        "POST",
        { label: "Catalog permission probe", permissions },
        201,
      ),
      credential = { authorization: `Bearer ${token.secret}` };
    try {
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
          { values: [scalar("description", "Cannot edit")] },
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
          { blueprint: { code: code("dependency") } },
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
  assert.ok((await search("software-application", {})).items.length > 0);
});
finish();
