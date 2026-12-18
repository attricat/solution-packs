import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, readdir, rm, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { parse } from "yaml";
import { fixture, fakeId } from "./fixtures.mjs";
import {
  nativePolicies,
  POLICY_VERSION,
  EXPORT_VERSION,
  MISSING_TEXT,
} from "../src/pim/policy.mjs";
import {
  evaluate,
  writeExport,
  httpClient,
  PimError,
  validateExport,
  validateRuntime,
} from "../src/pim/companion.mjs";
const root = new URL("../", import.meta.url),
  pack = new URL("pack/", root);
const json = async (p) => JSON.parse(await readFile(new URL(p, pack), "utf8"));
const has = (result, code) =>
  result.report.findings.some((f) => f.code === code);

test("native contextual rules and channel gates are generated from the versioned policy", async () => {
  assert.equal(POLICY_VERSION, "0.1.0");
  assert.equal(EXPORT_VERSION, "attricat.pim.export.v1");
  const policies = nativePolicies();
  assert.equal(policies.length, 13);
  for (const context of ["web_en", "catalog_fr"]) {
    const c = await json(`contexts/${context}.json`);
    assert.equal(c.publication_channel.require_valid_record, true);
    assert.equal(c.publication_channel.enabled, true);
    assert.deepEqual(
      c.publication_channel.required_rules,
      policies.map((p) => `rules/${context}-${p.key}`),
    );
    for (const p of policies) {
      const rule = parse(
        await readFile(new URL(`rules/${context}-${p.key}.yaml`, pack), "utf8"),
      );
      assert.deepEqual(JSON.parse(JSON.stringify(rule.predicate)), p.predicate);
      assert.equal(rule.blueprint, `blueprints/${p.blueprint}`);
      assert.equal(rule.context, `contexts/${context}`);
      assert.equal(rule.enabled, true);
    }
  }
});
test("one canonical master, one marketing extension and one owning variant relationship", async () => {
  const f = await fixture();
  assert.equal(Object.keys(f.definitions).length, 7);
  const shared = await readFile(new URL("blueprints/product.yaml", pack));
  assert.equal(
    createHash("sha256").update(shared).digest("hex"),
    "799e2e4d2619696e60815875f8fa802dd08f00c65ca9b692448ba639d522abac",
  );
  const manifest = await json("solution-pack.template.json");
  assert.deepEqual(
    manifest.resources.blueprints.find((b) => b.key === "blueprints/product")
      .reuse,
    { prerequisite: "prerequisites/plm", blueprint: "blueprints/product" },
  );
  const info = f.definitions.product_information,
    variant = f.definitions.variant;
  assert.ok(JSON.stringify(info).includes("one-information-record-per-master"));
  assert.equal(
    variant.attributes.filter((a) => a.code === "product").length,
    1,
  );
  for (const code of ["title", "description"])
    assert.equal(
      info.attributes.find((a) => a.code === code).context_fallback,
      "none",
    );
  assert.equal(
    variant.attributes.find((a) => a.code === "color_name").context_fallback,
    "none",
  );
  assert.equal(
    JSON.parse(
      variant.attributes.find((a) => a.code === "color_name").value_schema,
    ).not.const,
    MISSING_TEXT,
  );
  assert.equal(JSON.stringify(nativePolicies()).includes('"value":""'), false);
  const status = JSON.parse(
    info.attributes.find((a) => a.code === "editorial_state").value_schema,
  )["x-attricat-status"];
  assert.equal(
    status.transitions.find((t) => t.to === "reviewed").conditions.length,
    4,
  );
  assert.equal(status.lock, undefined);
  assert.equal(status.approvals, undefined);
});
test("fictional sample set, French plural forms and separate publication contexts are complete", async () => {
  const samples = await json("sample-data/sample-data.json");
  assert.equal(samples.classification, "synthetic");
  assert.equal(samples.records.length, 14);
  const lexicon = await json("workspace/lexicon.json"),
    en = lexicon.languages.find((l) => l.language === "en"),
    fr = lexicon.languages.find((l) => l.language === "fr");
  for (const e of en.entries)
    assert.ok(
      fr.entries.some(
        (t) =>
          t.key === e.key &&
          t.context === e.context &&
          t.plural_category === e.plural_category &&
          t.text,
      ),
    );
  for (const e of en.entries.filter((e) => e.plural_category === "other"))
    assert.ok(
      fr.entries.some(
        (t) => t.key === e.key && t.plural_category === "many" && t.text,
      ),
    );
});
test("incomplete drafts and absent French content produce contextual blocking findings", async () => {
  const f = await fixture();
  const initial = await evaluate({
    ...f.input,
    contextCode: f.context("catalog_fr").code,
    pageSize: 1,
  });
  assert.equal(initial.document, null);
  assert.equal(initial.report.ready, false);
  assert.equal(
    initial.report.findings.filter((x) => x.code === "editorial_review").length,
    2,
  );
  assert.equal(
    initial.report.findings.filter((x) => x.attribute === "description").length,
    1,
  );
  f.set("info-tee", "description", "Default English must not fill French");
  for (const k of ["info-tee", "info-mug"])
    f.set(k, "editorial_state", "reviewed");
  const result = await evaluate({
    ...f.input,
    contextCode: f.context("catalog_fr").code,
  });
  assert.ok(has(result, "required"));
  assert.equal(result.document, null);
});
test("two profiles export deterministically across product order and pagination", async () => {
  const f = await fixture();
  f.ready();
  const first = await evaluate({ ...f.input, pageSize: 1 });
  assert.equal(first.report.ready, true, JSON.stringify(first.report));
  assert.ok(validateExport(first.document));
  const other = await evaluate({
    ...f.input,
    productIds: [...f.input.productIds].reverse(),
  });
  assert.deepEqual(first.document, other.document);
  assert.deepEqual(
    first.document.products.map((p) => p.code),
    ["PIM-MUG-200", "PIM-TEE-200"],
  );
  assert.deepEqual(
    first.document.products[1].variants.map((v) => v.sku),
    ["SKU-1001", "SKU-1002"],
  );
  assert.deepEqual(first.document.products[0].variants[0].capacity, {
    value: 350,
    unit: "mL",
  });
  assert.equal(first.document.products[1].variants[0].capacity, undefined);
  const fr = await evaluate({
    ...f.input,
    contextCode: f.context("catalog_fr").code,
  });
  assert.equal(fr.document.market.locale, "fr-FR");
  assert.equal(fr.document.products[1].variants[0].color_name, "Bleu");
});
test("all variants must be ready, not merely one good variant", async () => {
  const f = await fixture();
  f.ready();
  f.set("tee-red", "color_name", undefined, "web_en");
  let r = await evaluate(f.input);
  assert.equal(r.document, null);
  assert.ok(
    r.report.findings.some(
      (x) => x.record_id === f.ids["tee-red"] && x.attribute === "color_name",
    ),
  );
  f.set("tee-red", "color_name", "Red", "web_en");
  f.set("tee-red", "size", undefined);
  r = await evaluate(f.input);
  assert.ok(r.report.findings.some((x) => x.attribute === "size"));
});
test("unsupported and mismatched profiles, invalid numbers and foreign profile fields fail closed", async () => {
  let f = await fixture();
  f.ready();
  f.set("category-apparel", "attribute_profile", "drinkware");
  assert.ok(has(await evaluate(f.input), "category_profile"));
  f = await fixture();
  f.ready();
  f.set("tee-red", "attribute_profile", "drinkware");
  assert.ok(has(await evaluate(f.input), "variant_profile"));
  f = await fixture();
  f.ready();
  f.set("mug-white", "capacity_ml", 2.5);
  assert.ok(has(await evaluate(f.input), "export_schema"));
  f = await fixture();
  f.ready();
  f.set("tee-blue", "capacity_ml", 100);
  assert.ok(has(await evaluate(f.input), "profile_field"));
  f = await fixture();
  f.ready();
  f.set("info-tee", "attribute_profile", "toString");
  assert.ok(has(await evaluate(f.input), "profile_unsupported"));
});
test("normalized duplicate product identities and SKUs are rejected", async () => {
  const f = await fixture();
  f.ready();
  f.set("master-mug", "product_code", " pim-tee-200 ");
  f.set("tee-red", "sku", "sku-1001");
  const r = await evaluate(f.input);
  assert.ok(has(r, "duplicate_product"));
  assert.ok(has(r, "duplicate_sku"));
  assert.equal(r.document, null);
});
test("mapping, locale and revision mismatches do not silently fall back", async () => {
  const f = await fixture();
  f.ready();
  f.context("web_en").data.locale = "fr-FR";
  assert.ok(has(await evaluate(f.input), "context_mapping_mismatch"));
  f.context("web_en").data.locale = "en-US";
  f.forms.get(f.ids["tee-blue"]).record.blueprint_version = 2;
  assert.ok(has(await evaluate(f.input), "blueprint_mismatch"));
  f.config.channels.push({ ...f.config.channels[0] });
  await assert.rejects(
    evaluate(f.input),
    (e) => e.code === "configuration_invalid",
  );
});
test("unreadable dependencies and search permission failures yield no partial document", async () => {
  const f = await fixture();
  f.ready();
  const get = f.client.get;
  f.client.get = (route) => {
    if (route.endsWith(f.ids.brand))
      throw new PimError("api_403", "Authorized API request failed (HTTP 403)");
    return get(route);
  };
  let r = await evaluate(f.input);
  assert.ok(has(r, "api_403"));
  assert.equal(r.document, null);
  f.client.get = get;
  f.client.search = async () => {
    throw new PimError("api_403", "Authorized API request failed (HTTP 403)");
  };
  r = await evaluate(f.input);
  assert.ok(has(r, "api_403"));
  assert.equal(r.document, null);
});
test("context-fallback changes and illegal global overrides are refused", async () => {
  const f = await fixture();
  f.ready();
  const info = f.forms.get(f.ids["info-tee"]);
  info.blueprint.attributes.find((a) => a.code === "title").context_fallback =
    "default";
  assert.ok(has(await evaluate(f.input), "field_contract"));
  info.blueprint.attributes.find((a) => a.code === "title").context_fallback =
    "none";
  f.set("info-tee", "editorial_state", "reviewed", "web_en");
  assert.ok(has(await evaluate(f.input), "global_context_override"));
});
test("source changes and newly linked variants are detected during optimistic revalidation", async () => {
  let f = await fixture();
  f.ready();
  let calls = 0;
  const get = f.client.get;
  f.client.get = async (route) => {
    if (route.endsWith(f.ids["tee-blue"]) && ++calls === 2)
      f.set("tee-blue", "size", "L");
    return get(route);
  };
  assert.ok(has(await evaluate(f.input), "concurrent_change"));
  f = await fixture();
  f.ready();
  calls = 0;
  const search = f.client.search;
  f.client.search = async (body) => {
    if (++calls === 2) {
      const extra = structuredClone(f.forms.get(f.ids["tee-blue"]));
      extra.record.id = fakeId(999);
      f.forms.set(extra.record.id, extra);
    }
    return search(body);
  };
  assert.ok(
    has(
      await evaluate({ ...f.input, productIds: [f.ids["info-tee"]] }),
      "concurrent_change",
    ),
  );
});
test("unstable pagination and oversized variant sets cannot produce partial exports", async () => {
  const f = await fixture();
  f.ready();
  f.client.search = async () => ({
    items: [{ id: f.ids["tee-blue"] }],
    next_cursor: "repeat",
  });
  assert.ok(has(await evaluate(f.input), "search_unstable"));
  f.client.search = async () => ({
    items: Array.from({ length: 1001 }, (_, i) => ({ id: fakeId(1000 + i) })),
    next_cursor: null,
  });
  assert.ok(has(await evaluate(f.input), "variant_limit"));
  await assert.rejects(
    evaluate({ ...f.input, productIds: [] }),
    (e) => e.code === "selection_invalid",
  );
  await assert.rejects(
    evaluate({ ...f.input, pageSize: 101 }),
    (e) => e.code === "configuration_invalid",
  );
});
test("versioned schema rejects unknown fields, nulls and unsupported units", async () => {
  const f = await fixture();
  f.ready();
  const { document } = await evaluate(f.input);
  assert.equal(validateExport({ ...document, unexpected: true }), false);
  const invalid = structuredClone(document);
  invalid.products[1].variants[0].color_name = MISSING_TEXT;
  assert.equal(validateExport(invalid), false);
  invalid.products[1].variants[0].color_name = "Blue";
  invalid.products[0].variants[0].capacity.unit = "oz";
  assert.equal(validateExport(invalid), false);
  invalid.products[0].variants[0].capacity = null;
  assert.equal(validateExport(invalid), false);
  assert.equal(
    validateRuntime({ ...f.config, password: "never allowed" }),
    false,
  );
});
test("atomic output is validated, private, deterministic and never overwrites previous output", async () => {
  const f = await fixture();
  f.ready();
  const { document } = await evaluate(f.input),
    dir = await mkdtemp(path.join(os.tmpdir(), "pim-output-"));
  try {
    const a = await writeExport(path.join(dir, "a.json"), document),
      b = await writeExport(path.join(dir, "b.json"), document);
    assert.equal(a.sha256, b.sha256);
    assert.equal((await stat(a.path)).mode & 0o777, 0o600);
    assert.deepEqual(JSON.parse(await readFile(a.path, "utf8")), document);
    await assert.rejects(writeExport(a.path, document), { code: "EEXIST" });
    await assert.rejects(
      writeExport(path.join(dir, "invalid.json"), {}),
      (e) => e.code === "export_schema",
    );
    assert.deepEqual((await readdir(dir)).sort(), ["a.json", "b.json"]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
test("HTTP adapter never writes records, leaks error bodies or sends credentials to redirects", async () => {
  let request;
  const client = httpClient(
    "https://attricat.example.test",
    { authorization: "Bearer private" },
    {
      fetchImpl: async (url, options) => {
        request = { url, options };
        return new Response('{"secret":"not for diagnostics"}', {
          status: 403,
        });
      },
    },
  );
  await assert.rejects(
    client.search({ page: { size: 1 } }),
    (e) => e.code === "api_403" && !e.message.includes("secret"),
  );
  assert.equal(request.options.method, "POST");
  assert.equal(request.url.pathname, "/v1/records/search");
  assert.equal(request.options.redirect, "error");
  assert.throws(
    () => httpClient("http://untrusted.example.test", {}),
    (e) => e.code === "server_invalid",
  );
  assert.throws(
    () => httpClient("https://user:secret@example.test", {}),
    (e) => e.code === "server_invalid",
  );
});
test("CLI help needs no credential and invalid commands cannot create an output", () => {
  const script = new URL("../scripts/pim.mjs", import.meta.url);
  let result = spawnSync(process.execPath, [script.pathname, "--help"], {
    encoding: "utf8",
    env: { PATH: process.env.PATH },
  });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /Existing output is never overwritten/);
  result = spawnSync(
    process.execPath,
    [script.pathname, "readiness", "--out", "bad"],
    { encoding: "utf8", env: { PATH: process.env.PATH } },
  );
  assert.equal(result.status, 1);
  assert.equal(JSON.parse(result.stderr).error.code, "arguments_invalid");
});
