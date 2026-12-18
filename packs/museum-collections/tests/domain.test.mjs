import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parse } from "yaml";
import Ajv2020 from "ajv/dist/2020.js";
const root = new URL("../", import.meta.url);
const read = (p) => readFile(new URL(p, root), "utf8");
const json = async (p) => JSON.parse(await read(p));
const owned = [
  "party",
  "collection-location",
  "classification",
  "creator",
  "accession",
  "collection-object",
  "attribution",
  "provenance-event",
  "exhibition",
  "loan",
  "movement",
  "condition-report",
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
const status = (code, field) =>
  JSON.parse(attr(code, field).value_schema)["x-attricat-status"];
const edge = (code, field, from, to) =>
  status(code, field).transitions.find((t) => t.from === from && t.to === to);
const statusSchema = new Ajv2020({ strict: false }).compile(
  await json("contracts/status-control-v1.schema.json"),
);
const GRAPHS = {
  accession: ["accession_state", "draft"],
  "collection-object": ["object_state", "registered"],
  "provenance-event": ["event_state", "draft"],
  exhibition: ["exhibition_state", "draft"],
  loan: ["loan_state", "draft"],
  movement: ["movement_state", "planned"],
  "condition-report": ["report_state", "draft"],
};

test("twelve standalone models, default-context facts, no prerequisites, contexts or workflows", () => {
  assert.deepEqual(
    manifest.resources.blueprints.map((b) => b.key),
    owned.map((code) => `blueprints/${code}`),
  );
  assert.equal(manifest.prerequisites, undefined);
  assert.equal(manifest.resources.contexts, undefined);
  assert.equal(manifest.resources.workflows, undefined);
  for (const model of Object.values(models))
    for (const a of model.attributes)
      assert.equal(a.context_editable, "default", `${model.code}.${a.code}`);
});

test("business numbers are required normalized unique keys", () => {
  const expected = {
    "collection-location": ["location_code"],
    classification: ["term_code"],
    accession: ["accession_number"],
    "collection-object": ["object_number"],
    exhibition: ["exhibition_code"],
    loan: ["loan_number"],
    "condition-report": ["report_number"],
  };
  for (const [code, fields] of Object.entries(expected)) {
    assert.deepEqual(
      models[code].unique_keys.map((k) => k.attributes),
      [fields],
    );
    for (const f of fields) assert.ok(schema(code).required.includes(f));
  }
});

test("lifecycle graphs are valid, start explicitly and never clear", () => {
  for (const [code, [field, initial]] of Object.entries(GRAPHS)) {
    const s = status(code, field);
    assert.equal(statusSchema(s), true, JSON.stringify(statusSchema.errors));
    assert.deepEqual(
      s.transitions.filter((t) => t.from === null).map((t) => t.to),
      [initial],
    );
    assert.ok(s.transitions.every((t) => t.to !== null));
    assert.equal(attr(code, field).default_value, initial);
    assert.ok(schema(code).required.includes(field));
  }
  const assessment = status("attribution", "assessment");
  assert.equal(statusSchema(assessment), true);
  assert.equal(
    assessment.transitions,
    undefined,
    "Assessment is presentation, not a workflow",
  );
});

test("recording, verification, activation, closure, reopening and deaccession require publication permission", () => {
  for (const [code, field, from, to] of [
    ["accession", "accession_state", "draft", "recorded"],
    ["accession", "accession_state", "recorded", "draft"],
    ["collection-object", "object_state", "registered", "accessioned"],
    ["collection-object", "object_state", "accessioned", "deaccessioned"],
    ["provenance-event", "event_state", "draft", "verified"],
    ["provenance-event", "event_state", "verified", "draft"],
    ["loan", "loan_state", "scheduled", "active"],
    ["loan", "loan_state", "returned", "closed"],
    ["loan", "loan_state", "scheduled", "cancelled"],
    ["condition-report", "report_state", "completed", "draft"],
  ])
    assert.equal(
      edge(code, field, from, to).permission,
      "records.publish",
      `${code} ${from}->${to}`,
    );
  for (const [code, field, from, to] of [
    ["exhibition", "exhibition_state", "draft", "scheduled"],
    ["movement", "movement_state", "planned", "completed"],
    ["condition-report", "report_state", "draft", "completed"],
  ])
    assert.equal(edge(code, field, from, to).permission, undefined);
});

test("final records lock; active and returned loans freeze their agreed terms", () => {
  const lock = (code, field, option) =>
    status(code, field).options.find((o) => o.code === option).lock;
  for (const [code, field, option] of [
    ["accession", "accession_state", "recorded"],
    ["provenance-event", "event_state", "verified"],
    ["movement", "movement_state", "completed"],
    ["condition-report", "report_state", "completed"],
    ["loan", "loan_state", "closed"],
    ["exhibition", "exhibition_state", "closed"],
  ])
    assert.equal(lock(code, field, option), "all", `${code}.${option}`);
  assert.ok(lock("loan", "loan_state", "active").includes("objects"));
  assert.ok(lock("loan", "loan_state", "returned").includes("actual_return"));
  assert.deepEqual(lock("collection-object", "object_state", "deaccessioned"), [
    "object_number",
    "accession",
    "deaccession_reason",
  ]);
});

test("cross-record gates and consistency checks are declared", () => {
  const conditions = (code, field, from, to) =>
    edge(code, field, from, to).conditions.map((c) => c.code);
  assert.ok(
    conditions(
      "collection-object",
      "object_state",
      "registered",
      "accessioned",
    ).includes("recorded-accession"),
  );
  assert.ok(
    conditions("loan", "loan_state", "scheduled", "active").includes(
      "outgoing-condition",
    ),
  );
  assert.deepEqual(conditions("loan", "loan_state", "returned", "closed"), [
    "return-condition",
    "movements-completed",
  ]);
  const checks = (code) => schema(code)["x-attricat-checks"].map((c) => c.code);
  assert.deepEqual(checks("loan"), [
    "expected-order",
    "return-order",
    "distinct-parties",
    "exhibition-within-loan",
  ]);
  assert.deepEqual(checks("movement"), ["distinct-locations", "loan-object"]);
  assert.deepEqual(checks("condition-report"), ["loan-object"]);
  assert.deepEqual(checks("provenance-event"), [
    "date-range",
    "distinct-parties",
  ]);
  const membership = schema("movement")["x-attricat-checks"][1].predicate;
  assert.equal(membership.quantifier, "none");
  assert.equal(membership.predicate.op, "disjoint");
  assert.match(
    JSON.stringify(schema("collection-object").allOf),
    /"custody":\{"const":"borrowed"\}.*"accession":\{"maxItems":0\}/,
  );
});

test("photographs are image-only and evidence files use exact MIME policies", () => {
  for (const code of ["collection-object", "condition-report"]) {
    const f = attr(code, "photographs");
    assert.equal(f.image_only, true);
    assert.deepEqual(f.allowed_mime_groups, ["image"]);
  }
  const evidence = attr("accession", "evidence_files");
  assert.deepEqual(evidence.allowed_mime_groups, [
    "application/pdf",
    "text/plain",
    "image",
  ]);
  assert.ok(!JSON.stringify(models).includes('"document"]'));
});

test("display labels use only non-sensitive identifiers", () => {
  for (const model of Object.values(models))
    for (const field of model.views.dropdown_option.fields)
      assert.doesNotMatch(
        field,
        /legal_basis|evidence|findings|notes|narrative|rationale/,
      );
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

test("queues use literal scalar filters", async () => {
  assert.equal(manifest.resources.saved_searches.length, 7);
  for (const s of manifest.resources.saved_searches) {
    const filters = (await json(`pack/${s.path}`)).state.attributeFilters;
    assert.ok(filters.every((f) => f.operator === "eq"));
  }
});

test("English references and blueprint plurals are complete", async () => {
  const entries = (await json("pack/workspace/lexicon.json")).languages.find(
    (l) => l.language === "en",
  ).entries;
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

test("nineteen synthetic initial-state samples form a same-file DAG without files, contacts or principals", () => {
  assert.equal(dataset.classification, "synthetic");
  assert.equal(dataset.records.length, 19);
  const seen = new Set();
  for (const row of dataset.records) {
    assert.equal(row.files, undefined);
    for (const relation of row.relationships)
      for (const target of relation.targets)
        assert.ok(seen.has(target), `${row.key} must follow ${target}`);
    seen.add(row.key);
    for (const fact of row.facts) {
      assert.doesNotMatch(fact.attribute, /_state$|\/assessment$/);
      assert.doesNotMatch(
        String(fact.value),
        /https?:\/\/|@|user:|team:|\d{7,}/,
      );
    }
  }
  const borrowed = dataset.records.find(
    (e) => e.key === "sample-records/bowl",
  );
  assert.ok(
    !borrowed.relationships.some((r) => r.attribute.endsWith("/accession")),
  );
  const attributions = dataset.records.filter(
    (e) => e.blueprint === "blueprints/attribution",
  );
  assert.equal(attributions.length, 2, "competing attributions stay separate");
});
