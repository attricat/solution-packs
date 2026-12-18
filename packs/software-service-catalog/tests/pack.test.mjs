import assert from "node:assert/strict";
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  utimes,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { zstdDecompressSync } from "node:zlib";
import tar from "tar-stream";
import {
  ROOT,
  MANIFEST,
  TEMPLATE,
  archiveBytes,
  build,
  digest,
  fileRefs,
  prepare,
  safeRead,
} from "../scripts/pack.mjs";

async function fixture(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "attricat-pack-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const source = path.join(dir, "pack");
  await cp(path.join(ROOT, "pack"), source, { recursive: true });
  return { dir, source };
}

async function changeManifest(source, change) {
  const file = path.join(source, TEMPLATE);
  const manifest = JSON.parse(await readFile(file, "utf8"));
  change(manifest);
  await writeFile(file, JSON.stringify(manifest));
}

async function unpack(bytes) {
  const extract = tar.extract();
  const entries = [];
  const done = (async () => {
    for await (const entry of extract) {
      const chunks = [];
      for await (const chunk of entry) chunks.push(chunk);
      entries.push({ header: entry.header, bytes: Buffer.concat(chunks) });
    }
    return entries;
  })();
  extract.end(zstdDecompressSync(bytes));
  return done;
}

test("archive contains exactly declared files with matching digests and fixed metadata", async () => {
  const files = await prepare();
  const entries = await unpack(await archiveBytes(files));
  assert.deepEqual(
    entries.map((entry) => entry.header.name),
    [...files.keys()].sort(),
  );
  const archived = new Map(
    entries.map((entry) => [entry.header.name, entry.bytes]),
  );
  const manifest = JSON.parse(archived.get(MANIFEST));
  for (const ref of fileRefs(manifest))
    assert.equal(digest(archived.get(ref.path)), ref.sha256);
  for (const { header } of entries) {
    assert.equal(header.type, "file");
    assert.equal(header.mtime.getTime(), 0);
    assert.equal(header.uid, 0);
    assert.equal(header.gid, 0);
    assert.equal(header.mode, 0o644);
  }
  assert.equal(archived.has(TEMPLATE), false);
});

test("build is deterministic across input mtimes, generates checksum, and never mutates sources", async (t) => {
  const { source, dir } = await fixture(t);
  const original = await readFile(path.join(source, TEMPLATE));
  const target = await build(source, path.join(dir, "dist"));
  const first = await readFile(target);
  await utimes(
    path.join(source, "blueprints/owning-team.yaml"),
    new Date(),
    new Date(),
  );
  await build(source, path.join(dir, "dist"));
  assert.deepEqual(await readFile(target), first);
  assert.equal(
    await readFile(`${target}.sha256`, "utf8"),
    `${digest(first)}  ${path.basename(target)}\n`,
  );
  assert.deepEqual(await readFile(path.join(source, TEMPLATE)), original);
});

test("undeclared files, including credentials, are never packaged", async (t) => {
  const { source } = await fixture(t);
  await writeFile(path.join(source, ".env"), "DO_NOT_PACKAGE=fixture");
  const files = await prepare(source);
  assert.equal(files.has(".env"), false);
  assert.equal(files.size, (await prepare()).size);
});

test("rejects unknown manifest fields and invalid identities", async (t) => {
  for (const mutation of [
    (m) => {
      m.resources.channels = [];
    },
    (m) => {
      m.id = "../bad";
    },
  ]) {
    const { source } = await fixture(t);
    await changeManifest(source, mutation);
    await assert.rejects(prepare(source), /manifest:/);
  }
});

test("rejects duplicate paths and duplicate logical keys", async (t) => {
  const { source } = await fixture(t);
  await changeManifest(source, (m) =>
    m.resources.blueprints.push({ ...m.resources.blueprints[0] }),
  );
  await assert.rejects(prepare(source), /Duplicate or reserved archive path/);
  const other = await fixture(t);
  await changeManifest(other.source, (m) => {
    m.resources.blueprints[1].key = m.resources.blueprints[0].key;
  });
  await assert.rejects(prepare(other.source), /Duplicate logical resource key/);
});

test("rejects missing files and malformed YAML or resource JSON", async (t) => {
  for (const [name, content, pattern] of [
    ["blueprints/owning-team.yaml", "invalid: [", /./],
    [
      "workspace/explore-navigation.json",
      '{"format_version":1,"kind":"unknown","entries":[]}',
      /explore-navigation:/,
    ],
    ["sample-data/sample-data.json", "{}", /sample-data:/],
  ]) {
    const { source } = await fixture(t);
    await writeFile(path.join(source, name), content);
    await assert.rejects(prepare(source), pattern);
  }
  const { source } = await fixture(t);
  await rm(path.join(source, "blueprints/owning-team.yaml"));
  await assert.rejects(prepare(source), /ENOENT/);
});

test("rejects traversal, absolute paths, control characters, and symlinks", async (t) => {
  const { source } = await fixture(t);
  for (const name of [
    "../outside",
    "/etc/passwd",
    "./README.md",
    "a//b",
    "a\\b",
    "a:b",
    "a\nb",
  ]) {
    await assert.rejects(safeRead(source, name), /Unsafe archive path/);
  }
  await symlink("README.md", path.join(source, "linked.md"));
  await assert.rejects(safeRead(source, "linked.md"), /Symlinks/);
  await symlink("blueprints", path.join(source, "linked-directory"));
  await assert.rejects(
    safeRead(source, "linked-directory/product.yaml"),
    /Symlinks/,
  );
});

test("content changes refresh generated resource digests", async (t) => {
  const { source } = await fixture(t);
  const before = JSON.parse((await prepare(source)).get(MANIFEST));
  await writeFile(path.join(source, "README.md"), "# Changed pack guidance");
  const after = JSON.parse((await prepare(source)).get(MANIFEST));
  assert.notEqual(
    before.documentation.readme.sha256,
    after.documentation.readme.sha256,
  );
});

test("seed resources and bundled sample files are digested and schema-checked", async (t) => {
  const { source } = await fixture(t);
  const context = {
    format_version: 1,
    kind: "solution_pack_context",
    data: { region: "eu" },
    publication_channel: {
      enabled: true,
      require_valid_record: true,
      required_rules: ["rules/ready"],
    },
  };
  const search = {
    format_version: 1,
    kind: "solution_pack_saved_search",
    name: "All items",
    state: { blueprint: "blueprints/item", context: "contexts/eu" },
  };
  await mkdir(path.join(source, "contexts"), { recursive: true });
  await mkdir(path.join(source, "saved-searches"), { recursive: true });
  await writeFile(
    path.join(source, "contexts/eu.json"),
    JSON.stringify(context),
  );
  await writeFile(
    path.join(source, "saved-searches/all-items.json"),
    JSON.stringify(search),
  );
  await changeManifest(source, (manifest) => {
    manifest.resources.contexts = [
      { key: "contexts/eu", path: "contexts/eu.json", required: true },
    ];
    manifest.resources.saved_searches = [
      {
        key: "saved-searches/all-items",
        path: "saved-searches/all-items.json",
        required: true,
      },
    ];
  });
  const files = await prepare(source);
  const manifest = JSON.parse(files.get(MANIFEST));
  assert.equal(
    manifest.resources.contexts[0].sha256,
    digest(files.get("contexts/eu.json")),
  );
  assert.equal(
    manifest.resources.saved_searches[0].sha256,
    digest(files.get("saved-searches/all-items.json")),
  );

  await writeFile(
    path.join(source, "saved-searches/all-items.json"),
    JSON.stringify({ ...search, state: { ...search.state, version: 1 } }),
  );
  await assert.rejects(prepare(source), /saved-search/);
  await writeFile(
    path.join(source, "saved-searches/all-items.json"),
    JSON.stringify({
      ...search,
      state: {
        ...search.state,
        sort: { field: "one.two.three.four.five", direction: "asc" },
      },
    }),
  );
  await assert.rejects(prepare(source), /saved-search/);
  await writeFile(
    path.join(source, "saved-searches/all-items.json"),
    JSON.stringify(search),
  );
  await writeFile(
    path.join(source, "contexts/eu.json"),
    JSON.stringify({
      ...context,
      publication_channel: {
        enabled: true,
        required_rules: ["physical-rule-code"],
      },
    }),
  );
  await assert.rejects(prepare(source), /context:/);
});
