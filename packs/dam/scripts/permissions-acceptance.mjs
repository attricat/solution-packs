// Additional read-only security checks against the qualified synthetic dataset.
import assert from "node:assert/strict";
import { host } from "./host.mjs";
const { id, code, api, test, finish } = await host("attricat.dam");
const form = await api(`/v1/records/${id("license-current")}`);
const file = form.values.find(
  (v) => v.kind === "file" && v.attribute_code === "evidence_files",
).files[0].id;
await test("write-only actor cannot read records, related labels, search or evidence files", async () => {
  const token = await api(
      "/personal-access-tokens",
      "POST",
      { label: "DAM no-read acceptance", permissions: ["records.write"] },
      201,
    ),
    credential = { authorization: `Bearer ${token.secret}` };
  try {
    await api(
      `/v1/records/${id("license-current")}`,
      "GET",
      undefined,
      403,
      "forbidden",
      credential,
    );
    await api(`/files/${file}`, "GET", undefined, 403, "forbidden", credential);
    await api(
      `/files/${file}/download`,
      "GET",
      undefined,
      403,
      "forbidden",
      credential,
    );
    await api(
      "/v1/records/labels",
      "POST",
      { record_ids: [id("studio"), id("launch")] },
      403,
      "forbidden",
      credential,
    );
    await api(
      "/v1/records/search",
      "POST",
      { blueprint: { code: code("digital_asset") } },
      403,
      "forbidden",
      credential,
    );
  } finally {
    await api(
      `/personal-access-tokens/${token.id ?? token.token.id}`,
      "DELETE",
      undefined,
      204,
    );
  }
});
await test("ordinary reader sees permitted records but cannot mutate or administer packs", async () => {
  const token = await api(
      "/personal-access-tokens",
      "POST",
      { label: "DAM reader acceptance", permissions: ["records.read"] },
      201,
    ),
    credential = { authorization: `Bearer ${token.secret}` };
  try {
    assert.equal(
      (
        await api(
          `/v1/records/${id("asset-current")}`,
          "GET",
          undefined,
          200,
          undefined,
          credential,
        )
      ).record.id,
      id("asset-current"),
    );
    await api(
      `/v1/records/${id("asset-current")}`,
      "PUT",
      { values: [] },
      403,
      "forbidden",
      credential,
    );
    await api(
      "/solution-packs/applications",
      "GET",
      undefined,
      403,
      "forbidden",
      credential,
    );
    const download = await fetch(
      `${process.env.ATTRICAT_SERVER}/files/${file}/download`,
      { headers: credential, redirect: "error" },
    );
    assert.equal(download.status, 200);
    assert.match(await download.text(), /Fictional training media/);
    const body = new FormData();
    body.append(
      "files",
      new Blob(["Fictional evidence"], { type: "text/plain" }),
      "Sample evidence.txt",
    );
    const denied = await fetch(
      `${process.env.ATTRICAT_SERVER}/records/${id("license-current")}/file-attributes/evidence_files/uploads`,
      { method: "POST", headers: credential, body },
    );
    assert.equal(denied.status, 403);
    assert.equal((await denied.json()).error.code, "forbidden");
  } finally {
    await api(
      `/personal-access-tokens/${token.id ?? token.token.id}`,
      "DELETE",
      undefined,
      204,
    );
  }
});
finish();
