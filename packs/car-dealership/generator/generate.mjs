#!/usr/bin/env node
// Loads fixture data into a workspace where the Car Dealership pack is applied.

import process from "node:process";
import { parseArgs } from "node:util";
import { runScenario } from "./lib/runtime.mjs";
import * as showroom from "./scenarios/showroom.mjs";

const pack = {
  id: "attricat.car-dealership",
  blueprints: [
    "automotive_group",
    "brand",
    "body_type",
    "fuel_type",
    "paint_colour",
    "equipment",
    "showroom",
    "model",
    "vehicle",
  ],
  contexts: ["pl", "pl_web", "de", "de_web"],
  // Everything the showroom scenario writes: teams, reusable attributes, publications and rule runs.
  permissions: [
    "blueprints.read",
    "blueprints.write",
    "contexts.read",
    "records.read",
    "records.write",
    "records.publish",
    // Owners waive listing separation of duties: the generator both submits and approves.
    "records.unlock",
    "rules.read",
    "rules.manage",
    "members.manage",
  ],
};
const scenarios = { [showroom.id]: showroom };

const usage = `Usage: node generator/generate.mjs [options]

Options:
  --prefix <prefix>       Prefix the pack was applied with (default: cars)
  --scenario <name>       Fixture scenario: ${Object.keys(scenarios).join(", ")} (default: showroom)
  --size <profile>        Scenario profile (showroom: ${Object.keys(showroom.profiles).join(", ")}; default: small)
  --seed <number>         Deterministic seed (default: 214)
  --worktree <path>       Attricat worktree whose .worktree API_PORT to target
  --install               Build and apply the pack first when the prefix is not installed
  --concurrency <number>  Concurrent vehicle writes (default: 4)
  --resume                Resume the matching local checkpoint
  --status                Print matching checkpoint status without writing
  --dry-run               Print the work plan without contacting the API
  --no-publish            Leave records unpublished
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
      prefix: { type: "string", default: process.env.ATTRICAT_PACK_PREFIX ?? "cars" },
      scenario: { type: "string", default: "showroom" },
      size: { type: "string", default: "small" },
      seed: { type: "string", default: "214" },
      worktree: { type: "string" },
      concurrency: { type: "string", default: "4" },
      install: { type: "boolean", default: false },
      resume: { type: "boolean", default: false },
      status: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      "no-publish": { type: "boolean", default: false },
      progress: { type: "string", default: process.stdout.isTTY ? "tty" : "json" },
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
    publish: !values["no-publish"],
    progress: values.progress,
    checkpoint: values.checkpoint,
  };
  if (!/^[a-z][a-z0-9_]{0,31}$/.test(options.prefix) || options.prefix.endsWith("_"))
    throw new Error("--prefix must be the lowercase prefix used when applying the pack");
  if (!Number.isInteger(options.seed) || options.seed < 0)
    throw new Error("--seed must be a non-negative integer");
  if (!Number.isInteger(options.concurrency) || options.concurrency < 1 || options.concurrency > 16)
    throw new Error("--concurrency must be an integer from 1 to 16");
  if (!["tty", "json"].includes(options.progress))
    throw new Error("--progress must be tty or json");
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
