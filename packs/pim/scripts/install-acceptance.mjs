// Creates additional installations in an explicitly disposable workspace.
import assert from "node:assert/strict";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
if (process.env.ALLOW_DISPOSABLE_PACK_TEST !== "1")
  throw new Error("Disposable workspace approval required");
const samplePlan = JSON.parse(await readFile(process.argv[2], "utf8"));
assert.equal(samplePlan.pack_id, "attricat.pim");
assert.equal(
  samplePlan.actions.filter(
    (a) => a.reason_code === "prerequisite_blueprint_match",
  ).length,
  1,
);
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
const review = (plan) => {
  assert.equal(plan.ready, true, JSON.stringify(plan.conflicts));
  assert.equal(plan.pack_id, samplePlan.pack_id);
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
// Prerequisite mappings are resolved authoritatively and cannot be overridden.
assert.throws(
  () =>
    makePlan(`override_${suffix}`, [
      "--map",
      `blueprints/product=${samplePlan.mappings.find((m) => m.logical_key === "blueprints/product").target_code}`,
    ]),
  /cannot be mapped explicitly/,
);
console.log("PASS explicit overrides of prerequisite reuse are rejected");
// Map local resources exactly while retaining prerequisite-resolved references.
const localKeys = new Set(
  samplePlan.actions
    .filter((a) => a.resource_kind === "blueprint" && a.action === "create")
    .map((a) => a.logical_key),
);
const maps = samplePlan.mappings
  .filter((m) => localKeys.has(m.logical_key))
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
  "Name",
  "--language",
  "en",
  "--text",
  "Workspace label",
);
assert.equal(apply(mapped).state, "completed");
const lex = cli("lexicon", "list", "--language", "en");
assert.ok(JSON.stringify(lex).includes("Workspace label"));
console.log(
  "PASS exact reuse and preservation of workspace-authored lexicon entries",
);
const contextMaps = [];
for (const key of ["web_en", "catalog_fr"]) {
  const seed = JSON.parse(
    await readFile(
      new URL(`../pack/contexts/${key}.json`, import.meta.url),
      "utf8",
    ),
  );
  const data = {
    ...seed.data,
    operator_note: "Preserve this workspace annotation",
  };
  const context = cli(
    "context",
    "create",
    "--code",
    `operator_${suffix}_${key}`,
    "--data",
    JSON.stringify(data),
  );
  contextMaps.push({ key, context, data });
}
const mappedContexts = makePlan(`contexts_${suffix}`, [
  ...maps,
  ...contextMaps.flatMap(({ key, context }) => [
    "--map-context",
    `contexts/${key}=${context.code}`,
  ]),
]);
review(mappedContexts);
assert.equal(
  mappedContexts.actions.filter(
    (a) => a.resource_kind === "context" && a.action === "map",
  ).length,
  2,
);
assert.equal(apply(mappedContexts).state, "completed");
const currentContexts = cli("context", "list");
for (const { context, data } of contextMaps)
  assert.deepEqual(currentContexts.find((c) => c.id === context.id).data, data);
console.log(
  "PASS explicit context mappings preserve operator metadata and create channel policies",
);
const mismatch = makePlan(`channel_mismatch_${suffix}`, [
  ...maps,
  "--map-context",
  `contexts/web_en=${samplePlan.mappings.find((m) => m.logical_key === "contexts/web_en").target_code}`,
]);
assert.equal(mismatch.ready, false);
assert.ok(
  mismatch.conflicts.some(
    (c) => c.reason_code === "publication_channel_mismatch",
  ),
);
console.log(
  "PASS mismatched existing channel policies block instead of being overwritten",
);
const incompatible = makePlan(`badmap_${suffix}`, [
  "--map",
  `blueprints/brand=${samplePlan.mappings.find((m) => m.logical_key === "blueprints/category").target_code}`,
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
  // Deliberately incompatible, standalone target occupying a local resource code.
  const definition = (
    await readFile(
      new URL("../pack/blueprints/product.yaml", import.meta.url),
      "utf8",
    )
  ).replace(/^code: product$/m, `code: ${stale.prefix}_brand`);
  const file = path.join(dir, "brand.yaml");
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
