#!/usr/bin/env node
/**
 * Deterministic solution-pack authoring tools. Local lint is intentionally not
 * a replacement for authoritative `acli solution-pack inspect` validation.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { constants, zstdCompressSync } from "node:zlib";
import Ajv2020 from "ajv/dist/2020.js";
import { parse as parseYaml } from "yaml";
import tar from "tar-stream";

export const ROOT = fileURLToPath(new URL("../", import.meta.url));
export const MANIFEST = "solution-pack.json";
export const TEMPLATE = "solution-pack.template.json";
const ajv = new Ajv2020({ allErrors: true, strict: false });
const validators = new Map();
export const digest = (bytes) =>
  createHash("sha256").update(bytes).digest("hex");
const jsonBytes = (value) => Buffer.from(`${JSON.stringify(value, null, 2)}\n`);

export async function safeRead(root, name) {
  if (
    typeof name !== "string" ||
    !name ||
    path.posix.isAbsolute(name) ||
    /[\\:\x00-\x1f\x7f-\x9f]/u.test(name) ||
    name.split("/").some((part) => ["", ".", ".."].includes(part))
  ) {
    throw new Error(`Unsafe archive path: ${JSON.stringify(name)}`);
  }
  let current = path.resolve(root);
  if ((await lstat(current)).isSymbolicLink())
    throw new Error("Source root is a symlink");
  for (const part of name.split("/")) {
    current = path.join(current, part);
    if ((await lstat(current)).isSymbolicLink()) {
      throw new Error(`Symlinks are not pack inputs: ${name}`);
    }
  }
  if (!(await lstat(current)).isFile())
    throw new Error(`Not a regular file: ${name}`);
  return readFile(current);
}

export function* fileRefs(manifest) {
  const resources = manifest.resources ?? {};
  for (const group of [
    "blueprints",
    "workspace_settings",
    "presentation_assets",
    "contexts",
    "rules",
    "workflows",
    "saved_searches",
  ]) {
    yield* resources[group] ?? [];
  }
  if (resources.sample_data) {
    yield resources.sample_data;
    yield* resources.sample_data.files ?? [];
  }
  yield* Object.values(manifest.documentation ?? {});
  if (manifest.checks) yield manifest.checks;
  for (const extension of manifest.extensions ?? []) {
    if (extension.configuration_template)
      yield extension.configuration_template;
  }
}

async function validateSchema(value, name) {
  if (!validators.has(name)) {
    const schema = JSON.parse(
      await readFile(
        path.join(ROOT, "contracts", `solution-pack-${name}-v1.schema.json`),
        "utf8",
      ),
    );
    validators.set(name, ajv.compile(schema));
  }
  const validate = validators.get(name);
  if (!validate(value)) {
    throw new Error(
      `${name}: ${ajv.errorsText(validate.errors, { separator: "\n" })}`,
    );
  }
}

export async function prepare(source = path.join(ROOT, "pack")) {
  const manifest = JSON.parse(await safeRead(source, TEMPLATE));
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new Error("Manifest template must be an object");
  }
  const files = new Map();
  for (const ref of fileRefs(manifest)) {
    const name = ref.path;
    if ([MANIFEST, TEMPLATE].includes(name) || files.has(name)) {
      throw new Error(`Duplicate or reserved archive path: ${name}`);
    }
    const content = await safeRead(source, name);
    files.set(name, content);
    // Digests are generated from actual bytes, never manually maintained.
    ref.sha256 = digest(content);
  }
  await validateSchema(manifest, "manifest");
  const keys = [...fileRefs(manifest)]
    .filter((ref) => ref.key)
    .map((ref) => ref.key);
  keys.push(...(manifest.extensions ?? []).map((extension) => extension.key));
  if (keys.length !== new Set(keys).size)
    throw new Error("Duplicate logical resource key");

  const jsonFile = (ref) => JSON.parse(files.get(ref.path));
  for (const key of ["readme", "release_notes"]) {
    const ref = manifest.documentation?.[key];
    if (ref) {
      const text = files.get(ref.path).toString("utf8");
      if (!text || text !== text.trim()) {
        throw new Error(
          `${ref.path}: host guidance must be non-empty and trimmed (no trailing newline)`,
        );
      }
    }
  }
  for (const resource of [
    ...(manifest.resources.blueprints ?? []),
    ...(manifest.resources.rules ?? []),
    ...(manifest.resources.workflows ?? []),
  ]) {
    parseYaml(files.get(resource.path).toString("utf8"));
  }
  for (const context of manifest.resources.contexts ?? []) {
    await validateSchema(jsonFile(context), "context");
  }
  for (const search of manifest.resources.saved_searches ?? []) {
    await validateSchema(jsonFile(search), "saved-search");
  }
  for (const setting of manifest.resources.workspace_settings ?? []) {
    await validateSchema(
      jsonFile(setting),
      setting.key.slice("workspace/".length),
    );
  }
  if (manifest.resources.sample_data) {
    await validateSchema(
      jsonFile(manifest.resources.sample_data),
      "sample-data",
    );
  }
  if (manifest.documentation?.setup_checklist) {
    await validateSchema(
      jsonFile(manifest.documentation.setup_checklist),
      "setup-checklist",
    );
  }
  if (manifest.checks)
    await validateSchema(jsonFile(manifest.checks), "checks");
  for (const extension of manifest.extensions ?? []) {
    if (extension.configuration_template)
      jsonFile(extension.configuration_template);
  }
  files.set(MANIFEST, jsonBytes(manifest));
  return files;
}

export async function archiveBytes(files) {
  const archive = tar.pack();
  const chunks = [];
  // Consume while producing so larger packs cannot deadlock on backpressure.
  const collected = (async () => {
    for await (const chunk of archive) chunks.push(chunk);
    return Buffer.concat(chunks);
  })();
  try {
    for (const name of [...files.keys()].sort()) {
      await new Promise((resolve, reject) => {
        archive.entry(
          {
            name,
            type: "file",
            mode: 0o644,
            mtime: new Date(0),
            uid: 0,
            gid: 0,
            uname: "",
            gname: "",
          },
          files.get(name),
          (error) => (error ? reject(error) : resolve()),
        );
      });
    }
    archive.finalize();
  } catch (error) {
    archive.destroy(error);
    await collected.catch(() => {});
    throw error;
  }
  return zstdCompressSync(await collected, {
    params: {
      [constants.ZSTD_c_compressionLevel]: 19,
      [constants.ZSTD_c_checksumFlag]: 1,
    },
  });
}

export async function build(
  source = path.join(ROOT, "pack"),
  output = path.join(ROOT, "dist"),
) {
  const files = await prepare(source);
  const bytes = await archiveBytes(files);
  const manifest = JSON.parse(files.get(MANIFEST));
  const name = `${manifest.id}-${manifest.version}.tar.zst`;
  await mkdir(output, { recursive: true });
  const target = path.join(output, name);
  await writeFile(target, bytes);
  await writeFile(`${target}.sha256`, `${digest(bytes)}  ${name}\n`);
  return target;
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      source: { type: "string", default: path.join(ROOT, "pack") },
      output: { type: "string", default: path.join(ROOT, "dist") },
    },
  });
  if (
    positionals.length !== 1 ||
    !["check", "build"].includes(positionals[0])
  ) {
    throw new Error(
      "Usage: node scripts/pack.mjs <check|build> [--source PATH] [--output PATH]",
    );
  }
  if (positionals[0] === "check") {
    const files = await prepare(values.source);
    await archiveBytes(files);
    console.log(
      `Authoring lint passed: ${files.size} declared archive files. Server inspection still required.`,
    );
  } else {
    console.log(await build(values.source, values.output));
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((error) => {
    console.error(`Pack build failed: ${error.message}`);
    process.exitCode = 1;
  });
}
