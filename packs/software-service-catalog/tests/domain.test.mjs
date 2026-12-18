import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parse } from "yaml";
import Ajv from "ajv";
import Ajv2020 from "ajv/dist/2020.js";
const root = new URL("../", import.meta.url);
const read = (p) => readFile(new URL(p, root), "utf8");
const json = async (p) => JSON.parse(await read(p));
const owned = [
  "owning-team",
  "license",
  "software-application",
  "software-service",
  "api",
  "dependency",
];
const models = Object.fromEntries(
  await Promise.all(
    owned.map(async (code) => [
      code,
      parse(await read(`pack/blueprints/${code}.yaml`)),
    ]),
  ),
);
const manifest = await json("pack/solution-pack.template.json");
const dataset = await json("pack/sample-data/sample-data.json");
const attr = (code, field) =>
  models[code].attributes.find((a) => a.code === field);
const schema = (code) => JSON.parse(models[code].record_schema);
const ajv = new Ajv({ strict: false });
const statusSchema = new Ajv2020({ strict: false }).compile(
  await json("contracts/status-control-v1.schema.json"),
);
const row = (code, values) => {
  const validate = ajv.compile(schema(code));
  return validate(values);
};

test("six standalone models with default-context facts and no prerequisites, contexts or workflows", () => {
  assert.deepEqual(
    manifest.resources.blueprints.map((b) => b.key),
    owned.map((c) => `blueprints/${c}`),
  );
  assert.equal(manifest.prerequisites, undefined);
  assert.equal(manifest.resources.contexts, undefined);
  assert.equal(manifest.resources.workflows, undefined);
  for (const model of Object.values(models))
    for (const a of model.attributes)
      assert.equal(a.context_editable, "default");
});

test("catalog, license and dependency-edge identities are unique keys", () => {
  for (const code of ["software-application", "software-service", "api"])
    assert.deepEqual(
      models[code].unique_keys.map((k) => k.attributes),
      [["catalog_id"]],
    );
  assert.deepEqual(
    models.license.unique_keys.map((k) => k.attributes),
    [["identifier"]],
  );
  assert.deepEqual(
    models.dependency.unique_keys.map((k) => k.attributes),
    [["source", "target", "dependency_type", "environment"]],
  );
});

test("lifecycle is a native descriptive status without a transition graph", () => {
  for (const code of ["software-application", "software-service", "api"]) {
    const s = JSON.parse(attr(code, "lifecycle").value_schema)[
      "x-attricat-status"
    ];
    assert.equal(statusSchema(s), true);
    assert.equal(s.transitions, undefined);
    assert.deepEqual(
      s.options.map((o) => o.code),
      ["proposed", "active", "deprecated", "retired"],
    );
    assert.equal(attr(code, "lifecycle").default_value, "proposed");
  }
});

test("ownership status and owner agree", () => {
  const owner = [{ id: "x" }];
  assert.equal(
    row("software-application", { ownership_status: "assigned" }),
    false,
  );
  assert.equal(
    row("software-application", { ownership_status: "unassigned", owner }),
    false,
  );
  for (const code of ["software-application", "software-service", "api"])
    assert.match(
      JSON.stringify(schema(code).allOf),
      /"assigned".*"owner":\{"minItems":1\}.*"unassigned".*"owner":\{"maxItems":0\}/,
    );
});

test("license review needs licenses or a reason", () => {
  for (const code of ["software-application", "software-service"]) {
    const text = JSON.stringify(schema(code).allOf);
    assert.match(text, /"recorded".*"licenses":\{"minItems":1\}/);
    assert.match(text, /"not_applicable".*"not_applicable_reason"/);
  }
});

test("addresses are HTTP(S) on the server and use native URL controls", () => {
  const re = new RegExp(
    JSON.parse(attr("software-application", "repository_url").value_schema)
      .pattern,
  );
  for (const good of [
    "https://example.test/repo",
    "http://docs.example.test/a?b=c",
  ])
    assert.match(good, re);
  for (const bad of [
    "ftp://x.test",
    "javascript:alert(1)",
    "https:// spaced",
    "not a url",
  ])
    assert.doesNotMatch(bad, re);
  const detail = JSON.stringify(models["software-application"].views.detail);
  assert.match(detail, /attricat\.url_display/);
});

test("dependency endpoints are single links restricted to applications, services and APIs, never self", () => {
  for (const field of ["source", "target"]) {
    const a = attr("dependency", field);
    assert.equal(a.cardinality, "one");
    assert.deepEqual(a.target_blueprints, [
      "blueprints/software-application",
      "blueprints/software-service",
      "blueprints/api",
    ]);
    assert.ok(schema("dependency").required.includes(field));
  }
  const checks = schema("dependency")["x-attricat-checks"];
  assert.deepEqual(
    checks.map((c) => c.code),
    ["not-self", "verified-not-future"],
  );
  assert.equal(checks[0].predicate.op, "ne");
  assert.match(
    JSON.stringify(schema("dependency").allOf),
    /"verified".*"evidence","verified_on"/,
  );
});

test("incoming views expose direct dependents and dependencies on every endpoint type", () => {
  for (const code of ["software-application", "software-service", "api"]) {
    const lists = models[code].views.detail.children.filter(
      (c) => c.type === "incoming_relationship_list",
    );
    const fields = lists.flatMap((l) =>
      l.relationships
        .filter((r) => r.source_blueprint === "blueprints/dependency")
        .map((r) => r.field),
    );
    assert.deepEqual(fields.sort(), ["source", "target"]);
  }
});

test("warning rules are manual and hourly, never enforcing", async () => {
  assert.equal(manifest.resources.rules.length, 5);
  for (const r of manifest.resources.rules) {
    const rule = parse(await read(`pack/${r.path}`));
    assert.equal(rule.severity, "warning");
    assert.equal(rule.enforcement, undefined);
    assert.deepEqual(
      rule.triggers.map((t) => t.type),
      ["manual", "schedule"],
    );
  }
});

test("English references and blueprint plurals are complete", async () => {
  const entries = (await json("pack/workspace/lexicon.json")).languages[0]
    .entries;
  for (const model of Object.values(models)) {
    for (const match of JSON.stringify(model).matchAll(/\{\{([^{}]+)\}\}/g)) {
      const [key, context] = match[1].split("|");
      if (match[1] === model.name.slice(2, -2)) continue;
      assert.ok(
        entries.some(
          (e) => e.key === key && (e.context ?? undefined) === context,
        ),
        match[1],
      );
    }
    const name = model.name.slice(2, -2);
    for (const plural_category of ["one", "other"])
      assert.ok(
        entries.some(
          (e) => e.key === name && e.plural_category === plural_category,
        ),
        `${name}/${plural_category}`,
      );
  }
});

test("ten synthetic samples form a DAG with an ownerless app, unknown license and verified/unverified edges", () => {
  assert.equal(dataset.records.length, 10);
  const seen = new Set();
  for (const e of dataset.records) {
    assert.equal(e.files, undefined);
    for (const r of e.relationships)
      for (const t of r.targets) assert.ok(seen.has(t), `${e.key} → ${t}`);
    seen.add(e.key);
    for (const f of e.facts) {
      assert.doesNotMatch(f.attribute, /lifecycle$/);
      assert.doesNotMatch(String(f.value), /https?:\/\/|@|user:|team:/);
    }
  }
  const flat = (key) =>
    Object.fromEntries(
      dataset.records
        .find((e) => e.key === `sample-records/${key}`)
        .facts.map((f) => [f.attribute.split("/").pop(), f.value]),
    );
  assert.equal(flat("reporting").ownership_status, "unassigned");
  assert.equal(flat("reporting").license_review, "unknown");
  assert.equal(flat("checkout-pricing").verification, "verified");
  assert.equal(flat("pricing-identity").verification, "unverified");
});
