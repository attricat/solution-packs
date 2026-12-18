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
assert.equal(samplePlan.pack_id, "attricat.mro");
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
const makePlan = (prefix, extra = []) =>
  cli(
    "solution-pack",
    "plan",
    "create",
    "--file",
    archive,
    "--prefix",
    prefix,
    "--blueprint-publication",
    "publish",
    ...extra,
  );
const review = (plan, expectedPack = samplePlan.pack_id) => {
  assert.equal(plan.ready, true, JSON.stringify(plan.conflicts));
  assert.equal(plan.pack_id, expectedPack);
  assert.equal(plan.sample_data_selected, false);
  assert.equal(plan.sample_record_count, 0);
  assert.equal(plan.extension_requirements.length, 0);
  assert.ok(!plan.actions.some((a) => a.resource_kind === "sample_record"));
  console.log(
    JSON.stringify({
      reviewed_plan: plan.id,
      actions: plan.actions.map((a) => ({
        key: a.logical_key,
        action: a.action,
      })),
    }),
  );
};
const apply = (plan) => cli("solution-pack", "apply", plan.id);
const navigation = cli("workspace", "navigation", "get");
const empty = makePlan(`empty_${suffix}`);
review(empty);
const installed = apply(empty);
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
  "PASS no-sample install, original-plan retry and unrelated navigation preservation",
);
const collision = makePlan(empty.prefix);
assert.equal(collision.ready, false);
assert.ok(collision.conflicts.length);
console.log("PASS existing-code collisions block without overwrite");
// Full exact mappings must preserve cross-blueprint physical references.
const maps = samplePlan.mappings
  .filter((m) => m.resource_kind === "blueprint")
  .flatMap((m) => ["--map", `${m.logical_key}=${m.target_code}`]);
const mapped = makePlan(`mapped_${suffix}`, maps);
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
  "Asset",
  "--context",
  "mro",
  "--plural-category",
  "one",
  "--language",
  "en",
  "--text",
  "Workspace asset label",
);
assert.equal(apply(mapped).state, "completed");
const lex = cli("lexicon", "list", "--language", "en");
assert.ok(
  lex.some(
    (e) =>
      e.key === "Asset" &&
      e.context === "mro" &&
      e.plural_category === "one" &&
      e.text === "Workspace asset label" &&
      e.source === "workspace",
  ),
);
console.log(
  "PASS exact reuse and preservation of workspace-authored lexicon entries",
);
const incompatible = makePlan(`badmap_${suffix}`, [
  "--map",
  `blueprints/asset=${samplePlan.mappings.find((m) => m.logical_key === "blueprints/location").target_code}`,
]);
assert.equal(incompatible.ready, false);
assert.ok(incompatible.conflicts.length);
console.log("PASS incompatible explicit map blocks");
// A caller disconnect is an ambiguous result, not permission to make a new plan.
const interrupted = makePlan(`resume_${suffix}`);
review(interrupted);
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
assert.equal(resumed.state, "completed");
assert.equal(apply(interrupted).id, resumed.id);
console.log("PASS interrupted-request original-plan recovery");
const concurrent = makePlan(`parallel_${suffix}`);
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
assert.equal(replies[0].id, replies[1].id);
assert.ok(replies.every((r) => r.state === "completed"));
console.log(
  "PASS concurrent application converges without duplicate resources",
);
const stale = makePlan(`stale_${suffix}`);
review(stale);
const dir = await mkdtemp(path.join(tmpdir(), "pack-stale-"));
try {
  const definition = `format_version: 1\ncode: ${stale.prefix}_location\nname: Disposable collision\nkind: record\nattributes:\n  - code: name\n    value_type: string\nviews:\n  dropdown_option:\n    type: dropdown_option\n    fields: [name]\n`;
  const file = path.join(dir, "collision.yaml");
  await writeFile(file, definition);
  cli("blueprint", "create", "--file", file);
  let blocked = false;
  try {
    const result = apply(stale);
    blocked = result.state !== "completed";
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
assert.throws(
  () => makePlan(`reserved_${suffix}`, [...maps, "--include-sample-data"]),
  /permanently reserved.*original plan/,
);
console.log(
  "PASS the same release and exact blueprint mappings cannot reserve duplicate samples in a new plan",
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
// A temporary second seed proves source-aware composition, not an MRO upgrade.
const probeDir = await mkdtemp(path.join(tmpdir(), "mro-lexicon-"));
let restored;
try {
  const source = path.join(probeDir, "pack");
  await cp(new URL("../pack", import.meta.url), source, { recursive: true });
  const mf = path.join(source, "solution-pack.template.json"),
    fixture = JSON.parse(await readFile(mf, "utf8"));
  fixture.id = "attricat.mro-lexicon-probe";
  fixture.name = "Temporary lexicon composition probe";
  delete fixture.resources.sample_data;
  delete fixture.resources.rules;
  delete fixture.resources.saved_searches;
  fixture.resources.workspace_settings =
    fixture.resources.workspace_settings.filter(
      (r) => r.key === "workspace/lexicon",
    );
  await writeFile(mf, JSON.stringify(fixture));
  await writeFile(
    path.join(source, "README.md"),
    "Temporary disposable lexicon composition probe. Existing MRO blueprints must be explicitly mapped without modification.",
  );
  const lf = path.join(source, "workspace/lexicon.json"),
    dictionary = JSON.parse(await readFile(lf, "utf8"));
  const entry = dictionary.languages[0].entries.find(
    (e) => e.key === "Out Of Service" && e.context === "status",
  );
  assert.ok(entry);
  entry.text = "Unavailable for operation";
  await writeFile(lf, JSON.stringify(dictionary));
  const built = await build(source, path.join(probeDir, "dist"));
  const probe = cli(
    "solution-pack",
    "plan",
    "create",
    "--file",
    built,
    "--prefix",
    `lexprobe_${suffix}`,
    "--blueprint-publication",
    "publish",
    ...maps,
  );
  review(probe, fixture.id);
  assert.equal(apply(probe).state, "completed");
  const composed = cli("lexicon", "list", "--language", "en");
  assert.ok(
    composed.some(
      (e) =>
        e.key === "Out Of Service" &&
        e.context === "status" &&
        e.text === "Unavailable for operation" &&
        e.source === "solution_pack" &&
        e.solution_pack_id === fixture.id,
    ),
  );
  assert.ok(
    composed.some(
      (e) =>
        e.key === "Asset" &&
        e.context === "mro" &&
        e.plural_category === "one" &&
        e.text === "Workspace asset label" &&
        e.source === "workspace",
    ),
  );
  restored = makePlan(`lexrestore_${suffix}`, maps);
  review(restored);
  assert.equal(apply(restored).state, "completed");
  assert.ok(
    cli("lexicon", "list", "--language", "en").some(
      (e) =>
        e.key === "Out Of Service" &&
        e.context === "status" &&
        e.text === "Out Of Service" &&
        e.solution_pack_id === samplePlan.pack_id,
    ),
  );
  cli(
    "lexicon",
    "set",
    "--key",
    "Asset",
    "--context",
    "mro",
    "--plural-category",
    "one",
    "--language",
    "en",
    "--text",
    "Asset",
  );
  console.log(
    "PASS another seed refreshes a shared pack-origin term but preserves a qualified workspace override",
  );
} finally {
  await rm(probeDir, { recursive: true, force: true });
}
// Disable only rule copies installed by these tests, avoiding duplicate findings
// on explicitly mapped blueprints. Ordinary resources remain; this is not uninstall.
for (const p of [empty, mapped, interrupted, concurrent, restored].filter(
  Boolean,
))
  for (const m of p.mappings.filter((m) => m.resource_kind === "rule")) {
    const r = await fetch(`${server}/rules/${m.target_id}/disable`, {
      method: "POST",
      headers,
      body: "{}",
    });
    assert.equal(r.status, 200);
  }
console.log("Disabled only the rule copies created by this installation test.");
