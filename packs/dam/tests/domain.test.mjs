import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { parse } from "yaml";
import Ajv from "ajv";
import Ajv2020 from "ajv/dist/2020.js";
const read = async (p) =>
  readFile(new URL(`../pack/${p}`, import.meta.url), "utf8");
const json = async (p) => JSON.parse(await read(p));
const statusContract = JSON.parse(
  await readFile(
    new URL("../contracts/status-control-v1.schema.json", import.meta.url),
    "utf8",
  ),
);
const validateStatus = new Ajv2020({ strict: false }).compile(statusContract);
const names = [
  "digital_asset",
  "collection",
  "license",
  "rights_holder",
  "rendition",
];
const models = Object.fromEntries(
  await Promise.all(
    names.map(async (code) => [
      code,
      parse(await read(`blueprints/${code}.yaml`)),
    ]),
  ),
);
const manifest = await json("solution-pack.template.json");
const samples = (await json("sample-data/sample-data.json")).records;
const ajv = new Ajv({ strict: false });
const attr = (model, code) =>
  models[model].attributes.find((a) => a.code === code);
const state = (model, code) =>
  JSON.parse(attr(model, code).value_schema)["x-attricat-status"];
test("all controlled status annotations satisfy the unmodified upstream versioned contract", () => {
  for (const [model, code] of [
    ["digital_asset", "approval_state"],
    ["license", "license_state"],
    ["rendition", "registration_state"],
  ])
    assert.equal(
      validateStatus(state(model, code)),
      true,
      JSON.stringify(validateStatus.errors),
    );
});
test("standalone manifest declares exactly the five DAM concepts and no implicit grants or contexts", () => {
  assert.equal(manifest.id, "attricat.dam");
  assert.equal(manifest.version, "0.1.0");
  assert.equal(manifest.resources.blueprints.length, 5);
  assert.equal(manifest.prerequisites, undefined);
  assert.equal(manifest.resources.contexts, undefined);
  assert.equal(manifest.resources.extensions, undefined);
  assert.deepEqual(manifest.resources.sample_data.files, [
    { path: "sample-data/files/sample-media.txt" },
  ]);
});
test("all persisted fields are explicitly named and default-context-only; native views cover all models", () => {
  for (const b of Object.values(models)) {
    for (const a of b.attributes) {
      assert.ok(a.name);
      assert.equal(a.context_editable, "default");
    }
    for (const view of ["dropdown_option", "detail", "table"])
      assert.ok(b.views[view]);
  }
  assert.equal(models.collection.name, "{{Collection|dam}}");
  assert.deepEqual(models.digital_asset.views.dropdown_option.fields, [
    "title",
  ]);
});
test("text and enums reject blank and unrecognized persisted values", () => {
  for (const [model, code] of [
    ["digital_asset", "title"],
    ["license", "name"],
    ["rights_holder", "name"],
  ]) {
    const v = ajv.compile(JSON.parse(attr(model, code).value_schema));
    assert.equal(v(""), false);
    assert.equal(v("  "), false);
    assert.equal(v("Sample name"), true);
    assert.equal(v("a".repeat(2001)), false);
  }
  assert.equal(
    ajv.compile(JSON.parse(attr("digital_asset", "media_kind").value_schema))(
      "unknown",
    ),
    false,
  );
});
test("inclusive dated and perpetual licenses have unambiguous schemas", () => {
  const s = JSON.parse(models.license.record_schema),
    v = ajv.compile(s);
  const base = {
    name: "Sample",
    license_state: "draft",
    perpetual: false,
    allow_web: false,
    allow_print: false,
    allow_social: false,
  };
  assert.equal(v(base), false);
  assert.equal(
    v({ ...base, valid_from: "2026-01-01", valid_until: "2026-01-01" }),
    true,
  );
  assert.equal(v({ ...base, perpetual: true }), true);
  assert.equal(
    v({ ...base, perpetual: true, valid_until: "2026-01-01" }),
    false,
  );
  assert.deepEqual(s["x-attricat-checks"][0].predicate, {
    type: "compare",
    attribute_code: "valid_from",
    op: "lte",
    other_attribute_code: "valid_until",
  });
  for (const code of ["valid_from", "valid_until", "review_date"])
    assert.equal(attr("license", code).value_type, "date");
});
test("channel permissions default false and licenses are separate reusable relationships", () => {
  for (const code of ["allow_web", "allow_print", "allow_social"])
    assert.equal(attr("license", code).default_value, false);
  assert.equal(attr("digital_asset", "dam_licenses").cardinality, "many");
  assert.equal(
    attr("digital_asset", "dam_licenses").target_blueprint,
    "blueprints/license",
  );
  assert.equal(attr("license", "rights_holder").cardinality, "one");
  for (const b of Object.values(models))
    assert.equal(
      b.unique_keys,
      undefined,
      "Names are not business identifiers",
    );
});
test("general-media originals and manually registered renditions never use image-only controls", () => {
  for (const [model, code] of [
    ["digital_asset", "original_file"],
    ["license", "evidence_files"],
    ["rendition", "rendition_file"],
  ]) {
    const a = attr(model, code);
    assert.equal(a.value_type, "file");
    assert.equal(a.image_only, undefined);
    assert.equal(a.max_bytes, 67108864);
  }
  assert.ok(!JSON.stringify(models).includes("image_thumbnail"));
  assert.equal(
    attr("rendition", "source_asset").target_blueprint,
    "blueprints/digital_asset",
  );
});
test("status graphs require draft entry, forbid clearing and never import reviewed samples", () => {
  for (const [model, code] of [
    ["digital_asset", "approval_state"],
    ["license", "license_state"],
    ["rendition", "registration_state"],
  ]) {
    const a = attr(model, code),
      s = state(model, code);
    assert.equal(a.default_value, "draft");
    assert.deepEqual(
      s.options.map((o) => o.code),
      JSON.parse(a.value_schema).enum,
    );
    assert.deepEqual(
      s.transitions.filter((t) => t.from === null),
      [{ from: null, to: "draft" }],
    );
    assert.ok(s.transitions.every((t) => t.to !== null));
    assert.ok(JSON.parse(models[model].record_schema).required.includes(code));
  }
  for (const e of samples)
    assert.ok(
      e.facts.every(
        (f) => !f.attribute.endsWith("_state") || f.value === "draft",
      ),
    );
});
test("asset approval requires independent publisher, evidence, notes and an acknowledged review flag", () => {
  const s = state("digital_asset", "approval_state"),
    edge = s.transitions.find((t) => t.to === "approved");
  assert.equal(edge.permission, "records.publish");
  assert.deepEqual(edge.separate_from, ["submit"]);
  for (const f of [
    "original_file",
    "description",
    "keywords",
    "dam_licenses",
    "review_notes",
    "review_date",
  ])
    assert.ok(
      edge.conditions.some(
        (c) =>
          c.predicate.type === "required" && c.predicate.attribute_code === f,
      ),
    );
  const approved = s.options.find((o) => o.code === "approved");
  assert.deepEqual(approved.approval, {
    covers: "all",
    void_to: "pending_review",
  });
  assert.ok(approved.lock.includes("dam_licenses"));
  assert.ok(approved.lock.includes("original_file"));
  assert.ok(!approved.lock.includes("dam_review_required"));
  assert.ok(
    !JSON.stringify(edge).includes("allow_web"),
    "Approval is not per-channel clearance",
  );
});
test("reviewed and revoked terms lock all content; no optional retention is silently installed", () => {
  const s = state("license", "license_state");
  for (const code of ["reviewed", "revoked"])
    assert.equal(s.options.find((o) => o.code === code).lock, "all");
  assert.deepEqual(s.options.find((o) => o.code === "reviewed").approval, {
    covers: "all",
    void_to: "draft",
  });
  assert.equal(s.transitions.filter((t) => t.from === "revoked").length, 0);
  assert.ok(
    s.transitions
      .filter((t) => t.from !== null)
      .every((t) => t.permission === "records.publish"),
  );
  assert.ok(!JSON.stringify(models).includes("retention_days"));
});
test("bounded direct automation uses a DAM-specific relationship and covers ordinary alternate events", async () => {
  const w = parse(await read("workflows/review-license-changes.yaml"));
  assert.equal(w.enabled, true);
  assert.equal(w.format_version, 2);
  assert.equal(w.actions.length, 1);
  assert.equal(w.actions[0].relationship_attribute, "dam_licenses");
  assert.equal(w.actions[0].max_targets, 100);
  assert.deepEqual(
    w.actions[0].actions.map((a) => ({ ...a })),
    [
      {
        type: "attribute_write",
        attribute_code: "dam_review_required",
        fixed: true,
      },
    ],
  );
  for (const event of [
    "record.updated.v1",
    "attribute_value.changed.v1",
    "attribute_value.restored.v1",
    "relationship.changed.v1",
    "record.migrated.v1",
  ])
    assert.ok(w.triggers.some((t) => t.event_type === event));
  assert.ok(!JSON.stringify(w).includes("registration_state"));
});
test("warning findings and candidate searches do not invent live eligibility or moving-date filters", async () => {
  assert.equal(manifest.resources.rules.length, 6);
  assert.equal(manifest.resources.saved_searches.length, 6);
  for (const ref of manifest.resources.rules) {
    const r = parse(await read(ref.path));
    assert.equal(r.enabled, true);
    assert.equal(r.severity, "warning");
    assert.ok(r.triggers.some((t) => t.type === "schedule"));
    assert.equal(r.enforcement, undefined);
  }
  const dated = await json("saved-searches/dated-licenses.json");
  assert.match(dated.name, /inspect expiry findings/);
  assert.deepEqual(dated.state.attributeFilters, [
    { field: "perpetual", operator: "eq", value: false },
  ]);
  assert.ok(!JSON.stringify(models).includes("eligible_now"));
});
test("synthetic samples form a small DAG and reuse one harmless declared attachment", async () => {
  assert.equal(samples.length, 12);
  const byKey = new Map(samples.map((e) => [e.key, e]));
  assert.equal(byKey.size, 12);
  const active = new Set(),
    done = new Set();
  function visit(k) {
    assert.ok(!active.has(k), "cycle");
    if (done.has(k)) return;
    const e = byKey.get(k);
    assert.ok(e);
    active.add(k);
    for (const r of e.relationships) for (const t of r.targets) visit(t);
    active.delete(k);
    done.add(k);
  }
  for (const k of byKey.keys()) visit(k);
  for (const e of samples) {
    assert.ok(names.includes(e.blueprint.split("/")[1]));
    for (const f of e.files ?? [])
      for (const file of f.files)
        assert.deepEqual(file, {
          path: "sample-data/files/sample-media.txt",
          filename: "Sample media.txt",
          media_type: "text/plain",
        });
  }
  assert.match(
    await read("sample-data/files/sample-media.txt"),
    /No legal rights are granted/,
  );
});
test("English lexicon covers every resource reference and context-qualified plurals", async () => {
  const lex = (await json("workspace/lexicon.json")).languages.find(
    (l) => l.language === "en",
  ).entries;
  for (const b of Object.values(models))
    for (const match of JSON.stringify(b).matchAll(/\{\{([^{}]+)\}\}/g)) {
      const [key, context] = match[1].split("|");
      assert.ok(
        lex.some((e) => e.key === key && e.context === context),
        match[1],
      );
    }
  for (const plural_category of ["one", "other"])
    assert.ok(
      lex.some(
        (e) =>
          e.key === "Collection" &&
          e.context === "dam" &&
          e.plural_category === plural_category,
      ),
    );
});
