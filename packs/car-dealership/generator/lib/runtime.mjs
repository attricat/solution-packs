import { existsSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { assertLocalTarget, createClient, isNotFound } from "./client.mjs";
import { installPack } from "./install.mjs";
import { Progress } from "./progress.mjs";
import { resolveToken } from "./session.mjs";

const stateDirectory = fileURLToPath(new URL("../../.generator-state/", import.meta.url));
const now = () => new Date().toISOString();

// Concurrent work items save the same checkpoint, so writes are serialized.
let writes = Promise.resolve();
const atomicJson = (path, value) => {
  writes = writes.then(async () => {
    await mkdir(dirname(path), { recursive: true });
    const temporary = `${path}.${process.pid}.tmp`;
    await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`);
    await rename(temporary, path);
  });
  return writes;
};

const readCheckpoint = async (path) => JSON.parse(await readFile(path, "utf8"));

class Interrupted extends Error {}

export const runPool = async (items, concurrency, work) => {
  let cursor = 0;
  const worker = async () => {
    while (cursor < items.length) {
      const item = items[cursor++];
      await work(item);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, worker),
  );
};

/** Reads the API port that `just setup` assigned to an Attricat worktree. */
export const worktreeServer = async (worktree) => {
  const file = await readFile(resolve(worktree, ".worktree"), "utf8");
  const port = file.match(/^API_PORT=(\d+)$/m)?.[1];
  if (!port) throw new Error(`${worktree}/.worktree does not define API_PORT`);
  return `http://127.0.0.1:${port}/api`;
};

/**
 * Runs a scenario against blueprints a pack application created. A scenario
 * exports `id`, `profiles`, `plan(profile)` and `phases`: an ordered list of
 * `{ name, run(ctx) }`, resumed by name from the checkpoint. Each phase keeps
 * its resumable cursor in `ctx.state` and calls `ctx.save()` after each
 * durable unit of work.
 */
export const runScenario = async (pack, scenario, options) => {
  const startedAt = Date.now();
  const profile = scenario.profiles[options.size];
  if (!profile)
    throw new Error(
      `Unknown size ${options.size}; available: ${Object.keys(scenario.profiles).join(", ")}`,
    );
  const plan = scenario.plan(profile);
  const datasetId = `${pack.id}:${scenario.id}:${options.prefix}:${options.size}:seed${options.seed}`;
  const checkpointPath = options.checkpoint
    ? resolve(options.checkpoint)
    : resolve(stateDirectory, `${scenario.id}-${options.prefix}-${options.size}-seed${options.seed}.json`);
  const output = { pack: pack.id, scenario: scenario.id, prefix: options.prefix, size: options.size, seed: options.seed, dataset_id: datasetId, plan, checkpoint: checkpointPath };
  if (options.dryRun) return process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
  if (options.status) {
    const state = existsSync(checkpointPath) ? await readCheckpoint(checkpointPath) : { status: "not_started" };
    return process.stdout.write(`${JSON.stringify({ ...output, ...state }, null, 2)}\n`);
  }
  const server = assertLocalTarget(
    options.worktree
      ? await worktreeServer(options.worktree)
      : (process.env.ATTRICAT_SERVER ?? "http://127.0.0.1:3000/api"),
  );
  const permissions = [...pack.permissions, ...(options.install ? ["solution_packs.manage"] : [])];
  const token = await resolveToken({
    server,
    permissions,
    cachePath: resolve(stateDirectory, `token-${new URL(server).port || "default"}.json`),
    log: (message) => process.stdout.write(`${message}\n`),
  });
  if (existsSync(checkpointPath) && !options.resume)
    throw new Error(`Checkpoint already exists at ${checkpointPath}; use --resume or choose a new --seed/checkpoint.`);
  const phaseNames = ["preflight", ...scenario.phases.map(({ name }) => name)];
  const checkpoint = existsSync(checkpointPath)
    ? await readCheckpoint(checkpointPath)
    : { dataset_id: datasetId, started_at: now(), phase: phaseNames[0], state: {}, counts: { records: 0 } };
  if (checkpoint.dataset_id !== datasetId)
    throw new Error("Checkpoint does not match the selected scenario, prefix, size, and seed.");

  const progress = new Progress(options, plan, startedAt);
  const client = createClient(server, token, progress);
  progress.completedRecords = checkpoint.counts.records;
  progress.lastSample.records = checkpoint.counts.records;
  const persist = () => atomicJson(checkpointPath, checkpoint);
  const code = (key) => `${options.prefix}_${key}`;
  let interrupted = false;
  const stop = () => {
    interrupted = true;
  };
  const ctx = {
    client,
    options,
    profile,
    progress,
    code,
    state: checkpoint.state,
    tag: `generator:${scenario.id}`,
    today: new Date(`${checkpoint.started_at.slice(0, 10)}T00:00:00Z`),
    metadata: (kind, ordinal) => ({ generator_dataset: datasetId, generator_kind: kind, generator_ordinal: ordinal }),
    publish: async (recordId) => {
      if (options.publish) await client.publishAll(recordId);
    },
    recordsCreated: (count = 1) => {
      checkpoint.counts.records += count;
      progress.tick({ records: count });
    },
    save: async () => {
      await persist();
      if (interrupted) throw new Interrupted();
    },
  };

  process.once("SIGINT", stop);
  try {
    progress.event("starting", { dataset_id: datasetId, server });
    await client.get("/health");
    for (const name of phaseNames.slice(phaseNames.indexOf(checkpoint.phase))) {
      progress.phase = name;
      if (name === "preflight") {
        // The pack must be applied with the same prefix; --install applies it when it is not.
        const installed = await client
          .get(`/blueprints/by-code/${code(pack.blueprints.at(-1))}`)
          .then(() => true, (error) => (isNotFound(error) ? false : Promise.reject(error)));
        if (!installed && options.install) {
          progress.event("installing", { prefix: options.prefix });
          const result = await installPack(client, options.prefix);
          progress.event("installed", result);
        }
        ctx.state.blueprints = {};
        for (const key of pack.blueprints) {
          try {
            const { blueprint } = await client.get(`/blueprints/by-code/${code(key)}`);
            ctx.state.blueprints[key] = { id: blueprint.id, version: blueprint.version };
          } catch (error) {
            if (!isNotFound(error)) throw error;
            throw new Error(
              `Blueprint ${code(key)} is not published. Apply the ${pack.id} pack with --prefix ${options.prefix}, or rerun with --install.`,
            );
          }
        }
        ctx.state.contexts = {};
        for (const key of pack.contexts)
          ctx.state.contexts[key] = (await client.get(`/contexts/${code(key)}`)).id;
      } else await scenario.phases.find((phase) => phase.name === name).run(ctx);
      checkpoint.phase = phaseNames[phaseNames.indexOf(name) + 1] ?? "complete";
      await ctx.save();
    }
    checkpoint.completed_at = now();
    delete checkpoint.error;
    await persist();
    progress.event("complete", { checkpoint: checkpointPath });
  } catch (error) {
    if (!(error instanceof Interrupted)) {
      checkpoint.failed_at = now();
      checkpoint.error = error.message;
      await persist();
      throw error;
    }
    checkpoint.interrupted_at = now();
    await persist();
    progress.event("interrupted", { checkpoint: checkpointPath, resumable: true });
    process.exitCode = 130;
  } finally {
    process.removeListener("SIGINT", stop);
  }
};
