import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
export async function host(packId) {
  if (process.env.ALLOW_DISPOSABLE_PACK_TEST !== "1")
    throw new Error("Explicit disposable-workspace approval required");
  const server = process.env.ATTRICAT_SERVER;
  assert.ok(server, "ATTRICAT_SERVER is required");
  const plan = JSON.parse(await readFile(process.argv[2], "utf8"));
  assert.equal(plan.pack_id, packId);
  assert.equal(plan.ready, true);
  assert.equal(plan.sample_data_selected, true);
  let auth;
  if (process.env.ATTRICAT_TOKEN)
    auth = { authorization: `Bearer ${process.env.ATTRICAT_TOKEN}` };
  else {
    const s = JSON.parse(
      await readFile(process.env.ATTRICAT_SESSION_FILE, "utf8"),
    );
    auth = {
      cookie: `attricat_session=${s.session}; attricat_csrf=${s.csrf}`,
      "x-attricat-csrf": s.csrf,
    };
  }
  const mapping = (key) => {
    const m = plan.mappings.find((m) => m.logical_key === key);
    assert.ok(m, key);
    return m;
  };
  const id = (key) => mapping(`sample-records/${key}`).target_id;
  const code = (key) => mapping(`blueprints/${key}`).target_code;
  const evidence = [];
  async function api(
    route,
    method = "GET",
    body,
    expected = 200,
    error,
    credential = auth,
  ) {
    const response = await fetch(`${server}${route}`, {
      method,
      headers: { ...credential, "content-type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const raw = await response.text(),
      data = raw ? JSON.parse(raw) : null;
    assert.equal(response.status, expected, `${method} ${route}: ${raw}`);
    if (error) assert.equal(data.error.code, error, raw);
    return data;
  }
  const scalar = (attribute_code, value) => ({
    kind: "scalar",
    attribute_code,
    context_id: null,
    value,
  });
  const relationship = (attribute_code, target_record_id) => ({
    kind: "relationship",
    attribute_code,
    context_id: null,
    target_record_id,
  });
  const values = (o) => Object.entries(o).map(([k, v]) => scalar(k, v));
  const get = async (record) => (await api(`/v1/records/${record}`)).record;
  async function update(
    record,
    fields,
    expected = 200,
    error,
    credential = auth,
    precondition = true,
    relationships,
  ) {
    const before = await get(record);
    const result = await api(
      `/v1/records/${record}`,
      "PUT",
      {
        values: values(fields),
        ...(precondition ? { expected_updated_at: before.updated_at } : {}),
        ...(relationships ? { relationships } : {}),
      },
      expected,
      error,
      credential,
    );
    if (expected !== 200)
      assert.equal(
        (await get(record)).updated_at,
        before.updated_at,
        "Rejected save changed record",
      );
    return result;
  }
  async function create(blueprint, fields, links = {}, expected = 201, error) {
    return api(
      "/v1/records",
      "POST",
      {
        blueprint: { code: code(blueprint) },
        values: [
          ...values(fields),
          ...Object.entries(links).flatMap(([k, targets]) =>
            [targets].flat().map((t) => relationship(k, t)),
          ),
        ],
      },
      expected,
      error,
    );
  }
  const replace = (attribute_code, target_record_ids) => ({
    attribute_code,
    context_id: null,
    target_record_ids: [target_record_ids].flat(),
  });
  async function test(name, run) {
    if (
      process.env.ACCEPTANCE_FILTER &&
      !new RegExp(process.env.ACCEPTANCE_FILTER).test(name)
    )
      return;
    await run();
    evidence.push(name);
    console.log(`PASS ${name}`);
  }
  async function until(name, read, accept, timeout = 30000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const result = await read();
      if (accept(result)) return result;
      await new Promise((r) => setTimeout(r, 200));
    }
    throw new Error(`Timed out: ${name}`);
  }
  const finish = () =>
    console.log(
      JSON.stringify(
        {
          pack: plan.pack_id,
          archive_sha256: plan.archive_sha256,
          passed: evidence.length,
          tests: evidence,
        },
        null,
        2,
      ),
    );
  return {
    plan,
    auth,
    id,
    code,
    mapping,
    api,
    scalar,
    relationship,
    values,
    get,
    update,
    create,
    replace,
    test,
    until,
    finish,
  };
}
