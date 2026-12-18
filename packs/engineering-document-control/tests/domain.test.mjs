import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parse } from "yaml";
import Ajv2020 from "ajv/dist/2020.js";
const root = new URL("../", import.meta.url);
const read = (p) => readFile(new URL(p, root), "utf8");
const json = async (p) => JSON.parse(await read(p));
const owned = [
  "document",
  "document-revision",
  "change-request",
  "approval",
  "transmittal",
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
const STATES = {
  "document-revision": [
    "revision_state",
    ["draft", "in_review", "approved", "released", "superseded"],
  ],
  "change-request": [
    "cr_state",
    ["open", "under_review", "accepted", "rejected", "implemented"],
  ],
  approval: ["decision", ["pending", "approved", "rejected"]],
  transmittal: ["transmittal_state", ["draft", "sent", "cancelled"]],
};
const CONTENT = [
  "revision_label",
  "title",
  "change_summary",
  "document",
  "predecessor",
  "change_request",
  "principal_file",
];

test("five standalone local models with no prerequisites, contexts, workflows or extensions", () => {
  assert.deepEqual(
    manifest.resources.blueprints.map((b) => b.key),
    owned.map((code) => `blueprints/${code}`),
  );
  assert.equal(manifest.prerequisites, undefined);
  assert.equal(manifest.resources.contexts, undefined);
  assert.equal(manifest.resources.workflows, undefined);
  assert.ok(manifest.resources.blueprints.every((b) => !b.reuse));
  for (const model of Object.values(models))
    for (const a of model.attributes)
      assert.equal(a.context_editable, "default", `${model.code}.${a.code}`);
});

test("business identities are required, normalized unique keys", () => {
  const keys = Object.fromEntries(
    owned.map((code) => [
      code,
      models[code].unique_keys.map((k) => k.attributes),
    ]),
  );
  assert.deepEqual(keys.document, [["document_number"]]);
  assert.deepEqual(keys["document-revision"], [
    ["document", "revision_label"],
    ["current_release_of"],
  ]);
  assert.deepEqual(keys["change-request"], [["request_number"]]);
  assert.deepEqual(keys.approval, [["record_number"]]);
  assert.deepEqual(keys.transmittal, [["transmittal_number"]]);
  for (const code of owned)
    for (const k of models[code].unique_keys) {
      assert.equal(k.case_sensitive, undefined);
      for (const field of k.attributes.filter(
        (f) => f !== "current_release_of",
      ))
        assert.ok(schema(code).required.includes(field), `${code}.${field}`);
    }
});

test("every status is a valid explicit graph with only declared initial edges and no clearing", () => {
  for (const [code, [field, states]] of Object.entries(STATES)) {
    const s = status(code, field);
    assert.equal(statusSchema(s), true, JSON.stringify(statusSchema.errors));
    assert.deepEqual(
      s.options.map((o) => o.code),
      states,
    );
    assert.deepEqual(
      s.transitions.filter((t) => t.from === null).map((t) => t.to),
      [states[0]],
    );
    assert.ok(s.transitions.every((t) => t.to !== null));
    assert.equal(attr(code, field).default_value, states[0]);
    assert.ok(schema(code).required.includes(field));
  }
});

test("review, release, decisions and sending require publication permission and separation of duties", () => {
  for (const [code, field, from, to] of [
    ["document-revision", "revision_state", "in_review", "approved"],
    ["document-revision", "revision_state", "approved", "released"],
    ["document-revision", "revision_state", "released", "superseded"],
    ["document-revision", "revision_state", "in_review", "draft"],
    ["document-revision", "revision_state", "approved", "draft"],
    ["change-request", "cr_state", "under_review", "accepted"],
    ["change-request", "cr_state", "under_review", "rejected"],
    ["change-request", "cr_state", "accepted", "implemented"],
    ["approval", "decision", "pending", "approved"],
    ["approval", "decision", "pending", "rejected"],
    ["transmittal", "transmittal_state", "draft", "sent"],
  ])
    assert.equal(edge(code, field, from, to).permission, "records.publish");
  assert.deepEqual(
    edge("document-revision", "revision_state", "in_review", "approved")
      .separate_from,
    ["submit"],
  );
  for (const to of ["accepted", "rejected"])
    assert.deepEqual(
      edge("change-request", "cr_state", "under_review", to).separate_from,
      ["submit"],
    );
  assert.equal(
    edge("document-revision", "revision_state", "draft", "in_review")
      .permission,
    undefined,
  );
  assert.equal(
    status("document-revision", "revision_state").transitions.some(
      (t) => t.from === "released" && t.to !== "superseded",
    ),
    false,
  );
  assert.equal(
    status("document-revision", "revision_state").transitions.some(
      (t) => t.from === "superseded",
    ),
    false,
  );
});

test("approval binds the exact content and voids to Draft; release locks and retains the file", () => {
  const options = Object.fromEntries(
    status("document-revision", "revision_state").options.map((o) => [
      o.code,
      o,
    ]),
  );
  assert.deepEqual(options.in_review.lock, CONTENT);
  assert.deepEqual(options.approved.approval, {
    covers: CONTENT,
    void_to: "draft",
  });
  assert.equal(options.approved.lock, undefined);
  for (const code of ["released", "superseded"]) {
    assert.deepEqual(options[code].lock, [...CONTENT, "released_on"]);
    assert.ok(!options[code].lock.includes("current_release_of"));
  }
  assert.equal(options.released.retention_days, 3650);
  for (const [code, field, finals] of [
    ["approval", "decision", ["approved", "rejected"]],
    ["transmittal", "transmittal_state", ["sent", "cancelled"]],
    ["change-request", "cr_state", ["rejected", "implemented"]],
  ])
    for (const option of status(code, field).options)
      if (finals.includes(option.code)) assert.equal(option.lock, "all");
      else if (option.code !== "accepted") assert.equal(option.lock, undefined);
  // Accepting a request freezes what was requested, not the decision notes.
  assert.deepEqual(
    status("change-request", "cr_state").options.find(
      (o) => o.code === "accepted",
    ).lock,
    [
      "request_number",
      "title",
      "rationale",
      "document",
      "affected_revisions",
      "requested_on",
      "requested_by",
    ],
  );
});

test("single current release is a unique link required exactly while Released", () => {
  const s = schema("document-revision");
  assert.equal(
    attr("document-revision", "current_release_of").cardinality,
    "one",
  );
  assert.equal(
    attr("document-revision", "current_release_of").target_blueprint,
    "blueprints/document",
  );
  const rules = JSON.stringify(s.allOf);
  assert.match(rules, /"released_on","current_release_of"/);
  assert.match(rules, /"current_release_of":\{"maxItems":0\}/);
  assert.ok(
    s["x-attricat-checks"].some(
      (c) =>
        c.code === "current-release-document" &&
        c.predicate.other_attribute_code === "document",
    ),
  );
});

test("principal file is one PDF up to 16 MiB with an exact MIME policy", () => {
  const f = attr("document-revision", "principal_file");
  assert.equal(f.value_type, "file");
  assert.equal(f.cardinality, "one");
  assert.deepEqual(f.allowed_mime_groups, ["application/pdf"]);
  assert.deepEqual(f.allowed_extensions, ["pdf"]);
  assert.equal(f.max_bytes, 16 * 1024 * 1024);
});

test("linked scope checks, acyclic predecessors and transition gates are declared", () => {
  assert.equal(attr("document-revision", "predecessor").acyclic, true);
  const codes = (code) => schema(code)["x-attricat-checks"].map((c) => c.code);
  assert.deepEqual(codes("document-revision"), [
    "current-release-document",
    "predecessor-document",
    "change-request-document",
  ]);
  assert.deepEqual(codes("change-request"), [
    "affected-document",
    "requested-not-future",
  ]);
  const conditions = (code, field, from, to) =>
    edge(code, field, from, to).conditions.map((c) => c.code);
  assert.deepEqual(
    conditions("document-revision", "revision_state", "draft", "in_review"),
    [
      "required-principal_file",
      "required-change_summary",
      "accepted-change-request",
    ],
  );
  assert.deepEqual(
    conditions("document-revision", "revision_state", "in_review", "approved"),
    ["approved-review", "no-pending-review"],
  );
  assert.ok(
    conditions(
      "document-revision",
      "revision_state",
      "approved",
      "released",
    ).includes("release-not-future"),
  );
  assert.ok(
    conditions("transmittal", "transmittal_state", "draft", "sent").includes(
      "released-revision",
    ),
  );
  for (const to of ["approved", "rejected"])
    assert.ok(
      conditions("approval", "decision", "pending", to).includes(
        "revision-in-review",
      ),
    );
});

test("reviewers and requesters are real user/team principals; no IDs are shipped", () => {
  for (const [code, field] of [
    ["approval", "reviewer"],
    ["change-request", "requested_by"],
  ])
    assert.deepEqual(
      JSON.parse(attr(code, field).value_schema)["x-attricat-principal"],
      { version: 1, kinds: ["user", "team"] },
    );
  assert.doesNotMatch(
    JSON.stringify(dataset),
    /user:[0-9a-f-]{36}|team:[0-9a-f-]{36}|https?:\/\//i,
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

test("queues use literal states, presence and caller-relative filters", async () => {
  const filters = {};
  for (const s of manifest.resources.saved_searches)
    filters[s.key] = (await json(`pack/${s.path}`)).state.attributeFilters;
  assert.deepEqual(filters["saved-searches/unassigned-reviews"], [
    { field: "reviewer", operator: "is_set", value: false },
    { field: "decision", operator: "eq", value: "pending" },
  ]);
  assert.deepEqual(filters["saved-searches/my-reviews"], [
    { field: "reviewer", operator: "eq", value: "@me" },
    { field: "decision", operator: "eq", value: "pending" },
  ]);
  assert.equal(Object.keys(filters).length, 9);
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

test("seven synthetic initial-state samples form a same-file DAG with two harmless PDFs", async () => {
  assert.equal(dataset.classification, "synthetic");
  assert.equal(dataset.records.length, 7);
  const seen = new Set();
  for (const row of dataset.records) {
    for (const relation of row.relationships)
      for (const target of relation.targets)
        assert.ok(seen.has(target), `${row.key} must follow ${target}`);
    seen.add(row.key);
    for (const fact of row.facts) {
      assert.equal(fact.context, undefined);
      assert.doesNotMatch(
        fact.attribute,
        /_state$|\/decision$|reviewer|requested_by/,
      );
    }
  }
  const files = dataset.records.flatMap((e) => e.files ?? []);
  assert.equal(files.length, 2);
  for (const f of files) {
    assert.equal(f.files[0].media_type, "application/pdf");
    const bytes = await readFile(new URL(`pack/${f.files[0].path}`, root));
    assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");
    assert.ok(bytes.length < 4096);
  }
  assert.deepEqual(
    manifest.resources.sample_data.files.map((f) => f.path).sort(),
    files.map((f) => f.files[0].path).sort(),
  );
});
