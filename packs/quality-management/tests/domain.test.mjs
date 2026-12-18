import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { parse } from "yaml";
import Ajv from "ajv";
import Ajv2020 from "ajv/dist/2020.js";
const root = new URL("../", import.meta.url);
const read = (p) => readFile(new URL(p, root), "utf8");
const json = async (p) => JSON.parse(await read(p));
const owned = [
  "specification",
  "inspection",
  "test-result",
  "nonconformance",
  "corrective-action",
];
const shared = [
  "product",
  "product_revision",
  "bom",
  "bom_item",
  "material",
  "supplier",
];
const models = Object.fromEntries(
  await Promise.all(
    [...shared, ...owned].map(async (code) => [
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
const states = {
  specification: ["specification_state", "draft"],
  inspection: ["inspection_state", "planned"],
  "test-result": ["result_state", "draft"],
  nonconformance: ["nc_state", "open"],
  "corrective-action": ["action_state", "open"],
};
const ajv = new Ajv({ strict: false });
const statusSchema = new Ajv2020({ strict: false }).compile(
  await json("contracts/status-control-v1.schema.json"),
);
const principalSchema = new Ajv2020({ strict: false }).compile(
  await json("contracts/principal-attribute-v1.schema.json"),
);
const sample = (key) =>
  dataset.records.find((e) => e.key === `sample-records/${key}`);
function flat(row) {
  const code = row.blueprint.split("/")[1];
  return {
    ...Object.fromEntries(
      models[code].attributes
        .filter((a) => a.default_value !== undefined)
        .map((a) => [a.code, a.default_value]),
    ),
    ...Object.fromEntries(
      row.facts.map((f) => [f.attribute.split("/").at(-1), f.value]),
    ),
    ...Object.fromEntries(
      row.relationships.map((r) => [r.attribute.split("/").at(-1), r.targets]),
    ),
  };
}

test("five local concepts reuse the exact six-definition PLM closure without integrations", async () => {
  assert.equal(manifest.id, "attricat.quality-management");
  assert.equal(manifest.resources.blueprints.length, 11);
  assert.equal(manifest.resources.rules.length, 7);
  assert.equal(manifest.resources.saved_searches.length, 8);
  for (const key of ["contexts", "workflows", "extensions"])
    assert.equal(manifest.resources[key], undefined);
  assert.equal(manifest.resources.sample_data.files, undefined);
  const provenance = await json("docs/shared-blueprints.json");
  assert.equal(provenance.blueprints.length, 6);
  for (const code of shared) {
    const resource = manifest.resources.blueprints.find(
      (b) => b.key === `blueprints/${code}`,
    );
    assert.deepEqual(resource.reuse, {
      prerequisite: "prerequisites/plm",
      blueprint: `blueprints/${code}`,
    });
    assert.equal(
      createHash("sha256")
        .update(await read(`pack/blueprints/${code}.yaml`))
        .digest("hex"),
      provenance.blueprints.find((b) => b.key === resource.key).sha256,
    );
  }
  for (const code of owned)
    assert.equal(
      manifest.resources.blueprints.find((b) => b.key === `blueprints/${code}`)
        .reuse,
      undefined,
    );
  assert.equal(manifest.prerequisites[0].id, "attricat.plm");
});

test("business revisions and record identities have required normalized family unique keys", () => {
  const fields = {
    specification: ["specification_code", "revision_label"],
    inspection: ["inspection_code"],
    "test-result": ["result_code"],
    nonconformance: ["nc_code"],
    "corrective-action": ["action_code"],
  };
  for (const [code, keys] of Object.entries(fields)) {
    assert.equal(models[code].unique_keys.length, 1);
    assert.deepEqual(models[code].unique_keys[0].attributes, keys);
    assert.notEqual(models[code].unique_keys[0].case_sensitive, true);
    for (const key of keys) assert.ok(schema(code).required.includes(key));
  }
});

test("all operational facts use the default context and typed dates and bounded numbers", () => {
  for (const code of owned)
    for (const a of models[code].attributes)
      assert.equal(a.context_editable, "default", `${code}.${a.code}`);
  for (const [code, field] of [
    ["inspection", "inspection_date"],
    ["inspection", "completed_on"],
    ["corrective-action", "opened_on"],
    ["corrective-action", "due_date"],
    ["corrective-action", "closed_on"],
  ])
    assert.equal(attr(code, field).value_type, "date");
  for (const [code, field] of [
    ["specification", "lower_limit"],
    ["specification", "upper_limit"],
    ["test-result", "measurement"],
    ["test-result", "snapshot_lower"],
    ["test-result", "snapshot_upper"],
  ]) {
    const validate = ajv.compile(JSON.parse(attr(code, field).value_schema));
    assert.equal(validate(0), true);
    assert.equal(validate(-1), true);
    assert.equal(validate(1e12 + 1), false);
    assert.equal(validate("10.6"), false);
  }
});

test("native status contracts have only explicit initial and permissioned correction edges", () => {
  for (const [code, [field, initial]] of Object.entries(states)) {
    const value = status(code, field);
    assert.equal(
      statusSchema(value),
      true,
      JSON.stringify(statusSchema.errors),
    );
    assert.equal(attr(code, field).default_value, initial);
    assert.deepEqual(
      value.transitions.filter((t) => t.from === null).map((t) => t.to),
      [initial],
    );
    assert.ok(value.transitions.every((t) => t.to !== null));
    for (const edge of value.transitions.filter((t) =>
      ["correct", "return", "replan"].includes(t.code),
    ))
      assert.equal(edge.permission, "records.publish");
    for (const option of value.options) {
      assert.equal(option.approval, undefined);
      assert.equal(option.retention_days, undefined);
    }
  }
  // Outcome is a recorded fact, not a lifecycle: a plain enum that samples may set.
  assert.equal(status("test-result", "outcome"), undefined);
});

test("fixed specifications and finalized records lock content, not an invented certification", () => {
  for (const [code, field, finals] of [
    ["specification", "specification_state", ["active", "superseded"]],
    ["inspection", "inspection_state", ["completed"]],
    ["test-result", "result_state", ["recorded"]],
    ["nonconformance", "nc_state", ["resolved"]],
    ["corrective-action", "action_state", ["closed"]],
  ]) {
    const value = status(code, field);
    for (const state of finals)
      assert.equal(value.options.find((o) => o.code === state).lock, "all");
  }
  const inspection = status("inspection", "inspection_state");
  assert.deepEqual(
    inspection.options.find((o) => o.code === "in_progress").lock,
    [
      "inspection_code",
      "product_revision",
      "supplier",
      "lot_reference",
      "specification",
      "inspection_date",
    ],
  );
  assert.equal(
    status("specification", "specification_state").transitions.some(
      (t) => t.from === "superseded",
    ),
    false,
    "Specification correction uses a new business revision",
  );
});

test("responsibility and reviewer fields are real user/team principals with no seeded IDs", () => {
  for (const [code, fields] of [
    ["inspection", ["inspector"]],
    ["nonconformance", ["reviewer"]],
    ["corrective-action", ["responsible", "reviewer"]],
  ])
    for (const field of fields) {
      const value = JSON.parse(attr(code, field).value_schema)[
        "x-attricat-principal"
      ];
      assert.equal(principalSchema(value), true);
      assert.deepEqual(value.kinds, ["user", "team"]);
      assert.equal(attr(code, field).default_value, undefined);
    }
  for (const row of dataset.records)
    for (const fact of row.facts)
      assert.doesNotMatch(
        fact.attribute,
        /\/(responsible|reviewer|inspector)$/,
      );
});

test("conditional completeness enforces recorded evidence and measurement or inconclusive explanation", () => {
  const validate = ajv.compile(schema("test-result"));
  const row = { ...flat(sample("failed-result")), result_state: "recorded" };
  assert.equal(validate(row), true);
  for (const key of [
    "snapshot_code",
    "snapshot_revision",
    "snapshot_method",
    "snapshot_unit",
    "snapshot_lower",
    "snapshot_upper",
    "evidence",
    "measurement",
  ]) {
    const invalid = { ...row };
    delete invalid[key];
    assert.equal(validate(invalid), false, key);
  }
  const uncertain = { ...row, outcome: "inconclusive" };
  delete uncertain.measurement;
  assert.equal(validate(uncertain), false);
  uncertain.inconclusive_reason = "Sample unavailable instrument";
  assert.equal(validate(uncertain), true);
});

test("closing an action requires responsibility, reviewer and all local evidence", () => {
  const validate = ajv.compile(schema("corrective-action"));
  const row = {
    ...flat(sample("action")),
    action_state: "closed",
    responsible: "user:fixture",
    reviewer: "team:fixture",
    root_cause: "Sample cause",
    action_taken: "Sample adjustment",
    closure_evidence: "Sample recheck",
    closed_on: "2026-10-02",
  };
  assert.equal(validate(row), true);
  for (const key of [
    "responsible",
    "reviewer",
    "root_cause",
    "action_taken",
    "closure_evidence",
    "closed_on",
  ]) {
    const invalid = { ...row };
    delete invalid[key];
    assert.equal(validate(invalid), false, key);
  }
});

test("limits, inclusive pass and strictly outside fail are explicit enforcing predicates", () => {
  assert.deepEqual(schema("specification")["x-attricat-checks"][0].predicate, {
    type: "compare",
    attribute_code: "lower_limit",
    op: "lte",
    other_attribute_code: "upper_limit",
  });
  const checks = schema("test-result")["x-attricat-checks"];
  assert.deepEqual(
    checks
      .find((c) => c.code === "consistent-pass")
      .predicate.predicates[1].predicates.map((p) => p.op),
    ["gte", "lte"],
  );
  assert.deepEqual(
    checks
      .find((c) => c.code === "consistent-fail")
      .predicate.predicates[1].predicates.map((p) => p.op),
    ["lt", "gt"],
  );
  for (const [snapshot, source] of Object.entries({
    snapshot_code: "specification_code",
    snapshot_revision: "revision_label",
    snapshot_method: "method",
    snapshot_unit: "unit",
    snapshot_lower: "lower_limit",
    snapshot_upper: "upper_limit",
  }))
    assert.deepEqual(
      checks.find((c) => c.code === `matches-${snapshot}`).predicate,
      {
        type: "linked",
        relationship_code: "specification",
        predicate: {
          type: "compare",
          attribute_code: source,
          op: "eq",
          subject_attribute_code: snapshot,
        },
      },
    );
});

test("required typed links preserve traceability and failed results are the sole many-valued evidence relation", () => {
  const links = {
    specification: ["product_revision"],
    inspection: ["product_revision", "supplier", "specification"],
    "test-result": ["inspection", "specification"],
    nonconformance: ["inspection", "product_revision", "supplier"],
    "corrective-action": ["nonconformance"],
  };
  for (const [code, fields] of Object.entries(links))
    for (const field of fields) {
      assert.equal(attr(code, field).cardinality, "one");
      assert.ok(schema(code).required.includes(field));
      assert.equal(schema(code).properties[field].minItems, 1);
    }
  assert.equal(attr("nonconformance", "failed_results").cardinality, "many");
  assert.equal(
    schema("nonconformance").properties.failed_results.maxItems,
    200,
  );
  for (const [code, check] of [
    ["inspection", "specification-product"],
    ["test-result", "inspection-specification"],
    ["nonconformance", "inspection-product"],
    ["nonconformance", "inspection-supplier"],
    ["nonconformance", "failed-result-inspection"],
    ["nonconformance", "only-failures"],
  ])
    assert.ok(schema(code)["x-attricat-checks"].some((c) => c.code === check));
});

test("transition gates require active specifications, recorded results and closed related actions", () => {
  const start = status("inspection", "inspection_state").transitions.find(
    (t) => t.code === "start",
  );
  assert.equal(
    start.conditions.find((c) => c.code === "active-specification").predicate
      .predicate.value,
    "active",
  );
  const complete = status("inspection", "inspection_state").transitions.find(
    (t) => t.code === "complete",
  );
  assert.equal(complete.permission, "records.publish");
  assert.equal(
    complete.conditions.find((c) => c.code === "has-results").predicate.min,
    1,
  );
  assert.equal(
    complete.conditions.find((c) => c.code === "no-draft-results").predicate
      .max,
    0,
  );
  const resolve = status("nonconformance", "nc_state").transitions.find(
    (t) => t.code === "resolve",
  );
  assert.deepEqual(
    resolve.conditions.find((c) => c.code === "all-actions-closed").predicate,
    {
      type: "referenced_by",
      blueprint_code: "corrective-action",
      relationship_code: "nonconformance",
      max: 0,
      predicate: {
        type: "compare",
        attribute_code: "action_state",
        op: "ne",
        value: "closed",
      },
    },
  );
  const correction = status("test-result", "result_state").transitions.find(
    (t) => t.code === "correct",
  );
  assert.equal(correction.conditions[0].predicate.max, 0);
  assert.ok(
    schema("corrective-action")["x-attricat-checks"].some(
      (c) => c.code === "nonconformance-open",
    ),
  );
});

test("native views expose Markdown, typed links, incoming history and review tables", () => {
  for (const code of owned) {
    for (const name of ["dropdown_option", "detail", "table"])
      assert.ok(models[code].views[name]);
    assert.ok(models[code].views.table.columns.length > 1);
  }
  assert.ok(
    models.specification.views.detail.children.some(
      (c) => c.type === "incoming_relationship_list",
    ),
  );
  assert.ok(
    models.inspection.views.detail.children.some((c) =>
      c.relationships?.some(
        (r) => r.source_blueprint === "blueprints/test-result",
      ),
    ),
  );
  assert.ok(
    models.nonconformance.views.detail.children.some((c) =>
      c.relationships?.some(
        (r) => r.source_blueprint === "blueprints/corrective-action",
      ),
    ),
  );
  for (const [code, field] of [
    ["specification", "method"],
    ["test-result", "evidence"],
    ["nonconformance", "description"],
    ["corrective-action", "closure_evidence"],
  ]) {
    assert.equal(
      models[code].views.detail.children.find((c) => c.field === field)
        .component.id,
      "attricat.markdown_display",
    );
  }
});

test("literal review queues include strict presence and dynamic current-member filters", async () => {
  const unassigned = await json("pack/saved-searches/unassigned-actions.json");
  assert.deepEqual(unassigned.state.attributeFilters, [
    { field: "responsible", operator: "is_set", value: false },
  ]);
  for (const name of ["my-actions", "my-reviews"]) {
    const search = await json(`pack/saved-searches/${name}.json`);
    assert.ok(
      search.state.attributeFilters.some(
        (f) => f.operator === "eq" && f.value === "@me",
      ),
    );
  }
  for (const resource of manifest.resources.saved_searches) {
    const search = await json(`pack/${resource.path}`);
    assert.ok(search.state.blueprint.startsWith("blueprints/"));
    assert.equal(search.state.context, undefined);
  }
});

test("warning rules are manual and hourly, never update records or act as approvals", async () => {
  for (const resource of manifest.resources.rules) {
    const rule = parse(await read(`pack/${resource.path}`));
    assert.equal(rule.severity, "warning");
    assert.equal(rule.enabled, true);
    assert.ok(rule.predicate);
    assert.ok(rule.triggers.some((t) => t.type === "manual"));
    const scheduled = rule.triggers.find((t) => t.type === "schedule");
    assert.equal(scheduled.cron, "0 0 * * * *");
    assert.equal(scheduled.timezone, "UTC");
  }
});

test("English references and owned blueprint plurals are complete", async () => {
  const entries = (await json("pack/workspace/lexicon.json")).languages.find(
    (l) => l.language === "en",
  ).entries;
  for (const model of Object.values(models))
    for (const match of JSON.stringify(model).matchAll(/\{\{([^{}]+)\}\}/g)) {
      const [key, context] = match[1].split("|");
      assert.ok(
        entries.some((e) => e.key === key && e.context === context),
        match[1],
      );
    }
  for (const code of owned) {
    const key = models[code].name.slice(2, -2);
    for (const plural_category of ["one", "other"])
      assert.ok(
        entries.some(
          (e) => e.key === key && e.plural_category === plural_category,
        ),
        `${key}/${plural_category}`,
      );
  }
});

test("eight synthetic initial-state samples form a same-file DAG with no files or principals", () => {
  assert.equal(dataset.classification, "synthetic");
  assert.equal(dataset.records.length, 8);
  const seen = new Set();
  for (const row of dataset.records) {
    assert.equal(row.files, undefined);
    const code = row.blueprint.split("/")[1];
    for (const fact of row.facts) {
      assert.equal(fact.context, undefined);
      assert.doesNotMatch(
        String(fact.value),
        /https?:\/\/|user:[0-9a-f-]{36}|team:[0-9a-f-]{36}/i,
      );
    }
    for (const relation of row.relationships) {
      assert.equal(relation.context, undefined);
      for (const target of relation.targets)
        assert.ok(seen.has(target), `${row.key} must follow ${target}`);
    }
    seen.add(row.key);
    if (states[code]) assert.equal(flat(row)[states[code][0]], states[code][1]);
  }
  const result = flat(sample("failed-result"));
  assert.equal(result.measurement, 10.6);
  assert.equal(result.snapshot_lower, 9.8);
  assert.equal(result.snapshot_upper, 10.2);
  assert.equal(result.outcome, "fail");
  // Samples cannot set statuses or principals; the host applies initial states.
  for (const row of dataset.records)
    for (const fact of row.facts)
      assert.doesNotMatch(
        fact.attribute,
        /_state$|responsible|reviewer|inspector/,
      );
});
