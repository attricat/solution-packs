import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { parse } from "yaml";

// Core matches allowed_mime_groups only against an exact MIME type or a
// top-level family; names such as "document" match nothing.
const FAMILIES = new Set(["application", "audio", "image", "text", "video"]);
const dir = new URL("../pack/blueprints/", import.meta.url);

test("file policies use exact MIME types or top-level families, and admit PDFs they advertise", async () => {
  let checked = 0;
  for (const name of await readdir(dir)) {
    const blueprint = parse(await readFile(new URL(name, dir), "utf8"));
    for (const a of blueprint.attributes.filter(
      (x) => x.value_type === "file",
    )) {
      checked += 1;
      for (const group of a.allowed_mime_groups ?? [])
        assert.ok(
          FAMILIES.has(group.replace(/\/\*$/, "")) ||
            /^[a-z]+\/[a-z0-9.+-]+$/.test(group),
          `${blueprint.code}.${a.code}: unsupported MIME group ${group}`,
        );
      if ((a.allowed_extensions ?? []).includes("pdf"))
        assert.ok(
          (a.allowed_mime_groups ?? []).some((g) =>
            ["application/pdf", "application", "application/*"].includes(g),
          ),
          `${blueprint.code}.${a.code} advertises PDF but its MIME groups reject it`,
        );
    }
  }
  assert.ok(checked > 0);
});
