// The default demonstration: a ten-brand dealer with four showrooms in Poland
// and Germany, evenly stocked across brands and models, with records in every
// sale and listing state, translated content, files, teams, reusable
// attributes, published web listings, and open data-quality findings.

import { readFile } from "node:fs/promises";
import { relationship, scalar } from "../lib/client.mjs";
import { runPool } from "../lib/runtime.mjs";
import {
  bodyTypes,
  brands,
  equipment,
  fuelTypes,
  groups,
  models,
  paintColours,
  showrooms,
} from "../data/catalog.mjs";
import { buildVehicles } from "../data/vehicles.mjs";
import { textPdf } from "../data/pdf.mjs";

export const id = "showroom";

export const profiles = {
  micro: { vehicles: 50 },
  small: { vehicles: 500 },
};

const referenceCount =
  groups.length +
  brands.length +
  bodyTypes.length +
  fuelTypes.length +
  Object.values(paintColours).flat().length +
  equipment.length +
  showrooms.length +
  models.length;

export const plan = (profile) => ({
  records: referenceCount + profile.vehicles,
  reference_records: referenceCount,
  vehicles: profile.vehicles,
});

const image = (() => {
  const cache = new Map();
  return async (name) => {
    if (!cache.has(name))
      cache.set(name, await readFile(new URL(`../assets/${name}.jpg`, import.meta.url)));
    return { name: `${name}.jpg`, type: "image/jpeg", bytes: cache.get(name) };
  };
})();

const pdf = (name, title, lines) => ({
  name,
  type: "application/pdf",
  bytes: textPdf(title, lines),
});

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

const translated = (ctx, attribute, [en, pl, de]) => [
  scalar(attribute, en),
  ...(pl && pl !== en ? [scalar(attribute, pl, ctx.state.contexts.pl)] : []),
  ...(de && de !== en ? [scalar(attribute, de, ctx.state.contexts.de)] : []),
];

const stagedFiles = async (ctx, blueprint, attribute, assets) => {
  const fileIds = [];
  for (const asset of assets)
    fileIds.push((await ctx.client.stageFile(ctx.state.blueprints[blueprint].id, attribute, asset)).id);
  return fileIds.length ? [{ attribute_code: attribute, context_id: null, file_ids: fileIds }] : [];
};

const teamPlan = [
  { key: "waw", name: "Sales Warszawa", members: ["owner", "editor"] },
  { key: "krk", name: "Sales Kraków", members: ["editor"] },
  { key: "ber", name: "Sales Berlin", members: ["admin"] },
  { key: "muc", name: "Sales München", members: ["admin", "editor"] },
  { key: "used", name: "Used car desk", members: ["owner", "admin"] },
];

const reusableAttributes = [
  { key: "towing_capacity_kg", definition: (code) => `code: ${code}\nname: Towing capacity (kg)\nvalue_type: integer\nvalue_schema: { type: integer, minimum: 0, maximum: 4000 }\nsearchable: true\n` },
  { key: "warranty_until", definition: (code) => `code: ${code}\nname: Extended warranty until\nvalue_type: date\nsearchable: true\n` },
  { key: "battery_health_pct", definition: (code) => `code: ${code}\nname: Battery health (%)\nvalue_type: integer\nvalue_schema: { type: integer, minimum: 0, maximum: 100 }\nsearchable: true\n` },
  { key: "fleet_number", definition: (code) => `code: ${code}\nname: Fleet number\nvalue_type: string\n` },
];

export const phases = [
  {
    name: "teams",
    run: async (ctx) => {
      const { client, code, state } = ctx;
      const directory = await client.get("/directory");
      const userByRole = Object.fromEntries(
        directory.users
          .filter((user) => user.active)
          .map((user) => [user.email.split("@")[0], user.id]),
      );
      const fallbackUser = directory.users.find((user) => user.active)?.id;
      state.users = Object.fromEntries(
        ["owner", "admin", "editor"].map((role) => [role, userByRole[role] ?? fallbackUser]),
      );
      const existing = await client.get("/workspace/teams");
      const teams = Array.isArray(existing) ? existing : (existing.items ?? []);
      state.teams ??= {};
      for (const team of teamPlan) {
        if (state.teams[team.key]) continue;
        const teamCode = `${code(team.key)}-sales`;
        const found = teams.find((entry) => entry.code === teamCode);
        state.teams[team.key] = found
          ? found.id
          : (
              await client.post("/workspace/teams", {
                code: teamCode,
                name: team.name,
                member_user_ids: [...new Set(team.members.map((role) => state.users[role]).filter(Boolean))],
              })
            ).id;
        await ctx.save();
      }
    },
  },
  {
    name: "reusable-attributes",
    run: async (ctx) => {
      const { client, code, state } = ctx;
      state.reusable ??= {};
      const existing = await client.get("/reusable-attributes");
      for (const attribute of reusableAttributes) {
        if (state.reusable[attribute.key]) continue;
        const attributeCode = code(attribute.key);
        let revision = existing.find((entry) => entry.code === attributeCode && entry.status === "published");
        if (!revision) {
          const draft = await client.post("/reusable-attributes", {
            definition: attribute.definition(attributeCode),
          });
          revision = await client.post(`/reusable-attribute-revisions/${draft.id}/publish`);
        }
        state.reusable[attribute.key] = {
          revision_id: revision.id,
          attribute_code: `${revision.namespace}:${revision.code}`,
        };
        await ctx.save();
      }
      if (!state.reusable_group) {
        const groupCode = code("used_vehicle_checks");
        const groupsList = await client.get("/reusable-attribute-groups");
        const found = groupsList.find((group) => group.code === groupCode);
        state.reusable_group = (
          found ??
          (await client.post("/reusable-attribute-groups", {
            code: groupCode,
            name: "Used vehicle checks",
            reusable_attribute_codes: [
              state.reusable.warranty_until.attribute_code,
              state.reusable.battery_health_pct.attribute_code,
            ],
          }))
        ).id;
        await ctx.save();
      }
    },
  },
  {
    name: "reference-data",
    run: async (ctx) => {
      const { client, code, state } = ctx;
      const create = (blueprint, values, kind, ordinal, files = []) =>
        client.createRecord(code(blueprint), values, ctx.metadata(kind, ordinal), [ctx.tag], files);
      for (const [index, group] of groups.entries())
        await createOnce(ctx, "groups", group.key, () =>
          create("automotive_group", [
            scalar("name", group.name),
            scalar("headquarters", group.headquarters),
            scalar("website", group.website),
          ], "automotive_group", index),
        );
      for (const [index, brand] of brands.entries())
        await createOnce(ctx, "brands", brand.key, () =>
          create("brand", [
            scalar("name", brand.name),
            scalar("country", brand.country),
            scalar("founded_year", brand.founded),
            scalar("headquarters", brand.headquarters),
            scalar("website", brand.website),
            scalar("brand_colour", brand.colour),
            relationship("group", state.groups[brand.group]),
            ...translated(ctx, "description", [
              `**${brand.name}** has built cars in ${brand.headquarters} since ${brand.founded}. Europa Motors sells new, demonstrator and used ${brand.name} cars in Poland and Germany.`,
              `**${brand.name}** produkuje samochody w ${brand.headquarters} od ${brand.founded} roku. Europa Motors oferuje nowe, demonstracyjne i używane samochody marki ${brand.name} w Polsce i Niemczech.`,
              `**${brand.name}** baut seit ${brand.founded} Autos in ${brand.headquarters}. Europa Motors verkauft neue, Vorführ- und Gebrauchtwagen von ${brand.name} in Polen und Deutschland.`,
            ]),
            scalar("meta_title", `${brand.name} cars | Europa Motors`),
            scalar("meta_title", `Samochody ${brand.name} | Europa Motors`, state.contexts.pl),
            scalar("meta_title", `${brand.name} Fahrzeuge | Europa Motors`, state.contexts.de),
          ], "brand", index),
        );
      // Parents precede their children in the catalogue, so a parent ID exists when needed.
      for (const [index, body] of bodyTypes.entries())
        await createOnce(ctx, "body_types", body.code, async () =>
          create("body_type", [
            ...translated(ctx, "name", body.names),
            scalar("code", body.code),
            ...(body.parent ? [relationship("parent", state.body_types[body.parent])] : []),
          ], "body_type", index, body.image ? await stagedFiles(ctx, "body_type", "image", [await image(body.image)]) : []),
        );
      for (const [index, fuel] of fuelTypes.entries())
        await createOnce(ctx, "fuel_types", fuel.code, () =>
          create("fuel_type", [
            ...translated(ctx, "name", fuel.names),
            scalar("code", fuel.code),
            scalar("electrified", fuel.electrified),
          ], "fuel_type", index),
        );
      let colourIndex = 0;
      for (const brand of brands)
        for (const [name, hex, finish] of paintColours[brand.key])
          await createOnce(ctx, "colours", `${brand.key}:${name}`, () =>
            create("paint_colour", [
              scalar("name", name),
              scalar("hex", hex),
              scalar("finish", finish),
              relationship("brand", state.brands[brand.key]),
            ], "paint_colour", colourIndex++),
          );
      for (const [index, item] of equipment.entries())
        await createOnce(ctx, "equipment", item.code, () =>
          create("equipment", [
            ...translated(ctx, "name", item.names),
            scalar("code", item.code),
            scalar("category", item.category),
          ], "equipment", index),
        );
      const showroomTeams = { WAW: "waw", KRK: "krk", BER: "ber", MUC: "muc" };
      const managers = { WAW: "owner", KRK: "editor", BER: "admin", MUC: "admin" };
      for (const [index, showroom] of showrooms.entries())
        await createOnce(ctx, "showrooms", showroom.code, () =>
          create("showroom", [
            scalar("name", showroom.name),
            scalar("code", showroom.code),
            scalar("city", showroom.city),
            scalar("country", showroom.country),
            scalar("address", showroom.address),
            scalar("phone", showroom.phone),
            scalar("email", showroom.email),
            scalar("website", `https://europa-motors.example/${showroom.code.toLowerCase()}`),
            scalar("opens_at", { time: showroom.country === "PL" ? "09:00:00" : "08:30:00", time_zone: showroom.timeZone }),
            scalar("closes_at", { time: showroom.country === "PL" ? "19:00:00" : "18:30:00", time_zone: showroom.timeZone }),
            ...(state.users[managers[showroom.code]] ? [scalar("manager", `user:${state.users[managers[showroom.code]]}`)] : []),
            scalar("sales_team", `team:${state.teams[showroomTeams[showroom.code]]}`),
          ], "showroom", index),
        );
      for (const [index, model] of models.entries()) {
        const brand = brands.find((entry) => entry.key === model.brand);
        const fuels = [...new Set(model.powertrains.map((powertrain) => powertrain.fuel))];
        const fullName = `${brand.name} ${model.name}`;
        await createOnce(ctx, "models", `${model.brand}:${model.name}`, async () =>
          create("model", [
            scalar("name", model.name),
            relationship("brand", state.brands[model.brand]),
            scalar("generation", model.generation),
            scalar("launch_year", model.launch),
            scalar("segment", model.segment),
            ...model.bodies.map((body) => relationship("body_types", state.body_types[body])),
            ...fuels.map((fuel) => relationship("fuel_types", state.fuel_types[fuel])),
            scalar("base_price", model.price),
            scalar("base_price", Math.round((model.price * 4.25) / 100) * 100 - 10, state.contexts.pl),
            scalar("discontinued", false),
            // Upcoming models have no description yet; the model rule reports them.
            ...(model.upcoming ? [] : translated(ctx, "description", [
              `The ${model.generation} ${fullName} is offered with ${fuels.length} powertrain types and up to ${Math.max(...model.powertrains.map((entry) => entry.kw))} kW.`,
              `${fullName} generacji ${model.generation} jest dostępny z ${fuels.length} rodzajami napędu i mocą do ${Math.max(...model.powertrains.map((entry) => entry.kw))} kW.`,
              `Der ${fullName} (${model.generation}) ist mit ${fuels.length} Antriebsarten und bis zu ${Math.max(...model.powertrains.map((entry) => entry.kw))} kW erhältlich.`,
            ])),
            scalar("length_mm", model.dims.length),
            scalar("width_mm", model.dims.width),
            scalar("height_mm", model.dims.height),
            scalar("wheelbase_mm", model.dims.wheelbase),
            scalar("boot_capacity_l", model.dims.boot),
            scalar("kerb_weight_kg", model.dims.weight),
            scalar("meta_title", `${fullName} | Europa Motors`),
          ], "model", index, model.upcoming ? [] : await stagedFiles(ctx, "model", "brochure", [
            pdf(`${model.brand}-${model.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-brochure.pdf`, `${fullName} (${model.generation})`, [
              `Segment ${model.segment}, launched ${model.launch}`,
              `Length ${model.dims.length} mm, width ${model.dims.width} mm, height ${model.dims.height} mm`,
              `Wheelbase ${model.dims.wheelbase} mm, boot ${model.dims.boot} l, kerb weight ${model.dims.weight} kg`,
              ...model.powertrains.map((entry) => `${entry.engine}: ${entry.kw} kW, ${entry.fuel}`),
              "",
              "Europa Motors demonstration catalogue. Figures are rounded and indicative.",
            ]),
          ])),
        );
      }
    },
  },
  {
    name: "vehicles",
    run: async (ctx) => {
      const { client, code, options, profile, state } = ctx;
      const vehicles = buildVehicles({ count: profile.vehicles, seed: options.seed, today: ctx.today });
      state.vehicles ??= {};
      const owners = ["owner", "admin", "editor"];
      const showroomTeams = { WAW: "waw", KRK: "krk", BER: "ber", MUC: "muc" };
      const pending = vehicles.filter((vehicle) => !state.vehicles[vehicle.index]);
      const batch = options.concurrency * 4;
      for (let start = 0; start < pending.length; start += batch) {
        await runPool(pending.slice(start, start + batch), options.concurrency, async (vehicle) => {
          try {
            await createVehicle(vehicle);
          } catch (error) {
            error.message = `vehicle ${vehicle.index} (${vehicle.saleStatus}, ${vehicle.history ?? "no history"}): ${error.message}`;
            throw error;
          }
        });
        await ctx.save();
      }
      async function createVehicle(vehicle) {
          const pl = state.contexts.pl;
          const de = state.contexts.de;
          const salesOwner =
            vehicle.index % 3 === 0 && state.users[owners[vehicle.index % owners.length]]
              ? `user:${state.users[owners[vehicle.index % owners.length]]}`
              : `team:${state.teams[["used", "certified"].includes(vehicle.condition) && vehicle.index % 2 ? "used" : showroomTeams[vehicle.showroom]]}`;
          const initialStatus = vehicle.history === "received" || vehicle.saleStatus === "preparation"
            ? "incoming"
            : vehicle.history === "sold-later"
              ? "reserved"
              : vehicle.saleStatus;
          const approvedListing = vehicle.listingStatus === "approved";
          // A later discount voids the approval, so those listings are reviewed after it.
          const approvedAtCreate = approvedListing && vehicle.history !== "discounted";
          const values = [
            scalar("title", vehicle.title),
            scalar("vin", vehicle.vin),
            scalar("stock_number", vehicle.stockNumber),
            relationship("model", state.models[vehicle.model]),
            relationship("body_type", state.body_types[vehicle.body]),
            relationship("fuel_type", state.fuel_types[vehicle.fuel]),
            relationship("exterior_colour", state.colours[`${vehicle.brand}:${vehicle.colour[0]}`]),
            relationship("showroom", state.showrooms[vehicle.showroom]),
            ...vehicle.equipment.map((item) => relationship("equipment", state.equipment[item])),
            scalar("interior", vehicle.interior),
            scalar("condition", vehicle.condition),
            scalar("model_year", vehicle.modelYear),
            scalar("mileage_km", vehicle.mileageKm),
            scalar("accident_free", vehicle.accidentFree),
            scalar("arrived_at", vehicle.arrivedAt),
            scalar("engine", vehicle.engine),
            scalar("power_kw", vehicle.powerKw),
            scalar("co2_g_km", vehicle.co2),
            scalar("transmission", vehicle.transmission),
            scalar("drivetrain", vehicle.drivetrain),
            scalar("doors", vehicle.doors),
            scalar("seats", vehicle.seats),
            scalar("price", vehicle.price),
            scalar("currency", "EUR"),
            scalar("price", vehicle.pricePln, pl),
            scalar("currency", "PLN", pl),
            scalar("sale_status", initialStatus),
            scalar("listing_status", approvedAtCreate ? "approved" : "draft"),
            scalar("sales_owner", salesOwner),
          ];
          const optional = [
            ["first_registration", vehicle.firstRegistration],
            ["previous_owners", vehicle.previousOwners],
            ["next_inspection_due", vehicle.nextInspectionDue],
            ["registration_plate", vehicle.registrationPlate],
            ["displacement_cc", vehicle.displacementCc],
            ["battery_kwh", vehicle.batteryKwh],
            ["electric_range_km", vehicle.rangeKm],
            ["reserved_until", vehicle.reservedUntil ?? (vehicle.history === "sold-later" ? vehicle.soldOn : null)],
          ];
          for (const [attribute, value] of optional)
            if (value !== null && value !== undefined) values.push(scalar(attribute, value));
          if (vehicle.saleStatus === "sold" && vehicle.history !== "sold-later")
            values.push(scalar("sold_on", vehicle.soldOn));
          if (vehicle.onSale && vehicle.history !== "discounted")
            values.push(
              scalar("on_sale", true),
              scalar("sale_price", vehicle.salePrice),
              scalar("sale_price", vehicle.salePricePln, pl),
            );
          if (vehicle.descriptions) {
            values.push(
              scalar("description", vehicle.descriptions[0]),
              scalar("description", vehicle.descriptions[1], pl),
              scalar("description", vehicle.descriptions[2], de),
            );
          }
          if (approvedListing)
            values.push(
              scalar("meta_title", vehicle.title.slice(0, 70)),
              scalar("meta_description", `${vehicle.modelYear} ${vehicle.title}, ${vehicle.mileageKm} km. Available at Europa Motors.`.slice(0, 160)),
              scalar("meta_description", `${vehicle.title}, ${vehicle.modelYear}, przebieg ${vehicle.mileageKm} km. Dostępny w Europa Motors.`.slice(0, 160), pl),
              scalar("meta_description", `${vehicle.title}, Baujahr ${vehicle.modelYear}, ${vehicle.mileageKm} km. Jetzt bei Europa Motors.`.slice(0, 160), de),
            );
          if (vehicle.headline)
            values.push(
              scalar("web_headline", vehicle.headline[0], state.contexts.pl_web),
              scalar("web_headline", vehicle.headline[1], state.contexts.de_web),
            );
          const files = [
            ...(vehicle.hasPhoto ? await stagedFiles(ctx, "vehicle", "main_photo", [await image(bodyTypes.find((body) => body.code === vehicle.body).image)]) : []),
            ...(vehicle.condition === "certified"
              ? await stagedFiles(ctx, "vehicle", "documents", [
                  pdf(`${vehicle.stockNumber}-inspection.pdf`, `Certified inspection report ${vehicle.stockNumber}`, [
                    vehicle.title,
                    `VIN ${vehicle.vin}`,
                    `Mileage ${vehicle.mileageKm} km, first registered ${vehicle.firstRegistration}`,
                    "160-point inspection passed. Brakes, tyres and battery within specification.",
                    "Europa Motors demonstration document.",
                  ]),
                ])
              : []),
          ];
          let record;
          try {
            record = await client.createRecord(code("vehicle"), values, ctx.metadata("vehicle", vehicle.index), [ctx.tag], files);
          } catch (error) {
            // A run interrupted after the create but before its checkpoint adopts the record.
            if (error.code !== "unique_key_conflict" || error.details?.key !== "vin") throw error;
            state.vehicles[vehicle.index] = error.details.conflicting_record_id;
            ctx.recordsCreated();
            return;
          }
          const update = async (changed) => {
            record = await client.updateRecord(record.id, {
              values: changed,
              expected_updated_at: record.updated_at ?? record.record?.updated_at,
            });
            record = record.record ?? record;
          };
          if (vehicle.saleStatus === "preparation") {
            await update([scalar("sale_status", "preparation")]);
          } else if (vehicle.history === "received") {
            await update([scalar("sale_status", "preparation")]);
            await update([scalar("sale_status", "available")]);
          } else if (vehicle.history === "sold-later") {
            // Saved separately, as the record page does, so the handover workflow sees the status change.
            await update([scalar("sold_on", vehicle.soldOn)]);
            await update([scalar("sale_status", "sold")]);
          } else if (vehicle.history === "discounted") {
            await update([
              scalar("on_sale", true),
              scalar("sale_price", vehicle.salePrice),
              scalar("sale_price", vehicle.salePricePln, pl),
            ]);
            if (approvedListing) {
              await update([scalar("listing_status", "in_review")]);
              await update([scalar("listing_status", "approved")]);
            }
          }
          if (vehicle.listingStatus === "in_review") await update([scalar("listing_status", "in_review")]);
          state.vehicles[vehicle.index] = record.id;
          ctx.recordsCreated();
          await ctx.save();
      }
    },
  },
  {
    name: "reusable-values",
    run: async (ctx) => {
      const { client, profile, options, state } = ctx;
      const vehicles = buildVehicles({ count: profile.vehicles, seed: options.seed, today: ctx.today });
      state.reusable_done ??= {};
      const unlocked = vehicles.filter((vehicle) => vehicle.saleStatus !== "sold" && !state.reusable_done[vehicle.index]);
      await runPool(unlocked, options.concurrency, async (vehicle) => {
        const recordId = state.vehicles[vehicle.index];
        const attach = async (key, value) => {
          const { revision_id: revisionId, attribute_code: attributeCode } = state.reusable[key];
          await client.post(`/v1/records/${recordId}/reusable-attributes`, { reusable_attribute_revision_id: revisionId });
          await client.post(`/records/${recordId}/values`, { values: [scalar(attributeCode, value)] });
        };
        if (vehicle.equipment.includes("tow_bar")) await attach("towing_capacity_kg", 1500 + (vehicle.powerKw % 9) * 100);
        if (vehicle.condition === "certified") {
          await client.post(`/v1/records/${recordId}/reusable-attribute-groups/${state.reusable_group}`);
          await client.post(`/records/${recordId}/values`, {
            values: [scalar(state.reusable.warranty_until.attribute_code, `${ctx.today.getUTCFullYear() + 2}-${ctx.today.toISOString().slice(5, 10)}`)],
          });
        }
        if (vehicle.fuel === "electric" && vehicle.condition !== "new" && vehicle.condition !== "certified")
          await attach("battery_health_pct", 88 + (vehicle.index % 11));
        if (vehicle.showroom === "BER" && vehicle.index % 25 === 0)
          await attach("fleet_number", `FL-${String(vehicle.index).padStart(4, "0")}`);
        state.reusable_done[vehicle.index] = true;
      });
      await ctx.save();
    },
  },
  {
    name: "publish",
    run: async (ctx) => {
      const { options, profile, state } = ctx;
      if (!options.publish) return;
      state.published ??= {};
      const reference = ["groups", "brands", "body_types", "fuel_types", "colours", "equipment", "showrooms", "models"]
        .flatMap((bucket) => Object.values(state[bucket]));
      const vehicles = buildVehicles({ count: profile.vehicles, seed: options.seed, today: ctx.today })
        .filter((vehicle) => vehicle.listingStatus === "approved" && vehicle.hasPhoto && ["available", "reserved"].includes(vehicle.saleStatus))
        .map((vehicle) => state.vehicles[vehicle.index]);
      const pending = [...reference, ...vehicles].filter((recordId) => !state.published[recordId]);
      await runPool(pending, options.concurrency, async (recordId) => {
        await ctx.publish(recordId);
        state.published[recordId] = true;
      });
      await ctx.save();
    },
  },
  {
    name: "rules",
    run: async (ctx) => {
      const { client, code, state } = ctx;
      const rules = [];
      for (const blueprint of ["model", "vehicle"]) {
        const page = await client.get(`/rules?blueprint_id=${state.blueprints[blueprint].id}`);
        rules.push(...(Array.isArray(page) ? page : (page.items ?? [])));
      }
      // Run every enabled rule once so findings are visible right after loading. The
      // listing gate is skipped: publication evaluates it live, and a manual run would
      // only report every vehicle that is not for sale.
      const gate = code("vehicle-listing-approved");
      for (const rule of rules.filter((entry) => entry.enabled_version && entry.code !== gate)) {
        await client.post(`/rules/${rule.id}/run-now`, {
          dry_run: false,
          idempotency_key: `${code("generator")}-${rule.id}-${state.rule_runs ?? 0}`,
        });
      }
      state.rule_runs = (state.rule_runs ?? 0) + 1;
    },
  },
  {
    name: "verify",
    run: async ({ client, state }) => {
      for (const recordId of [state.brands.volkswagen, state.models["skoda:Octavia"], state.vehicles[0]])
        await client.get(`/v1/records/${recordId}`);
    },
  },
];
