import assert from "node:assert/strict";
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { ROOT, prepare } from "../scripts/pack.mjs";

test("host guidance rejects trailing newlines before server inspection", async (t) => {
  const source = await mkdtemp(
    path.join(os.tmpdir(), "attricat-pack-guidance-"),
  );
  t.after(() => rm(source, { recursive: true, force: true }));
  await cp(path.join(ROOT, "pack"), source, { recursive: true });
  await writeFile(path.join(source, "README.md"), "# Guidance\n");
  await assert.rejects(
    prepare(source),
    /guidance must be non-empty and trimmed/,
  );
});
