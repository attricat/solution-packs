// The default demonstration: Hurtownia Kowalik, a fictional hardware
// wholesaler, with units, products, materials, unit conversions and three months of
// multi-line goods and internal receipts and issues, followed by production orders
// that reserve, consume and produce stock. The stock items are created by
// the receipts themselves, and the last phase checks every stock level and
// reservation against the simulated history.

import { relationship, scalar } from "../lib/client.mjs";
import { runPool } from "../lib/runtime.mjs";
import {
  buildMovements,
  buildProduction,
  DOCUMENT_BLUEPRINTS,
  DOCUMENT_STATUSES,
  fromTenths,
  ITEM_KINDS,
  ORDER_STATUSES,
  orderTransitions,
  tenths,
  units,
} from "../data/warehouse.mjs";

export const id = "warehouse";

export const profiles = {
  micro: { products: 10, documents: 80, orders: 4 },
  small: { products: 36, documents: 600, orders: 16 },
};

const history = (ctx) =>
  buildMovements({ productCount: ctx.profile.products, count: ctx.profile.documents, seed: ctx.options.seed, today: ctx.today });

const production = (ctx) => {
  const { products, expected } = history(ctx);
  return buildProduction({ products, expected, count: ctx.profile.orders, seed: ctx.options.seed });
};

/** Records one production order creates: itself and its lines. */
const orderRecords = (order) => 1 + order.materials.length + order.outputs.length;
/** Records one receipt or issue creates: itself and its lines. */
const documentRecords = (document) => 1 + document.lines.length;

// Production orders depend on the seed's stock, so their records are counted
// for seed 0: a run with another seed may create a few fewer.
export const plan = (profile) => {
  const { products, documents, expected } = buildMovements({
    productCount: profile.products,
    count: profile.documents,
    seed: 0,
    today: new Date(0),
  });
  const conversions = products.reduce((total, product) => total + product.packs.length, 0);
  const { orders } = buildProduction({ products, expected, count: profile.orders, seed: 0 });
  return {
    // Stock items are not counted: the first receipt of each product creates one.
    records: units.length + products.length + conversions
      + documents.reduce((total, document) => total + documentRecords(document), 0)
      + orders.reduce((total, order) => total + orderRecords(order), 0),
    units: units.length,
    products: products.length,
    stock_items: products.length,
    unit_conversions: conversions,
    documents: documents.length,
    production_orders: orders.length,
  };
};

/** A record form's saved value of attribute `code`. */
const formValue = (form, code) => form.values.find((value) => value.attribute_code === code)?.value;

/** Creates one record unless the checkpoint already holds its ID. */
const createOnce = async (ctx, bucket, key, create) => {
  const ids = (ctx.state[bucket] ??= {});
  if (ids[key]) return ids[key];
  const record = await create();
  ids[key] = record.id;
  ctx.recordsCreated();
  await ctx.save();
  return record.id;
};

export const phases = [
  {
    name: "reference-data",
    run: async (ctx) => {
      const { client, code, state } = ctx;
      const create = (blueprint, values, kind, ordinal) =>
        client.createRecord(code(blueprint), values, ctx.metadata(kind, ordinal), [ctx.tag]);
      for (const [index, unit] of units.entries())
        await createOnce(ctx, "units", unit.code, () =>
          create("unit", [scalar("code", unit.code), scalar("name", unit.name)], "unit", index),
        );
      const { products } = history(ctx);
      for (const [index, product] of products.entries()) {
        // Products have a SKU, materials a material code.
        await createOnce(ctx, "products", product.key, () =>
          create(product.kind, [
            scalar("name", product.name),
            scalar(product.kind === ITEM_KINDS.material ? "code" : "sku", product.sku),
            relationship("base_unit", state.units[product.unit]),
            ...(product.scrap !== undefined ? [scalar("scrap_price", product.scrap)] : []),
          ], product.kind, index),
        );
        for (const pack of product.packs)
          await createOnce(ctx, "conversions", `${product.key}:${pack.unit}`, () =>
            create("unit_conversion", [
              scalar("label", pack.label),
              relationship("item", state.products[product.key]),
              relationship("unit", state.units[pack.unit]),
              scalar("factor", pack.factor),
            ], "unit_conversion", index),
          );
      }
    },
  },
  {
    name: "documents",
    run: async (ctx) => {
      const { client, code, options, state } = ctx;
      const { documents } = history(ctx);
      state.documents ??= {};
      // Documents are posted in order, since an issue needs the stock earlier
      // receipts of any product brought; a document's lines are written
      // concurrently.
      for (const document of documents) {
        if (state.documents[document.index]?.done) continue;
        const ids = (state.documents[document.index] ??= { lines: [] });
        const blueprint = DOCUMENT_BLUEPRINTS[document.kind];
        const metadata = ctx.metadata(document.kind, document.index);
        try {
          if (!ids.id) {
            // A new document is a draft by default.
            ids.id = (await client.createRecord(code(blueprint), [
              scalar("document_date", document.date),
              ...(document.supplier ? [scalar("supplier", document.supplier)] : []),
              ...(document.recipient ? [scalar("recipient", document.recipient)] : []),
              ...(document.purpose ? [scalar("purpose", document.purpose)] : []),
              ...(document.corrected !== undefined ? [relationship("corrected_document", state.documents[document.corrected].id)] : []),
              ...(document.reason ? [scalar("reason", document.reason)] : []),
            ], metadata, [ctx.tag])).id;
            ctx.recordsCreated();
            await ctx.save();
          }
          await runPool([...document.lines.entries()], options.concurrency, async ([position, line]) => {
            if (ids.lines[position]) return;
            const record = await client.createRecord(code(`${blueprint}_line`), [
              relationship("document", ids.id),
              relationship("item", state.products[line.product]),
              ...(line.corrects
                ? [
                    relationship("corrected_line", state.documents[line.corrects.document].lines[line.corrects.line]),
                    ...(line.quantity !== undefined ? [scalar("quantity_change", line.quantity)] : []),
                  ]
                : [scalar("quantity", line.quantity)]),
              ...(line.conversion ? [relationship("conversion", state.conversions[`${line.product}:${line.conversion}`])] : []),
              ...(line.price !== undefined ? [scalar("unit_price_net", line.price)] : []),
            ], metadata, [ctx.tag]);
            ids.lines[position] = record.id;
            ctx.recordsCreated();
            await ctx.save();
          });
          // Posting moves every line's stock at once; status edits name the
          // version they change.
          if (document.status !== DOCUMENT_STATUSES.draft) {
            const form = await client.get(`/v1/records/${ids.id}`);
            if (formValue(form, "status") !== document.status)
              await client.updateRecord(ids.id, {
                expected_updated_at: form.record.updated_at,
                values: [scalar("status", document.status)],
              });
          }
        } catch (error) {
          error.message = `document ${document.index} (${document.kind}): ${error.message}`;
          throw error;
        }
        ids.done = true;
        await ctx.save();
      }
    },
  },
  {
    name: "production",
    run: async (ctx) => {
      const { client, code, state } = ctx;
      const { orders } = production(ctx);
      state.orders ??= {};
      // Orders run one by one: each reserves stock the next must not take.
      for (const order of orders) {
        if (state.orders[order.index]?.done) continue;
        const ids = (state.orders[order.index] ??= {});
        const create = (blueprint, values, kind) =>
          client.createRecord(code(blueprint), values, ctx.metadata(kind, order.index), [ctx.tag]);
        ids.order ??= (await create("production_order", [scalar("status", ORDER_STATUSES.draft)], "production_order")).id;
        ids.lines ??= [];
        const lines = [
          ...order.materials.map((line) => ["production_material", line]),
          ...order.outputs.map((line) => ["production_output", line]),
        ];
        for (const [position, [blueprint, line]] of lines.entries()) {
          if (ids.lines[position]) continue;
          const record = await create(blueprint, [
            relationship("production_order", ids.order),
            relationship("item", state.products[line.item]),
            scalar("quantity", fromTenths(line.base)),
            ...(line.kind ? [scalar("kind", line.kind)] : []),
          ], blueprint);
          ids.lines[position] = record.id;
          ctx.recordsCreated();
          await ctx.save();
        }
        // Status edits name the version they change.
        for (const status of orderTransitions(order.status)) {
          const form = await client.get(`/v1/records/${ids.order}`);
          if (formValue(form, "status") === status) continue;
          await client.updateRecord(ids.order, {
            expected_updated_at: form.record.updated_at,
            values: [scalar("status", status)],
          });
        }
        ids.done = true;
        ctx.recordsCreated();
        await ctx.save();
      }
    },
  },
  {
    name: "verify",
    run: async (ctx) => {
      const { client, code, state } = ctx;
      const { expected, reserved } = production(ctx);
      const mismatches = [];
      for (const [product, level] of Object.entries(expected)) {
        const found = await client.post("/v1/records/search", {
          blueprint: { code: code("stock_item") },
          query: "",
          filters: [],
          relationship_filters: [{ field: "item", selected_target_ids: [state.products[product]] }],
          page: { size: 2, cursor: null },
        });
        const [item] = found.items ?? [];
        if (!item) {
          mismatches.push({ product, expected: fromTenths(level), actual: null });
          continue;
        }
        const form = await client.get(`/v1/records/${item.id}`);
        const actual = formValue(form, "quantity") ?? 0;
        if (tenths(actual) !== level) mismatches.push({ product, expected: fromTenths(level), actual });
        const held = formValue(form, "reserved") ?? 0;
        if (tenths(held) !== reserved[product])
          mismatches.push({ product, reserved: fromTenths(reserved[product]), actual: held });
      }
      if (mismatches.length > 0) {
        const error = new Error(`${mismatches.length} stock levels differ from the simulated history`);
        error.details = mismatches;
        throw error;
      }
      ctx.progress.event("verified", { stock_items: Object.keys(expected).length });
    },
  },
];
