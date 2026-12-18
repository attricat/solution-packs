import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parse } from "yaml";
import Ajv from "ajv";
import Ajv2020 from "ajv/dist/2020.js";
const read = async (p) =>
  readFile(new URL(`../pack/${p}`, import.meta.url), "utf8");
const json = async (p) => JSON.parse(await read(p));
const names = [
  "asset",
  "location",
  "maintenance-plan",
  "work-order",
  "inspection",
  "spare-part",
  "part-usage",
];
const models = Object.fromEntries(
  await Promise.all(
    names.map(async (n) => [n, parse(await read(`blueprints/${n}.yaml`))]),
  ),
);
const manifest = await json("solution-pack.template.json"),
  samples = (await json("sample-data/sample-data.json")).records;
const ajv = new Ajv({ strict: false });
const statusValidator = new Ajv2020({ strict: false }).compile(
  JSON.parse(
    await readFile(
      new URL("../contracts/status-control-v1.schema.json", import.meta.url),
      "utf8",
    ),
  ),
);
const principalValidator = new Ajv2020({ strict: false }).compile(
  JSON.parse(
    await readFile(
      new URL(
        "../contracts/principal-attribute-v1.schema.json",
        import.meta.url,
      ),
      "utf8",
    ),
  ),
);
const attribute = (b, k) => models[b].attributes.find((a) => a.code === k),
  recordSchema = (b) => JSON.parse(models[b].record_schema);
const status = (b, k) =>
  JSON.parse(attribute(b, k).value_schema)["x-attricat-status"];
test("standalone MRO has seven concepts, five rules, six searches and no implicit integrations", () => {
  assert.equal(manifest.id, "attricat.mro");
  assert.equal(manifest.resources.blueprints.length, 7);
  assert.equal(manifest.resources.rules.length, 5);
  assert.equal(manifest.resources.saved_searches.length, 6);
  for (const key of ["contexts", "workflows", "extensions"])
    assert.equal(manifest.resources[key], undefined);
  assert.equal(manifest.prerequisites, undefined);
  assert.equal(
    manifest.resources.sample_data.files[0].path,
    "sample-data/files/technical-note.txt",
  );
});
test("physical parents are default-only typed single-parent trees, not contexts", () => {
  for (const model of ["asset", "location"]) {
    const a = attribute(model, "parent");
    assert.equal(a.tree, true);
    assert.equal(a.cardinality, "one");
    assert.equal(a.context_editable, "default");
    assert.equal(a.target_blueprint, `blueprints/${model}`);
  }
  assert.equal(
    attribute("asset", "location").target_blueprint,
    "blueprints/location",
  );
  assert.ok(recordSchema("asset").required.includes("location"));
  assert.equal(recordSchema("asset").properties.location.minItems, 1);
});
test("six required business identities use native family uniqueness and default text normalization", () => {
  for (const [b, field] of [
    ["asset", "asset_code"],
    ["location", "location_code"],
    ["maintenance-plan", "plan_code"],
    ["work-order", "order_code"],
    ["inspection", "inspection_code"],
    ["spare-part", "part_reference"],
  ]) {
    assert.equal(models[b].unique_keys.length, 1);
    assert.deepEqual(models[b].unique_keys[0].attributes, [field]);
    assert.notEqual(models[b].unique_keys[0].case_sensitive, true);
    assert.ok(recordSchema(b).required.includes(field));
  }
  assert.equal(
    models["part-usage"].unique_keys,
    undefined,
    "Repeated usage records are not silently deduplicated",
  );
});
test("nonblank bounded descriptions and enum units reject invalid scalar inputs", () => {
  for (const [b, field] of [
    ["asset", "name"],
    ["work-order", "instructions"],
    ["inspection", "findings"],
  ]) {
    const v = ajv.compile(JSON.parse(attribute(b, field).value_schema));
    assert.equal(v(""), false);
    assert.equal(v("  "), false);
    assert.equal(v("x".repeat(2001)), false);
    assert.equal(v("Sample text"), true);
  }
  const unit = ajv.compile(
    JSON.parse(attribute("spare-part", "unit").value_schema),
  );
  assert.equal(unit("each"), true);
  assert.equal(unit("unknown"), false);
  const q = ajv.compile(
    JSON.parse(attribute("part-usage", "quantity").value_schema),
  );
  for (const n of [0, -1, 1000001]) assert.equal(q(n), false);
  assert.equal(q(0.5), true);
  assert.equal(q(2), true);
});
test("all native status metadata validates without optional controlled-record policies", () => {
  for (const [b, k] of [
    ["asset", "operational_state"],
    ["maintenance-plan", "plan_state"],
    ["work-order", "order_state"],
    ["inspection", "outcome"],
  ]) {
    const s = status(b, k);
    assert.equal(
      statusValidator(s),
      true,
      JSON.stringify(statusValidator.errors),
    );
    assert.deepEqual(
      s.options.map((o) => o.code),
      JSON.parse(attribute(b, k).value_schema).enum,
    );
    for (const o of s.options) {
      assert.equal(o.lock, undefined);
      assert.equal(o.approval, undefined);
      assert.equal(o.retention_days, undefined);
    }
    for (const edge of s.transitions ?? []) {
      assert.equal(edge.permission, undefined);
      assert.equal(edge.roles, undefined);
      assert.equal(edge.separate_from, undefined);
    }
  }
});
test("lifecycle initial and terminal edges cannot be weakened by sample imports", () => {
  for (const [b, k, initial, terminal] of [
    ["asset", "operational_state", "active", "retired"],
    ["maintenance-plan", "plan_state", "draft", "retired"],
    ["work-order", "order_state", "open", "completed"],
  ]) {
    const s = status(b, k);
    assert.deepEqual(
      s.transitions.filter((t) => t.from === null),
      [{ from: null, to: initial }],
    );
    assert.ok(!s.transitions.some((t) => t.from === terminal));
    assert.ok(s.transitions.every((t) => t.to !== null));
    assert.ok(recordSchema(b).required.includes(k));
  }
  assert.equal(
    status("inspection", "outcome").transitions,
    undefined,
    "Inspection outcomes are not a controlled approval lifecycle",
  );
  assert.equal(
    status("work-order", "order_state").transitions.filter(
      (t) => t.from === "cancelled",
    ).length,
    0,
  );
});
test("portable assignment schemas declare no IDs, defaults or actor-based authorization", () => {
  for (const [b, k] of [
    ["maintenance-plan", "responsible"],
    ["work-order", "assignee"],
    ["inspection", "inspector"],
  ]) {
    const a = attribute(b, k),
      s = JSON.parse(a.value_schema);
    assert.equal(
      principalValidator(s["x-attricat-principal"]),
      true,
      JSON.stringify(principalValidator.errors),
    );
    assert.deepEqual(s["x-attricat-principal"].kinds, ["user", "team"]);
    assert.equal(a.default_value, undefined);
    assert.equal(s.enum, undefined);
  }
  assert.ok(recordSchema("inspection").required.includes("inspector"));
});
test("drafts can be unassigned but operational states and completion need explicit facts", () => {
  const v = ajv.compile(recordSchema("work-order")),
    open = {
      order_code: "X",
      title: "Sample",
      instructions: "Sample steps",
      due_date: "2026-09-30",
      priority: "normal",
      asset: ["asset"],
      order_state: "open",
    };
  assert.equal(v(open), true);
  assert.equal(v({ ...open, order_state: "in_progress" }), false);
  const progress = {
    ...open,
    order_state: "in_progress",
    assignee: "user:runtime",
    started_on: "2026-09-29",
  };
  assert.equal(v(progress), true);
  assert.equal(v({ ...progress, order_state: "completed" }), false);
  assert.equal(
    v({
      ...progress,
      order_state: "completed",
      completed_on: "2026-09-30",
      completion_summary: "Sample completion",
    }),
    true,
  );
  assert.equal(v({ ...open, order_state: "cancelled" }), false);
  assert.equal(
    v({
      ...open,
      order_state: "cancelled",
      cancellation_reason: "Sample reason",
    }),
    true,
  );
  const p = ajv.compile(recordSchema("maintenance-plan")),
    draft = {
      plan_code: "P",
      name: "Sample",
      instructions: "Steps",
      asset: ["asset"],
      plan_state: "draft",
    };
  assert.equal(p(draft), true);
  assert.equal(p({ ...draft, plan_state: "active" }), false);
  assert.equal(
    p({ ...draft, plan_state: "active", responsible: "team:runtime" }),
    true,
  );
});
test("direct asset agreement, completion chronology and part-unit consistency use shipped checks", () => {
  const work = recordSchema("work-order")["x-attricat-checks"];
  assert.ok(
    work.some(
      (c) =>
        c.predicate.type === "compare" &&
        c.predicate.attribute_code === "completed_on" &&
        c.predicate.other_attribute_code === "started_on" &&
        c.predicate.op === "gte",
    ),
  );
  for (const b of ["work-order", "inspection"]) {
    const c = recordSchema(b)["x-attricat-checks"].find(
      (c) => c.predicate.type === "linked",
    );
    assert.equal(c.predicate.predicate.attribute_code, "asset");
    assert.equal(c.predicate.predicate.subject_attribute_code, "asset");
  }
  const unit = recordSchema("part-usage")["x-attricat-checks"][0].predicate;
  assert.equal(unit.relationship_code, "spare_part");
  assert.equal(unit.predicate.subject_attribute_code, "unit");
});
test("all facts are default-only, relationships are typed and required links cannot be empty", () => {
  for (const b of Object.values(models)) {
    for (const a of b.attributes) {
      assert.ok(a.name);
      assert.equal(a.context_editable, "default");
      if (a.value_type === "relationship")
        assert.match(a.target_blueprint, /^blueprints\//);
    }
    const s = JSON.parse(b.record_schema);
    for (const a of b.attributes.filter(
      (a) => a.value_type === "relationship" && s.required.includes(a.code),
    ))
      assert.equal(s.properties[a.code].minItems, 1);
  }
});
test("native layouts include incoming history, priority/status/assignment tables and Markdown fields", () => {
  for (const b of Object.values(models))
    for (const key of ["dropdown_option", "detail", "table"])
      assert.ok(b.views[key]);
  for (const field of ["order_state", "assignee", "due_date"])
    assert.ok(
      models["work-order"].views.table.columns.some((c) => c.field === field),
    );
  const incoming = models.asset.views.detail.children
    .filter((c) => c.type === "incoming_relationship_list")
    .flatMap((c) => c.relationships.map((r) => r.source_blueprint));
  for (const source of [
    "asset",
    "maintenance-plan",
    "work-order",
    "inspection",
  ])
    assert.ok(incoming.includes(`blueprints/${source}`));
  assert.ok(
    models["work-order"].views.detail.children.some(
      (c) =>
        c.field === "instructions" &&
        c.component?.id === "attricat.markdown_display",
    ),
  );
});
test("live warnings and portable assigned-to-me queue do not generate work or claim overdue-only searches", async () => {
  for (const ref of manifest.resources.rules) {
    const r = parse(await read(ref.path));
    assert.equal(r.enabled, true);
    assert.equal(r.severity, "warning");
    assert.ok(r.triggers.some((t) => t.type === "schedule"));
    assert.ok(r.triggers.some((t) => t.type === "manual"));
    assert.equal(r.enforcement, undefined);
  }
  const mine = await json("saved-searches/my-work.json");
  assert.deepEqual(mine.state.attributeFilters, [
    { field: "assignee", operator: "eq", value: "@me" },
  ]);
  const due = parse(await read("rules/work-order-due.yaml"));
  assert.ok(JSON.stringify(due.predicate).includes("completed"));
  assert.ok(JSON.stringify(due.predicate).includes("cancelled"));
  assert.ok(JSON.stringify(due.predicate).includes("relative_date"));
});
test("eight fictional samples form a DAG, omit principal identities and declare harmless native media", async () => {
  assert.equal(samples.length, 8);
  assert.ok(
    !JSON.stringify(samples).match(
      /[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/i,
    ),
  );
  const byKey = new Map(samples.map((e) => [e.key, e])),
    active = new Set(),
    done = new Set();
  function visit(k) {
    assert.ok(!active.has(k));
    if (done.has(k)) return;
    assert.ok(byKey.has(k));
    active.add(k);
    for (const r of byKey.get(k).relationships)
      for (const t of r.targets) visit(t);
    active.delete(k);
    done.add(k);
  }
  for (const k of byKey.keys()) visit(k);
  for (const e of samples) {
    assert.ok(
      e.facts.every(
        (f) =>
          !["responsible", "assignee", "inspector"].includes(
            f.attribute.split("/").at(-1),
          ),
      ),
    );
    assert.notEqual(e.blueprint, "blueprints/inspection");
  }
  const file = samples.find((e) => e.key === "sample-records/compressor")
    .files[0].files[0];
  assert.equal(file.path, "sample-data/files/technical-note.txt");
  assert.equal(file.media_type, "text/plain");
  assert.match(await read(file.path), /Not an operating instruction/);
});
test("English references, qualified MRO concepts and deliberate plurals are complete", async () => {
  const entries = (await json("workspace/lexicon.json")).languages.find(
    (l) => l.language === "en",
  ).entries;
  for (const b of Object.values(models))
    for (const m of JSON.stringify(b).matchAll(/\{\{([^{}]+)\}\}/g)) {
      const [key, context] = m[1].split("|");
      assert.ok(
        entries.some((e) => e.key === key && e.context === context),
        m[1],
      );
    }
  for (const key of ["Asset", "Location", "Inspection"])
    for (const plural_category of ["one", "other"])
      assert.ok(
        entries.some(
          (e) =>
            e.key === key &&
            e.context === "mro" &&
            e.plural_category === plural_category,
        ),
      );
  assert.equal(
    entries.find((e) => e.key === "Part usage" && e.plural_category === "other")
      .text,
    "Part usage records",
  );
});
