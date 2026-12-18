// Mutates fictional records once per fresh, explicitly disposable installation.
import assert from "node:assert/strict";
import { readFile, mkdtemp, rm, access } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { host } from "./host.mjs";
import {
  evaluate,
  httpClient,
  writeExport,
  validateExport,
} from "../src/pim/companion.mjs";
const h = await host("attricat.pim"),
  { id, code, mapping, api, get, update, create, replace, test, finish } = h;
const config = JSON.parse(await readFile(process.env.PIM_RUNTIME_FILE, "utf8")),
  client = httpClient(process.env.ATTRICAT_SERVER, h.auth),
  suffix = Date.now();
const context = (key) => mapping(`contexts/${key}`),
  en = context("web_en"),
  fr = context("catalog_fr");
const input = {
  client,
  config,
  contextCode: en.target_code,
  productIds: [id("info-tee"), id("info-mug")],
  pageSize: 1,
};
const readiness = async (record, ctx) =>
  (await api(`/v1/records/${record}/publications/readiness`)).find(
    (c) => c.context_id === ctx.target_id,
  );
const publish = (record, ctx, status = 200) =>
  api(
    `/v1/records/${record}/publications`,
    "POST",
    { context_id: ctx.target_id },
    status,
    status === 422 ? "publication_checks_failed" : undefined,
  );
async function editContext(record, fields, ctx, status = 200) {
  const before = await get(record);
  const r = await api(
    `/v1/records/${record}`,
    "PUT",
    {
      expected_updated_at: before.updated_at,
      values: Object.entries(fields).map(([attribute_code, value]) => ({
        kind: "scalar",
        attribute_code,
        context_id: ctx.target_id,
        value,
      })),
    },
    status,
  );
  if (status !== 200)
    assert.equal((await get(record)).updated_at, before.updated_at);
  return r;
}
async function remove(record, attribute_code, ctx, status = 200) {
  const before = await get(record);
  return api(
    `/v1/records/${record}`,
    "PUT",
    {
      expected_updated_at: before.updated_at,
      remove_values: [{ attribute_code, context_id: ctx?.target_id ?? null }],
    },
    status,
  );
}
const dir = await mkdtemp(path.join(os.tmpdir(), "pim-host-"));
try {
  await test("initial incomplete drafts are blocked in both native readiness and companion", async () => {
    for (const ctx of [en, fr])
      assert.equal((await readiness(id("info-tee"), ctx)).ready, false);
    const r = await evaluate({ ...input, contextCode: fr.target_code });
    assert.equal(r.document, null);
    assert.equal(
      r.report.findings.filter((f) => f.code === "editorial_review").length,
      2,
    );
    assert.equal(
      r.report.findings.filter((f) => f.attribute === "description").length,
      1,
    );
    await publish(id("info-tee"), en, 422);
  });
  await test("canonical Product reuse, one information record and normalized SKU uniqueness", async () => {
    const master = await api(`/v1/records/${id("master-tee")}`);
    assert.equal(
      master.record.blueprint_id,
      mapping("blueprints/product").target_id,
    );
    assert.equal(
      h.plan.actions.find((a) => a.logical_key === "blueprints/product")
        .reason_code,
      "prerequisite_blueprint_match",
    );
    await create(
      "product_information",
      { name: "Sample duplicate extension", attribute_profile: "apparel" },
      {
        master_product: id("master-tee"),
        brand: id("brand"),
        category: id("category-apparel"),
      },
      409,
      "unique_key_conflict",
    );
    await create(
      "variant",
      {
        sku: "sku-1001",
        name: "Sample duplicate SKU",
        attribute_profile: "apparel",
        size: "M",
      },
      { product: id("info-tee") },
      409,
      "unique_key_conflict",
    );
  });
  await test("typed category profiles and structural links are enforced on ordinary writes", async () => {
    await update(id("mug-white"), { capacity_ml: 0 }, 422);
    await update(id("mug-white"), { capacity_ml: 1.5 }, 422);
    await update(
      id("tee-blue"),
      { color_hex: "red" },
      422,
      "attribute_value_schema_mismatch",
    );
    await update(
      id("tee-blue"),
      { capacity_ml: 350 },
      422,
      "record_schema_mismatch",
    );
    await update(
      id("info-tee"),
      { attribute_profile: "drinkware" },
      422,
      "record_check_failed",
    );
    await update(id("tee-blue"), {}, 422, "record_check_failed", h.auth, true, [
      replace("product", id("info-mug")),
    ]);
    await editContext(
      id("tee-blue"),
      { color_name: "__pim_missing__" },
      en,
      422,
    );
    await editContext(id("tee-blue"), { sku: "CONTEXT-OVERRIDE" }, en, 422);
    await remove(id("info-tee"), "editorial_state", undefined, 422);
  });
  await test("ordinary records.write can review, without records.publish or admin permission", async () => {
    const token = await api(
        "/personal-access-tokens",
        "POST",
        {
          label: "PIM ordinary editor test",
          permissions: ["records.read", "records.write"],
        },
        201,
      ),
      auth = { authorization: `Bearer ${token.secret}` };
    try {
      for (const key of ["info-tee", "info-mug"]) {
        await update(
          id(key),
          { editorial_state: "enriching" },
          200,
          undefined,
          auth,
        );
        await update(
          id(key),
          { editorial_state: "reviewed" },
          200,
          undefined,
          auth,
        );
      }
      await api(
        `/v1/records/${id("info-tee")}/publications`,
        "POST",
        { context_id: en.target_id },
        403,
        "forbidden",
        auth,
      );
      await api(
        "/solution-packs/applications",
        "GET",
        undefined,
        403,
        "forbidden",
        auth,
      );
    } finally {
      await api(
        `/personal-access-tokens/${token.id ?? token.token.id}`,
        "DELETE",
        undefined,
        204,
      );
    }
  });
  await test("reviewed is not French readiness; no fallback hides the missing translation", async () => {
    assert.equal((await readiness(id("info-tee"), en)).ready, true);
    assert.equal((await readiness(id("info-tee"), fr)).ready, false);
    assert.equal((await evaluate(input)).report.ready, true);
    const french = await evaluate({ ...input, contextCode: fr.target_code });
    assert.equal(french.document, null);
    assert.equal(french.report.findings.length, 1);
    assert.equal(french.report.findings[0].attribute, "description");
    await publish(id("info-tee"), en);
    await publish(id("info-tee"), fr, 422);
    const out = path.join(dir, "blocked.json");
    const result = spawnSync(
      process.execPath,
      [
        new URL("./pim.mjs", import.meta.url).pathname,
        "export",
        "--mapping",
        process.env.PIM_RUNTIME_FILE,
        "--context",
        fr.target_code,
        "--product",
        id("info-tee"),
        "--out",
        out,
      ],
      { env: process.env, encoding: "utf8" },
    );
    assert.equal(result.status, 2, result.stderr);
    await assert.rejects(access(out), { code: "ENOENT" });
  });
  await test("all incoming variants are checked in their selected context, including missing numeric fields", async () => {
    await remove(id("tee-red"), "color_name", en);
    assert.equal((await readiness(id("info-tee"), en)).ready, false);
    await publish(id("info-tee"), en, 422);
    assert.equal((await evaluate(input)).report.ready, false);
    await editContext(id("tee-red"), { color_name: "Red" }, en);
    assert.equal((await readiness(id("info-tee"), en)).ready, true);
    await remove(id("tee-red"), "size");
    assert.equal((await readiness(id("info-tee"), en)).ready, false);
    await update(id("tee-red"), { size: "M" });
    await remove(id("mug-white"), "capacity_ml");
    assert.equal((await readiness(id("info-mug"), en)).ready, false);
    await update(id("mug-white"), { capacity_ml: 350 });
    assert.equal((await readiness(id("info-mug"), en)).ready, true);
  });
  await test("live native findings identify and resolve the missing French field", async () => {
    const rule = mapping("rules/catalog_fr-product-description").target_id;
    await api(
      `/rules/${rule}/run-now`,
      "POST",
      {
        dry_run: false,
        record_id: id("info-tee"),
        idempotency_key: `pim-fr-${suffix}`,
      },
      202,
    );
    await h.until(
      "French description finding",
      () => api(`/rule-findings?record_id=${id("info-tee")}`),
      (v) => v.some((f) => f.rule_id === rule && f.state === "open"),
    );
    await editContext(
      id("info-tee"),
      { description: "Description fictive du **t-shirt en coton**." },
      fr,
    );
    await api(
      `/rules/${rule}/run-now`,
      "POST",
      {
        dry_run: false,
        record_id: id("info-tee"),
        idempotency_key: `pim-fr-fixed-${suffix}`,
      },
      202,
    );
    await h.until(
      "resolved French description finding",
      () => api(`/rule-findings?record_id=${id("info-tee")}`),
      (v) => !v.some((f) => f.rule_id === rule && f.state === "open"),
    );
    assert.equal((await readiness(id("info-tee"), fr)).ready, true);
    await publish(id("info-tee"), fr);
  });
  await test("corrected two-context JSON exports are schema-valid, ordered, deterministic and read-only", async () => {
    const before = (await get(id("info-tee"))).updated_at;
    const english = await evaluate(input),
      french = await evaluate({ ...input, contextCode: fr.target_code });
    assert.equal(english.report.ready, true, JSON.stringify(english.report));
    assert.equal(french.report.ready, true, JSON.stringify(french.report));
    for (const result of [english, french]) {
      assert.ok(validateExport(result.document));
      assert.equal(result.document.products.length, 2);
      assert.deepEqual(
        result.document.products
          .find((p) => p.profile === "apparel")
          .variants.map((v) => v.sku),
        ["SKU-1001", "SKU-1002"],
      );
    }
    const a = await writeExport(
        path.join(dir, "english.json"),
        english.document,
      ),
      b = await writeExport(
        path.join(dir, "english-repeated.json"),
        (
          await evaluate({
            ...input,
            productIds: [...input.productIds].reverse(),
          })
        ).document,
      );
    assert.equal(a.sha256, b.sha256);
    await writeExport(path.join(dir, "french.json"), french.document);
    assert.equal((await get(id("info-tee"))).updated_at, before);
    const token = await api(
      "/personal-access-tokens",
      "POST",
      {
        label: "PIM read-only export",
        permissions: ["records.read", "contexts.read"],
      },
      201,
    );
    try {
      const restricted = httpClient(process.env.ATTRICAT_SERVER, {
        authorization: `Bearer ${token.secret}`,
      });
      assert.equal(
        (await evaluate({ ...input, client: restricted })).report.ready,
        true,
      );
      await api(
        "/solution-packs/applications",
        "GET",
        undefined,
        403,
        "forbidden",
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
  });
  await test("native publication rechecks category drift and retirement without claiming automatic unpublish", async () => {
    await update(id("category-apparel"), { attribute_profile: "drinkware" });
    assert.equal((await readiness(id("info-tee"), en)).ready, false);
    await publish(id("info-tee"), en, 422);
    assert.equal((await evaluate(input)).report.ready, false);
    await update(id("category-apparel"), { attribute_profile: "apparel" });
    await update(id("info-tee"), { editorial_state: "retired" });
    await publish(id("info-tee"), en, 422);
    await update(id("info-tee"), { editorial_state: "enriching" });
    await update(id("info-tee"), { editorial_state: "reviewed" });
  });
  await test("append, relationship replacement and history restoration retain typed profile validation", async () => {
    const v = await create(
      "variant",
      {
        sku: `PATH-${suffix}`,
        name: "Sample alternate-path variant",
        attribute_profile: "apparel",
        size: "S",
      },
      { product: id("info-tee") },
    );
    try {
      await api(
        `/records/${v.id}/values`,
        "POST",
        { values: [h.scalar("size", "M")] },
        201,
      );
      const old = (await api(`/records/${v.id}/values/history`)).find(
        (x) => x.value === "S",
      );
      assert.ok(old);
      await api(`/v1/records/${v.id}`, "PUT", {
        expected_updated_at: (await get(v.id)).updated_at,
        values: h.values({ attribute_profile: "drinkware", capacity_ml: 250 }),
        relationships: [replace("product", id("info-mug"))],
        remove_values: [{ attribute_code: "size", context_id: null }],
      });
      const before = (await get(v.id)).updated_at;
      await api(
        `/records/${v.id}/values/history/${old.id}/restore`,
        "POST",
        undefined,
        422,
        "record_schema_mismatch",
      );
      assert.equal((await get(v.id)).updated_at, before);
      await api(
        `/records/${v.id}/values`,
        "POST",
        { values: [h.scalar("capacity_ml", -1)] },
        422,
      );
    } finally {
      await api(`/records/${v.id}`, "DELETE", undefined, 204);
    }
  });
  await test("new product with two variants can be enriched and exported through both contexts", async () => {
    const master = await create("product", {
      product_code: `PIM-FLOW-${suffix}`,
      name: "Sample newly created tee",
    });
    const p = await create(
      "product_information",
      { name: "Sample new tee information", attribute_profile: "apparel" },
      {
        master_product: master.id,
        brand: id("brand"),
        category: id("category-apparel"),
      },
    );
    await update(p.id, { editorial_state: "enriching" });
    await update(
      p.id,
      { editorial_state: "reviewed" },
      422,
      "transition_conditions_unmet",
    );
    for (const [index, color, size] of [
      [1, "Blue", "S"],
      [2, "Red", "M"],
    ]) {
      const v = await create(
        "variant",
        {
          sku: `FLOW-${suffix}-${index}`,
          name: `Sample flow ${index}`,
          attribute_profile: "apparel",
          size,
        },
        { product: p.id },
      );
      await editContext(v.id, { color_name: color }, en);
      await editContext(
        v.id,
        { color_name: index === 1 ? "Bleu" : "Rouge" },
        fr,
      );
    }
    await editContext(
      p.id,
      { title: "Sample new tee", description: "Fictional new **tee**." },
      en,
    );
    await editContext(p.id, { title: "Nouveau t-shirt de démonstration" }, fr);
    await update(p.id, { editorial_state: "reviewed" });
    assert.equal((await readiness(p.id, en)).ready, true);
    await publish(p.id, fr, 422);
    await editContext(p.id, { description: "Nouveau **t-shirt** fictif." }, fr);
    for (const ctx of [en, fr]) {
      await publish(p.id, ctx);
      const r = await evaluate({
        ...input,
        productIds: [p.id],
        contextCode: ctx.target_code,
      });
      assert.equal(r.report.ready, true, JSON.stringify(r.report));
      assert.equal(r.document.products[0].variants.length, 2);
    }
  });
  await test("permission failures block companion reads without a success artifact or privilege retry", async () => {
    const token = await api(
      "/personal-access-tokens",
      "POST",
      { label: "PIM no record reads", permissions: ["contexts.read"] },
      201,
    );
    try {
      const restricted = httpClient(process.env.ATTRICAT_SERVER, {
        authorization: `Bearer ${token.secret}`,
      });
      const result = await evaluate({ ...input, client: restricted });
      assert.equal(result.document, null);
      assert.ok(result.report.findings.some((f) => f.code === "api_403"));
    } finally {
      await api(
        `/personal-access-tokens/${token.id ?? token.token.id}`,
        "DELETE",
        undefined,
        204,
      );
    }
  });
  finish();
} finally {
  await rm(dir, { recursive: true, force: true });
}
