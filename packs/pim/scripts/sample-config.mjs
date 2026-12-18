#!/usr/bin/env node
// Local-only convenience for an explicitly sample-selected, reviewed plan.
// This does not apply a plan or contact the host. Use only after successful apply.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import { validateRuntime } from "../src/pim/companion.mjs";
const [planFile, output] = process.argv.slice(2);
assert.ok(
  planFile && output,
  "Usage: node scripts/sample-config.mjs REVIEWED_PLAN NEW_RUNTIME_FILE",
);
const plan = JSON.parse(await readFile(planFile, "utf8"));
assert.equal(plan.pack_id, "attricat.pim");
assert.equal(plan.ready, true);
assert.equal(plan.sample_data_selected, true);
const get = (key) => {
  const result = plan.mappings.find((m) => m.logical_key === key);
  assert.ok(result, `Missing mapping ${key}`);
  return result;
};
const config = {
  format_version: 1,
  policy_version: "0.1.0",
  source_archive_sha256: plan.archive_sha256,
  blueprints: Object.fromEntries(
    [
      "product",
      "product_information",
      "variant",
      "brand",
      "category",
      "channel",
      "market",
    ].map((key) => {
      const m = get(`blueprints/${key}`);
      return [
        key,
        { id: m.target_id, code: m.target_code, version: m.target_version },
      ];
    }),
  ),
  channels: [
    ["web_en", "channel-web", "market-us"],
    ["catalog_fr", "channel-catalog", "market-fr"],
  ].map(([context, channel, market]) => ({
    context_code: get(`contexts/${context}`).target_code,
    channel_id: get(`sample-records/${channel}`).target_id,
    market_id: get(`sample-records/${market}`).target_id,
  })),
};
assert.ok(validateRuntime(config), JSON.stringify(validateRuntime.errors));
await mkdir(path.dirname(path.resolve(output)), { recursive: true });
await writeFile(output, JSON.stringify(config, null, 2) + "\n", {
  flag: "wx",
  mode: 0o600,
});
console.log(
  JSON.stringify(
    {
      mapping: output,
      contexts: config.channels.map((c) => c.context_code),
      product_ids: ["info-tee", "info-mug"].map(
        (key) => get(`sample-records/${key}`).target_id,
      ),
    },
    null,
    2,
  ),
);
