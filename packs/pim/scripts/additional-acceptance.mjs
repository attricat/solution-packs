// Independent disposable-host probes; safe to repeat with fresh synthetic IDs.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { host } from "./host.mjs";
import { evaluate, httpClient } from "../src/pim/companion.mjs";
const h = await host("attricat.pim"),
  { id, api, create, update, get, test, finish } = h,
  suffix = Date.now();
const config = JSON.parse(await readFile(process.env.PIM_RUNTIME_FILE, "utf8"));
const input = {
  client: httpClient(process.env.ATTRICAT_SERVER, h.auth),
  config,
  contextCode: h.mapping("contexts/web_en").target_code,
  productIds: [id("info-tee")],
};
await test("concurrent normalized SKU claims commit exactly one record", async () => {
  const results = await Promise.allSettled(
    [`RACE-${suffix}`, `race-${suffix}`].map((sku) =>
      create(
        "variant",
        {
          sku,
          name: "Sample concurrent SKU",
          attribute_profile: "apparel",
          size: "M",
        },
        { product: id("info-tee") },
      ),
    ),
  );
  try {
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    assert.match(
      results.find((r) => r.status === "rejected").reason.message,
      /unique_key_conflict/,
    );
  } finally {
    for (const r of results)
      if (r.status === "fulfilled")
        await api(`/records/${r.value.id}`, "DELETE", undefined, 204);
  }
});
await test("review cannot be initialized directly or completed with a missing technical field", async () => {
  const master = await create("product", {
    product_code: `PIM-REVIEW-${suffix}`,
    name: "Sample review test master",
  });
  const links = {
    master_product: master.id,
    brand: id("brand"),
    category: id("category-apparel"),
  };
  await create(
    "product_information",
    {
      name: "Sample invalid initial state",
      attribute_profile: "apparel",
      editorial_state: "reviewed",
    },
    links,
    422,
  );
  const parent = await create(
    "product_information",
    {
      name: "Sample incomplete technical review",
      attribute_profile: "apparel",
    },
    links,
  );
  const variant = await create(
    "variant",
    {
      sku: `REVIEW-${suffix}`,
      name: "Sample missing-size variant",
      attribute_profile: "apparel",
    },
    { product: parent.id },
  );
  try {
    await update(parent.id, { editorial_state: "enriching" });
    await update(
      parent.id,
      { editorial_state: "reviewed" },
      422,
      "transition_conditions_unmet",
    );
    await update(variant.id, { size: "M" });
    await update(parent.id, { editorial_state: "reviewed" });
  } finally {
    await api(`/records/${variant.id}`, "DELETE", undefined, 204);
    await api(`/records/${parent.id}`, "DELETE", undefined, 204);
    await api(`/records/${master.id}`, "DELETE", undefined, 204);
  }
});
await test("real source mutation during export rereads blocks the document", async () => {
  const original = (await api(`/v1/records/${id("tee-blue")}`)).values.find(
    (v) => v.attribute_code === "color_hex",
  ).value;
  const base = httpClient(process.env.ATTRICAT_SERVER, h.auth);
  let reads = 0;
  const client = {
    ...base,
    get: async (route) => {
      if (route.endsWith(id("tee-blue")) && ++reads === 2)
        await update(id("tee-blue"), { color_hex: "#112233" });
      return base.get(route);
    },
  };
  try {
    const result = await evaluate({ ...input, client });
    assert.equal(result.document, null);
    assert.ok(
      result.report.findings.some((f) => f.code === "concurrent_change"),
      JSON.stringify(result.report),
    );
  } finally {
    await update(id("tee-blue"), { color_hex: original });
  }
});
await test("real variant addition between enumeration and membership recheck blocks export", async () => {
  const base = httpClient(process.env.ATTRICAT_SERVER, h.auth);
  let searches = 0,
    added;
  const client = {
    ...base,
    search: async (body) => {
      if (++searches === 2)
        added = await create(
          "variant",
          {
            sku: `ADDED-${suffix}`,
            name: "Sample concurrently added variant",
            attribute_profile: "apparel",
            size: "S",
          },
          { product: id("info-tee") },
        );
      return base.search(body);
    },
  };
  try {
    const result = await evaluate({ ...input, client });
    assert.equal(result.document, null);
    assert.ok(
      result.report.findings.some((f) => f.code === "concurrent_change"),
      JSON.stringify(result.report),
    );
  } finally {
    if (added) await api(`/records/${added.id}`, "DELETE", undefined, 204);
  }
});
await test("status paths and missing/stale preconditions reject atomically", async () => {
  const record = id("info-tee"),
    before = await get(record);
  await update(record, { editorial_state: "draft" }, 422);
  await api(
    `/v1/records/${record}`,
    "PUT",
    { values: h.values({ editorial_state: "enriching" }) },
    428,
    "status_precondition_required",
  );
  assert.equal((await get(record)).updated_at, before.updated_at);
  await update(record, { editorial_state: "enriching" });
  try {
    const current = await get(record);
    await api(
      `/v1/records/${record}`,
      "PUT",
      {
        expected_updated_at: before.updated_at,
        values: h.values({ editorial_state: "reviewed" }),
      },
      409,
    );
    assert.equal((await get(record)).updated_at, current.updated_at);
  } finally {
    await update(record, { editorial_state: "reviewed" });
  }
});
await test("read-only export credentials cannot write and missing context grants fail closed", async () => {
  for (const permissions of [
    ["records.read", "contexts.read"],
    ["records.read"],
  ]) {
    const token = await api(
      "/personal-access-tokens",
      "POST",
      { label: "PIM least-privilege probe", permissions },
      201,
    );
    const auth = { authorization: `Bearer ${token.secret}` };
    try {
      const before = await get(id("info-tee"));
      await api(
        `/v1/records/${id("info-tee")}`,
        "PUT",
        { values: h.values({ name: "Forbidden change" }) },
        403,
        "forbidden",
        auth,
      );
      assert.equal((await get(id("info-tee"))).updated_at, before.updated_at);
      const result = await evaluate({
        ...input,
        client: httpClient(process.env.ATTRICAT_SERVER, auth),
      });
      assert.equal(result.report.ready, permissions.includes("contexts.read"));
      if (!permissions.includes("contexts.read")) {
        assert.equal(result.document, null);
        assert.ok(result.report.findings.some((f) => f.code === "api_403"));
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
await test("rule disable/enable changes native gates without bypassing companion policy", async () => {
  const record = id("info-tee"),
    context = h.mapping("contexts/catalog_fr");
  const rule = h.mapping("rules/catalog_fr-product-description");
  const saved = (await api(`/v1/records/${record}`)).values.find(
    (v) =>
      v.attribute_code === "description" && v.context_id === context.target_id,
  );
  assert.ok(saved);
  const readiness = async () =>
    (await api(`/v1/records/${record}/publications/readiness`)).find(
      (r) => r.context_id === context.target_id,
    );
  try {
    await api(`/v1/records/${record}`, "PUT", {
      expected_updated_at: (await get(record)).updated_at,
      remove_values: [
        { attribute_code: "description", context_id: context.target_id },
      ],
    });
    assert.equal((await readiness()).ready, false);
    await api(`/rules/${rule.target_id}/disable`, "POST");
    assert.equal((await readiness()).ready, true);
    const report = await evaluate({
      ...input,
      contextCode: context.target_code,
    });
    assert.equal(report.document, null);
    assert.ok(
      report.report.findings.some((f) => f.rule === "pim/required/description"),
    );
    await api(
      `/rules/${rule.target_id}/enable`,
      "POST",
      {},
    );
    assert.equal((await readiness()).ready, false);
  } finally {
    try {
      await api(
        `/rules/${rule.target_id}/enable`,
        "POST",
        {},
      );
    } finally {
      await api(`/v1/records/${record}`, "PUT", {
        expected_updated_at: (await get(record)).updated_at,
        values: [saved],
      });
    }
  }
  assert.equal((await readiness()).ready, true);
});
finish();
