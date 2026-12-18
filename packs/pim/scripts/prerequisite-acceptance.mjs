// Negative planner test only: never applies the temporary fault-injection archive.
import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { build } from "./pack.mjs";
if (
  process.env.ALLOW_DISPOSABLE_PACK_TEST !== "1" ||
  !process.env.ATTRICAT_SERVER
)
  throw Error("Explicit disposable host approval required");
const dir = await mkdtemp(path.join(tmpdir(), "pim-prerequisite-"));
try {
  const source = path.join(dir, "pack");
  await cp(new URL("../pack", import.meta.url), source, { recursive: true });
  const file = path.join(source, "solution-pack.template.json"),
    manifest = JSON.parse(await readFile(file));
  manifest.prerequisites[0].version = ">=999.0.0, <1000.0.0";
  await writeFile(file, JSON.stringify(manifest));
  const archive = await build(source, path.join(dir, "dist"));
  const r = spawnSync(
    process.env.ACLI ?? "acli",
    [
      "--no-env",
      "--server",
      process.env.ATTRICAT_SERVER,
      "solution-pack",
      "plan",
      "create",
      "--file",
      archive,
      "--prefix",
      `missing_${Date.now().toString(36)}`,
      "--blueprint-publication",
      "publish",
    ],
    { env: process.env, encoding: "utf8" },
  );
  assert.equal(r.status, 0, r.stderr);
  const plan = JSON.parse(r.stdout);
  assert.equal(plan.ready, false);
  assert.ok(
    plan.conflicts.some(
      (c) =>
        c.logical_key === "prerequisites/plm" &&
        c.reason_code === "prerequisite_incompatible",
    ),
    JSON.stringify(plan.conflicts),
  );
  console.log(
    "PASS unavailable prerequisite version blocks the actual host plan (temporary negative variant; not applied)",
  );
} finally {
  await rm(dir, { recursive: true, force: true });
}
