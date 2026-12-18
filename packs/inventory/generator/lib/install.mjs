import { readFile } from "node:fs/promises";
import { build } from "../../scripts/pack.mjs";

/**
 * Builds the pack from `pack/` and applies it with `prefix`, publishing its
 * blueprints, the same way `acli solution-pack plan create` and `apply` do. A plan
 * that is not ready is reported with its conflicts and nothing is applied.
 */
export const installPack = async (client, prefix) => {
  const archive = await build();
  const plan = await client.request(
    `/solution-packs/plans?prefix=${encodeURIComponent(prefix)}&blueprint_publication=publish`,
    { method: "POST", headers: { "content-type": "application/zstd" }, body: await readFile(archive) },
  );
  if (!plan.ready) {
    const reasons = [...new Set((plan.conflicts ?? []).map((conflict) => conflict.reason_code ?? JSON.stringify(conflict)))];
    throw new Error(
      `The pack cannot be applied with prefix ${prefix} (${reasons.join(", ") || "plan not ready"}). Choose another --prefix; existing blueprints are never updated.`,
    );
  }
  const application = await client.post(`/solution-packs/plans/${plan.id}/apply`);
  if (application.state !== "completed")
    throw new Error(`Applying plan ${plan.id} ended in state ${application.state}`);
  return { plan: plan.id, application: application.id, archive };
};
