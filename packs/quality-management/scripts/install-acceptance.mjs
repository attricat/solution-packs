// Creates additional installations in an explicitly disposable workspace.
import assert from "node:assert/strict";
import { readFile, writeFile, mkdtemp, rm, cp } from "node:fs/promises";
import { build } from "./pack.mjs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
if (process.env.ALLOW_DISPOSABLE_PACK_TEST !== "1")
  throw new Error("Disposable workspace approval required");
const samplePlan = JSON.parse(await readFile(process.argv[2], "utf8"));
assert.equal(samplePlan.pack_id, "attricat.quality-management");
const archive = path.resolve(process.argv[3]);
const acli = process.env.ACLI ?? "acli";
const server = process.env.ATTRICAT_SERVER;
assert.ok(server);
const cli = (...args) => {
  const r = spawnSync(acli, ["--no-env", "--server", server, ...args], {
    encoding: "utf8",
    env: process.env,
  });
  if (r.status !== 0) throw new Error(r.stderr);
  return JSON.parse(r.stdout);
};
const suffix = Date.now().toString(36);
const LOCAL = [
  "blueprints/specification",
  "blueprints/inspection",
  "blueprints/test-result",
  "blueprints/nonconformance",
  "blueprints/corrective-action",
];
const SHARED = [
  "blueprints/product",
  "blueprints/product_revision",
  "blueprints/bom",
  "blueprints/bom_item",
  "blueprints/material",
  "blueprints/supplier",
];
const planFile = (file, prefix, extra = []) =>
  cli(
    "solution-pack",
    "plan",
    "create",
    "--file",
    file,
    "--prefix",
    prefix,
    "--blueprint-publication",
    "publish",
    ...extra,
  );
const makePlan = (prefix, extra) => planFile(archive, prefix, extra);
const review = (plan, expectedPack = samplePlan.pack_id) => {
  assert.equal(plan.ready, true, JSON.stringify(plan.conflicts));
  assert.equal(plan.pack_id, expectedPack);
  assert.equal(plan.sample_data_selected, false);
  assert.equal(plan.sample_record_count, 0);
  assert.equal(plan.extension_requirements.length, 0);
  assert.ok(!plan.actions.some((a) => a.resource_kind === "sample_record"));
  const target = (key) => plan.mappings.find((m) => m.logical_key === key);
  for (const key of SHARED)
    assert.equal(target(key).target_code, `plm_${key.split("/")[1]}`, key);
  console.log(
    JSON.stringify({
      reviewed_plan: plan.id,
      actions: plan.actions.map((a) => ({
        key: a.logical_key,
        action: a.action,
        reason: a.reason_code,
      })),
    }),
  );
};
const apply = (plan) => cli("solution-pack", "apply", plan.id);
const headers = { "content-type": "application/json" };
if (process.env.ATTRICAT_TOKEN)
  headers.authorization = `Bearer ${process.env.ATTRICAT_TOKEN}`;
else {
  const s = JSON.parse(
    await readFile(process.env.ATTRICAT_SESSION_FILE, "utf8"),
  );
  headers.cookie = `attricat_session=${s.session}; attricat_csrf=${s.csrf}`;
  headers["x-attricat-csrf"] = s.csrf;
}
// Builds a temporary archive variant; it is never released or committed.
async function variant(name, edit) {
  const dir = await mkdtemp(path.join(tmpdir(), `quality-${name}-`));
  const source = path.join(dir, "pack");
  await cp(new URL("../pack", import.meta.url), source, { recursive: true });
  const mf = path.join(source, "solution-pack.template.json"),
    manifest = JSON.parse(await readFile(mf, "utf8"));
  await edit(manifest, source);
  await writeFile(mf, JSON.stringify(manifest));
  return { dir, file: await build(source, path.join(dir, "dist")) };
}
const created = [];

const navigation = cli("workspace", "navigation", "get");
const empty = makePlan(`qempty_${suffix}`);
review(empty);
assert.deepEqual(
  empty.actions
    .filter((a) => a.resource_kind === "blueprint" && a.action === "create")
    .map((a) => a.logical_key)
    .sort(),
  [...LOCAL].sort(),
);
const installed = apply(empty);
created.push(empty);
assert.equal(installed.state, "completed");
assert.equal(apply(empty).id, installed.id);
assert.equal(apply(empty).state, "completed");
const after = cli("workspace", "navigation", "get");
for (const old of navigation)
  assert.ok(
    after.some((n) => JSON.stringify(n) === JSON.stringify(old)),
    "Existing navigation changed",
  );
console.log(
  "PASS no-sample install reuses the PLM closure, retries the original plan and preserves navigation",
);

const collision = makePlan(empty.prefix);
assert.equal(collision.ready, false);
assert.ok(collision.conflicts.length);
console.log("PASS existing-code collisions block without overwrite");

const localMaps = samplePlan.mappings
  .filter((m) => LOCAL.includes(m.logical_key))
  .flatMap((m) => ["--map", `${m.logical_key}=${m.target_code}`]);
const mapped = makePlan(`qmapped_${suffix}`, localMaps);
review(mapped);
assert.ok(
  mapped.actions
    .filter((a) => a.resource_kind === "blueprint")
    .every((a) => a.action === "map"),
);
cli(
  "lexicon",
  "set",
  "--key",
  "Specification",
  "--plural-category",
  "one",
  "--language",
  "en",
  "--text",
  "Workspace specification label",
);
assert.equal(apply(mapped).state, "completed");
created.push(mapped);
const isOverride = (e) =>
  e.key === "Specification" &&
  !e.context &&
  e.plural_category === "one" &&
  e.text === "Workspace specification label" &&
  e.source === "workspace";
assert.ok(cli("lexicon", "list", "--language", "en").some(isOverride));
console.log(
  "PASS exact local reuse and preservation of workspace-authored lexicon entries",
);

const code = (key) =>
  samplePlan.mappings.find((m) => m.logical_key === key).target_code;
const incompatible = makePlan(`qbadmap_${suffix}`, [
  "--map",
  `blueprints/inspection=${code("blueprints/specification")}`,
]);
assert.equal(incompatible.ready, false);
assert.ok(incompatible.conflicts.length);
console.log("PASS incompatible explicit local map blocks");

let override;
try {
  override = makePlan(`qoverride_${suffix}`, [
    "--map",
    `blueprints/supplier=${code("blueprints/specification")}`,
  ]);
} catch (e) {
  override = { ready: false, error: e.message };
}
assert.equal(override.ready, false, "Prerequisite-owned map was overridden");
console.log(
  "PASS prerequisite-owned shared blueprints cannot be explicitly remapped",
);

for (const [name, edit, reason] of [
  [
    "missing",
    (m) => {
      m.prerequisites[0].id = "attricat.plm-absent-probe";
    },
    "missing prerequisite",
  ],
  [
    "range",
    (m) => {
      m.prerequisites[0].version = ">=0.2.0, <0.3.0";
    },
    "incompatible prerequisite range",
  ],
]) {
  const v = await variant(name, edit);
  try {
    let p;
    try {
      p = planFile(v.file, `q${name}_${suffix}`);
    } catch (e) {
      p = { ready: false, error: e.message };
    }
    assert.equal(p.ready, false, `${reason} was accepted`);
    console.log(
      JSON.stringify({
        probe: name,
        conflicts: p.conflicts?.map((c) => c.code ?? c.reason_code ?? c),
        error: p.error?.slice(0, 300),
      }),
    );
  } finally {
    await rm(v.dir, { recursive: true, force: true });
  }
  console.log(`PASS ${reason} blocks planning; nothing is installed`);
}

// A caller disconnect is an ambiguous result, not permission to make a new plan.
const interrupted = makePlan(`qresume_${suffix}`);
review(interrupted);
const controller = new AbortController();
const request = fetch(
  `${server}/solution-packs/plans/${interrupted.id}/apply`,
  { method: "POST", headers, signal: controller.signal },
);
setTimeout(() => controller.abort(), 50);
await request.catch((e) => {
  assert.equal(e.name, "AbortError");
});
const resumed = apply(interrupted);
created.push(interrupted);
assert.equal(resumed.state, "completed");
assert.equal(apply(interrupted).id, resumed.id);
console.log("PASS interrupted-request original-plan recovery");

const concurrent = makePlan(`qparallel_${suffix}`);
review(concurrent);
const replies = await Promise.all(
  [1, 2].map(async () => {
    const r = await fetch(
      `${server}/solution-packs/plans/${concurrent.id}/apply`,
      { method: "POST", headers },
    );
    assert.equal(r.status, 200);
    return r.json();
  }),
);
created.push(concurrent);
assert.equal(replies[0].id, replies[1].id);
assert.ok(replies.every((r) => r.state === "completed"));
console.log(
  "PASS concurrent application converges without duplicate resources",
);

const stale = makePlan(`qstale_${suffix}`);
review(stale);
const dir = await mkdtemp(path.join(tmpdir(), "quality-stale-"));
try {
  const definition = `format_version: 1\ncode: ${stale.prefix}_specification\nname: Disposable collision\nkind: record\nattributes:\n  - code: name\n    value_type: string\nviews:\n  dropdown_option:\n    type: dropdown_option\n    fields: [name]\n`;
  const file = path.join(dir, "collision.yaml");
  await writeFile(file, definition);
  cli("blueprint", "create", "--file", file);
  let blocked = false;
  try {
    blocked = apply(stale).state !== "completed";
  } catch (e) {
    blocked = /stale|conflict|invalid/.test(e.message);
  }
  assert.ok(blocked, "Apply did not reject target created after planning");
} finally {
  await rm(dir, { recursive: true, force: true });
}
console.log("PASS stale plan refuses an unreviewed existing target");

const checks = cli("solution-pack", "checks", "list", installed.id);
assert.ok(checks.length);
assert.ok(checks.every((c) => c.failed_count === 0));
console.log("PASS all publication/navigation post-apply checks");

if (samplePlan.sample_data_selected) {
  assert.throws(
    () =>
      makePlan(`qreserved_${suffix}`, [...localMaps, "--include-sample-data"]),
    /permanently reserved.*original plan/,
  );
  console.log(
    "PASS the same release and exact mappings cannot reserve duplicate samples in a new plan",
  );
  const sampleMappings = samplePlan.mappings.filter(
    (m) => m.resource_kind === "sample_record",
  );
  const readSamples = () =>
    Promise.all(
      sampleMappings.map(async (m) => {
        const r = await fetch(`${server}/v1/records/${m.target_id}`, {
          headers,
        });
        assert.equal(r.status, 200);
        const f = await r.json();
        return { id: f.record.id, updated_at: f.record.updated_at };
      }),
    );
  const beforeRetry = await readSamples(),
    retried = apply(samplePlan);
  assert.equal(retried.state, "completed");
  assert.deepEqual(await readSamples(), beforeRetry);
  assert.equal(apply(samplePlan).id, retried.id);
  console.log(
    "PASS original sample plan retries preserve identities and subsequent business edits",
  );
}

// A temporary second seed proves source-aware composition, not a Quality upgrade.
const probe = await variant("lexicon", async (m, source) => {
  m.id = "attricat.quality-lexicon-probe";
  m.name = "Temporary lexicon composition probe";
  delete m.prerequisites;
  m.resources.blueprints = m.resources.blueprints.map(({ reuse, ...b }) => b);
  delete m.resources.sample_data;
  delete m.resources.rules;
  delete m.resources.saved_searches;
  m.resources.workspace_settings = m.resources.workspace_settings.filter(
    (r) => r.key === "workspace/lexicon",
  );
  await writeFile(
    path.join(source, "README.md"),
    "Temporary disposable lexicon composition probe. Existing Quality blueprints must be explicitly mapped without modification.",
  );
  const lf = path.join(source, "workspace/lexicon.json"),
    dictionary = JSON.parse(await readFile(lf, "utf8"));
  const entry = dictionary.languages[0].entries.find(
    (e) => e.key === "Under Review" && e.context === "status",
  );
  assert.ok(entry);
  entry.text = "Awaiting review";
  await writeFile(lf, JSON.stringify(dictionary));
});
let restored;
try {
  const allMaps = samplePlan.mappings
    .filter((m) => m.resource_kind === "blueprint")
    .flatMap((m) => ["--map", `${m.logical_key}=${m.target_code}`]);
  const p = planFile(probe.file, `qlexprobe_${suffix}`, allMaps);
  assert.equal(p.ready, true, JSON.stringify(p.conflicts));
  assert.equal(p.pack_id, "attricat.quality-lexicon-probe");
  assert.equal(apply(p).state, "completed");
  const composed = cli("lexicon", "list", "--language", "en");
  assert.ok(
    composed.some(
      (e) =>
        e.key === "Under Review" &&
        e.context === "status" &&
        e.text === "Awaiting review" &&
        e.source === "solution_pack" &&
        e.solution_pack_id === p.pack_id,
    ),
  );
  assert.ok(composed.some(isOverride));
  restored = makePlan(`qlexrestore_${suffix}`, localMaps);
  review(restored);
  assert.equal(apply(restored).state, "completed");
  assert.ok(
    cli("lexicon", "list", "--language", "en").some(
      (e) =>
        e.key === "Under Review" &&
        e.context === "status" &&
        e.text === "Under Review" &&
        e.solution_pack_id === samplePlan.pack_id,
    ),
  );
  cli(
    "lexicon",
    "set",
    "--key",
    "Specification",
    "--plural-category",
    "one",
    "--language",
    "en",
    "--text",
    "Specification",
  );
  console.log(
    "PASS another seed refreshes a shared pack-origin term but preserves a workspace override",
  );
} finally {
  await rm(probe.dir, { recursive: true, force: true });
}
// Disable only rule copies installed by these tests, avoiding duplicate findings
// on explicitly mapped blueprints. Ordinary resources remain; this is not uninstall.
for (const p of [...created, restored].filter(Boolean))
  for (const m of p.mappings.filter((m) => m.resource_kind === "rule")) {
    const r = await fetch(`${server}/rules/${m.target_id}/disable`, {
      method: "POST",
      headers,
      body: "{}",
    });
    assert.equal(r.status, 200);
  }
console.log("Disabled only the rule copies created by this installation test.");
