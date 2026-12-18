import { readFile, readdir } from "node:fs/promises";
import { parse } from "yaml";
export const fakeId = (n) =>
  `00000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;
const pack = new URL("../pack/", import.meta.url);
const samples = JSON.parse(
  await readFile(new URL("sample-data/sample-data.json", pack), "utf8"),
).records;
const definitions = Object.fromEntries(
  await Promise.all(
    (await readdir(new URL("blueprints/", pack)))
      .filter((f) => f.endsWith(".yaml"))
      .map(async (f) => {
        const b = parse(
          await readFile(new URL(`blueprints/${f}`, pack), "utf8"),
        );
        return [b.code, b];
      }),
  ),
);
export async function fixture() {
  let n = 10,
    tick = 0;
  const contexts = [
    { id: fakeId(1), code: "default", data: {}, parent_id: null },
  ];
  for (const key of ["web_en", "catalog_fr"]) {
    const c = JSON.parse(
      await readFile(new URL(`contexts/${key}.json`, pack), "utf8"),
    );
    contexts.push({
      id: fakeId(contexts.length + 1),
      code: `fixture_${key}`,
      data: c.data,
      parent_id: fakeId(1),
    });
  }
  const context = (key) =>
    key === "default"
      ? contexts[0]
      : contexts.find((c) => c.code === `fixture_${key}`);
  const blueprints = Object.fromEntries(
    Object.keys(definitions)
      .sort()
      .map((key) => [
        key,
        { id: fakeId(n++), code: `fixture_${key}`, version: 1 },
      ]),
  );
  const ids = Object.fromEntries(
    samples.map((e) => [e.key.split("/")[1], fakeId(n++)]),
  );
  const forms = new Map();
  for (const sample of samples) {
    const key = sample.key.split("/")[1],
      role = sample.blueprint.split("/")[1],
      b = blueprints[role],
      definition = definitions[role];
    const values = sample.facts.map((f) => ({
      kind: "scalar",
      attribute_code: f.attribute.split("/").at(-1),
      context_id: context(f.context?.split("/")[1] ?? "default").id,
      value: f.value,
    }));
    for (const attr of definition.attributes)
      if (
        attr.default_value !== undefined &&
        !values.some((v) => v.attribute_code === attr.code)
      )
        values.push({
          kind: "scalar",
          attribute_code: attr.code,
          context_id: fakeId(1),
          value: attr.default_value,
        });
    for (const rel of sample.relationships)
      for (const target of rel.targets)
        values.push({
          kind: "relationship",
          attribute_code: rel.attribute.split("/").at(-1),
          context_id: context(rel.context?.split("/")[1] ?? "default").id,
          target_record_id: ids[target.split("/")[1]],
        });
    forms.set(ids[key], {
      record: {
        id: ids[key],
        blueprint_id: b.id,
        blueprint_version: b.version,
        updated_at: "2026-01-01T00:00:00Z",
      },
      values,
      blueprint: {
        blueprint: { ...b },
        attributes: definition.attributes.map((a) => ({
          ...a,
          context_editable: a.context_editable ?? "all",
          context_fallback: a.context_fallback ?? "default",
        })),
      },
    });
  }
  const config = {
    format_version: 1,
    policy_version: "0.1.0",
    blueprints,
    channels: [
      {
        context_code: context("web_en").code,
        channel_id: ids["channel-web"],
        market_id: ids["market-us"],
      },
      {
        context_code: context("catalog_fr").code,
        channel_id: ids["channel-catalog"],
        market_id: ids["market-fr"],
      },
    ],
  };
  const set = (key, field, value, ctx = "default") => {
    const f = forms.get(ids[key]),
      context_id = context(ctx).id;
    f.values = f.values.filter(
      (v) => v.attribute_code !== field || v.context_id !== context_id,
    );
    if (value !== undefined)
      f.values.push({
        kind: "scalar",
        attribute_code: field,
        context_id,
        value,
      });
    f.record.updated_at = new Date(
      Date.UTC(2026, 0, 1) + ++tick * 1000,
    ).toISOString();
  };
  const client = {
    async get(route) {
      if (route === "/contexts") return structuredClone(contexts);
      const id = route.split("/").at(-1);
      if (!forms.has(id)) throw new Error("Unexpected fixture lookup");
      return structuredClone(forms.get(id));
    },
    async search(body) {
      if (
        body.blueprint.code !== blueprints.variant.code ||
        body.relationship_filters[0].field !== "product"
      )
        throw new Error("Unexpected search contract");
      const target = body.relationship_filters[0].selected_target_ids[0];
      const variants = [...forms.values()]
        .filter(
          (f) =>
            f.record.blueprint_id === blueprints.variant.id &&
            f.values.some(
              (v) =>
                v.attribute_code === "product" && v.target_record_id === target,
            ),
        )
        .reverse();
      const start = Number(body.page.cursor ?? 0),
        end = start + body.page.size;
      return {
        items: variants.slice(start, end).map((f) => ({ id: f.record.id })),
        next_cursor: end < variants.length ? String(end) : null,
      };
    },
  };
  const ready = () => {
    for (const key of ["info-tee", "info-mug"])
      set(key, "editorial_state", "reviewed");
    set(
      "info-tee",
      "description",
      "Description française fictive.",
      "catalog_fr",
    );
  };
  const input = {
    client,
    config,
    contextCode: context("web_en").code,
    productIds: [ids["info-tee"], ids["info-mug"]],
  };
  return {
    input,
    client,
    config,
    contexts,
    context,
    forms,
    ids,
    set,
    ready,
    definitions,
  };
}
