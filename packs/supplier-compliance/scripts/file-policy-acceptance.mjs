// Uploads real files to every file attribute of fresh records built from the
// pack's own sample definitions. Proves advertised types are accepted and
// unsupported bytes refused. Safe only in a disposable workspace.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { parse } from "yaml";
import { host } from "./host.mjs";
const manifest = JSON.parse(
  await readFile(
    new URL("../pack/solution-pack.template.json", import.meta.url),
    "utf8",
  ),
);
const { api, auth, create, until, test, finish, mapping } = await host(
  manifest.id,
);
const dataset = JSON.parse(
  await readFile(
    new URL("../pack/sample-data/sample-data.json", import.meta.url),
    "utf8",
  ),
);
const extra = JSON.parse(
  await readFile(
    new URL("./file-policy-fixtures.json", import.meta.url),
    "utf8",
  ).catch(() => "[]"),
);
const me = `user:${(await api("/auth/session")).user_id}`;
const suffix = Date.now().toString(36);
const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n",
);
const SAMPLES = {
  pdf: [PDF, "application/pdf", "Sample policy probe.pdf"],
  txt: [
    Buffer.from("Fictional policy probe text."),
    "text/plain",
    "Sample policy probe.txt",
  ],
  png: [
    Buffer.from(
      "89504e470d0a1a0a0000000d4948445200000001000000010806000000" +
        "1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082",
      "hex",
    ),
    "image/png",
    "Sample policy probe.png",
  ],
};
const blueprints = {};
const dir = new URL("../pack/blueprints/", import.meta.url);
for (const name of await readdir(dir)) {
  const b = parse(await readFile(new URL(name, dir), "utf8"));
  blueprints[`blueprints/${b.code}`] = b;
}
const sampleId = (key) => mapping(key).target_id;
function payload(row, b) {
  const unique = new Set((b.unique_keys ?? []).flatMap((k) => k.attributes));
  const fields = {};
  for (const f of row.facts ?? []) {
    const code = f.attribute.split("/").pop();
    fields[code] = unique.has(code) ? `POLICY-${suffix}-${code}` : f.value;
  }
  for (const code of row.principals ?? []) fields[code] = me;
  const links = {};
  for (const r of row.relationships ?? [])
    links[r.attribute.split("/").pop()] = r.targets.map(sampleId);
  return { fields, links };
}
async function upload(record, attribute, kind, expected) {
  const [bytes, type, filename] = SAMPLES[kind] ?? [
    Buffer.from([0, 1, 2, 3]),
    "application/octet-stream",
    "Sample policy probe.bin",
  ];
  const body = new FormData();
  body.append("files", new Blob([bytes], { type }), filename);
  const r = await fetch(
    `${process.env.ATTRICAT_SERVER}/records/${record}/file-attributes/${attribute}/uploads`,
    { method: "POST", headers: auth, body },
  );
  const data = await r.json();
  assert.equal(
    r.status,
    expected,
    `${attribute} ${kind}: ${JSON.stringify(data)}`,
  );
  return data;
}
for (const [key, b] of Object.entries(blueprints)) {
  const files = b.attributes.filter((a) => a.value_type === "file");
  if (!files.length) continue;
  await test(`${b.code} file attributes accept every advertised type and refuse unsupported bytes`, async () => {
    const row =
      dataset.records.find((e) => e.blueprint === key) ??
      extra.find((e) => e.blueprint === key);
    assert.ok(row, `No sample or fixture definition for ${key}`);
    const { fields, links } = payload(row, b);
    const record = await create(b.code, fields, links);
    for (const a of files) {
      for (const ext of a.allowed_extensions ?? []) {
        const kind =
          ext === "jpg" || ext === "jpeg" || ext === "webp" ? null : ext;
        if (!kind || !SAMPLES[kind]) continue;
        const uploaded = await upload(record.id, a.code, kind, 201);
        if (kind === "pdf") {
          const id = uploaded.files.at(-1).id;
          await until(
            `${a.code} processed`,
            () => api(`/files/${id}`),
            (f) => f.status === "ready",
          );
          const download = await fetch(
            `${process.env.ATTRICAT_SERVER}/files/${id}/download`,
            { headers: auth },
          );
          assert.equal(download.status, 200);
          assert.match(await download.text(), /^%PDF-/);
        }
      }
      await upload(record.id, a.code, "bin", 415);
    }
  });
}
finish();
