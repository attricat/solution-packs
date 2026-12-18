#!/usr/bin/env node
// Loads fixture data into a workspace where the Inventory pack is applied.

import process from "node:process";
import { parseArgs } from "node:util";
import { runScenario } from "./lib/runtime.mjs";
import * as warehouse from "./scenarios/warehouse.mjs";

const pack = {
  id: "attricat.inventory",
  // The last one tells whether the pack is applied with the prefix.
  blueprints: ["unit", "product", "material", "unit_conversion", "stock_item", "goods_receipt", "goods_issue", "goods_receipt_line", "goods_issue_line", "internal_receipt", "internal_issue", "internal_receipt_line", "internal_issue_line", "goods_receipt_correction", "goods_issue_correction", "goods_receipt_correction_line", "goods_issue_correction_line"],
  contexts: [],
  permissions: ["blueprints.read", "records.read", "records.write"],
};
const scenarios = { [warehouse.id]: warehouse };

/** Option defaults, shown in the usage text as well. */
const defaults = {
  prefix: "inv",
  scenario: warehouse.id,
  size: "small",
  seed: 214,
  concurrency: 4,
};
const MAX_CONCURRENCY = 16;
const progressFormats = { tty: "tty", json: "json" };

const usage = `Usage: node generator/generate.mjs [options]

Options:
  --prefix <prefix>       Prefix the pack was applied with (default: ${defaults.prefix})
  --scenario <name>       Fixture scenario: ${Object.keys(scenarios).join(", ")} (default: ${defaults.scenario})
  --size <profile>        Scenario profile (${warehouse.id}: ${Object.keys(warehouse.profiles).join(", ")}; default: ${defaults.size})
  --seed <number>         Deterministic seed (default: ${defaults.seed})
  --worktree <path>       Attricat worktree whose .worktree API_PORT to target
  --install               Build and apply the pack first when the prefix is not installed
  --concurrency <number>  Document lines written concurrently (default: ${defaults.concurrency})
  --resume                Resume the matching local checkpoint
  --status                Print matching checkpoint status without writing
  --dry-run               Print the work plan without contacting the API
  --progress <tty|json>   Progress format (default: tty when interactive)
  --checkpoint <path>     Override checkpoint location
  --help                  Show this help

Without --worktree, ATTRICAT_SERVER is the API base URL including /api
(default http://127.0.0.1:3000/api). ATTRICAT_TOKEN is used when set; otherwise
the generator signs in with the server's sample owner account, if it has one,
and creates a short-lived token. Non-local targets are refused unless
ALLOW_NON_LOCAL_GENERATOR_TARGET=1.`;

const run = async () => {
  const { values } = parseArgs({
    options: {
      prefix: { type: "string", default: process.env.ATTRICAT_PACK_PREFIX ?? defaults.prefix },
      scenario: { type: "string", default: defaults.scenario },
      size: { type: "string", default: defaults.size },
      seed: { type: "string", default: String(defaults.seed) },
      worktree: { type: "string" },
      concurrency: { type: "string", default: String(defaults.concurrency) },
      install: { type: "boolean", default: false },
      resume: { type: "boolean", default: false },
      status: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      progress: { type: "string", default: process.stdout.isTTY ? progressFormats.tty : progressFormats.json },
      checkpoint: { type: "string" },
      help: { type: "boolean", default: false },
    },
  });
  if (values.help) return process.stdout.write(`${usage}\n`);
  const options = {
    prefix: values.prefix,
    size: values.size,
    seed: Number(values.seed),
    worktree: values.worktree,
    concurrency: Number(values.concurrency),
    install: values.install,
    resume: values.resume,
    status: values.status,
    dryRun: values["dry-run"],
    publish: false,
    progress: values.progress,
    checkpoint: values.checkpoint,
  };
  if (!/^[a-z][a-z0-9_]{0,31}$/.test(options.prefix) || options.prefix.endsWith("_"))
    throw new Error("--prefix must be the lowercase prefix used when applying the pack");
  if (!Number.isInteger(options.seed) || options.seed < 0)
    throw new Error("--seed must be a non-negative integer");
  if (!Number.isInteger(options.concurrency) || options.concurrency < 1 || options.concurrency > MAX_CONCURRENCY)
    throw new Error(`--concurrency must be an integer from 1 to ${MAX_CONCURRENCY}`);
  if (!Object.values(progressFormats).includes(options.progress))
    throw new Error(`--progress must be ${Object.values(progressFormats).join(" or ")}`);
  const scenario = scenarios[values.scenario];
  if (!scenario)
    throw new Error(`Unknown scenario ${values.scenario}; available: ${Object.keys(scenarios).join(", ")}`);
  await runScenario(pack, scenario, options);
};

run().catch((error) => {
  console.error(`\nGenerator failed: ${error.message}`);
  if (error.details) console.error(JSON.stringify(error.details, null, 2));
  process.exitCode = 1;
});
