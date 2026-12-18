import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { parse as parseYaml } from 'yaml';
import { bodyTypes, brands, models, paintColours, stockModels } from '../generator/data/catalog.mjs';
import { textPdf } from '../generator/data/pdf.mjs';
import { buildVehicles, vinCheckDigit } from '../generator/data/vehicles.mjs';
import { plan, profiles } from '../generator/scenarios/showroom.mjs';

const today = new Date('2026-10-20T00:00:00Z');
const tally = (items, key) => items.reduce((counts, item) => ({ ...counts, [key(item)]: (counts[key(item)] ?? 0) + 1 }), {});

test('the showroom stock is spread evenly across brands and models', () => {
  const vehicles = buildVehicles({ count: profiles.small.vehicles, seed: 214, today });
  assert.equal(vehicles.length, 500);
  assert.deepEqual(new Set(Object.values(tally(vehicles, (vehicle) => vehicle.brand))), new Set([50]));
  assert.deepEqual(new Set(Object.values(tally(vehicles, (vehicle) => vehicle.model))), new Set([10]));
  assert.equal(Object.keys(tally(vehicles, (vehicle) => vehicle.model)).length, stockModels.length);
  assert.deepEqual(tally(vehicles, (vehicle) => vehicle.saleStatus),
    { available: 275, reserved: 75, sold: 75, incoming: 50, preparation: 25 });
});

test('vehicles are deterministic and carry valid identifiers', () => {
  const first = buildVehicles({ count: 500, seed: 214, today });
  assert.deepEqual(buildVehicles({ count: 500, seed: 214, today }), first);
  assert.notDeepEqual(buildVehicles({ count: 500, seed: 7, today }).map((vehicle) => vehicle.vin), first.map((vehicle) => vehicle.vin));
  for (const vehicle of first) {
    assert.match(vehicle.vin, /^[A-HJ-NPR-Z0-9]{17}$/);
    assert.equal(vehicle.vin[8], vinCheckDigit(vehicle.vin));
    assert.match(vehicle.stockNumber, /^EM-[A-Z]{3}-[0-9]{5}$/);
  }
  assert.equal(new Set(first.map((vehicle) => vehicle.vin)).size, first.length);
  assert.equal(new Set(first.map((vehicle) => vehicle.stockNumber)).size, first.length);
});

test('vehicles satisfy the blueprint checks they are created against', () => {
  for (const vehicle of buildVehicles({ count: 500, seed: 214, today })) {
    const model = models.find((entry) => `${entry.brand}:${entry.name}` === vehicle.model);
    assert.ok(model.bodies.includes(vehicle.body), `${vehicle.title} body style`);
    assert.ok(model.powertrains.some((entry) => entry.fuel === vehicle.fuel), `${vehicle.title} fuel type`);
    if (vehicle.fuel === 'electric') assert.ok(vehicle.batteryKwh > 0);
    if (vehicle.salePrice !== null) assert.ok(vehicle.salePrice < vehicle.price);
    if (vehicle.condition !== 'new') {
      assert.ok(vehicle.firstRegistration && vehicle.firstRegistration <= '2026-10-20');
      assert.ok(Number.isInteger(vehicle.mileageKm));
    }
    if (vehicle.saleStatus === 'sold') assert.ok(vehicle.soldOn);
    if (!vehicle.hasPhoto) assert.notEqual(vehicle.listingStatus, 'approved');
    // Initial available and reserved statuses carry the release and reserve conditions.
    if (['available', 'reserved', 'sold'].includes(vehicle.saleStatus)) assert.ok(vehicle.hasPhoto && vehicle.descriptions);
    if (vehicle.saleStatus === 'reserved') assert.ok(vehicle.reservedUntil > '2026-10-20', `${vehicle.title} reservation expired`);
    if (vehicle.history === 'sold-later') assert.ok(vehicle.soldOn);
  }
});

test('catalogue references and assets resolve', async () => {
  assert.equal(brands.length, 10);
  for (const brand of brands) assert.equal(paintColours[brand.key].length, 4);
  const codes = new Set(bodyTypes.map((body) => body.code));
  for (const model of models) for (const body of model.bodies) assert.ok(codes.has(body), `${model.name} ${body}`);
  for (const body of bodyTypes.filter((entry) => entry.image)) {
    const bytes = await readFile(new URL(`../generator/assets/${body.image}.jpg`, import.meta.url));
    assert.deepEqual([...bytes.subarray(0, 3)], [0xff, 0xd8, 0xff]);
  }
  assert.equal(plan(profiles.small).vehicles, 500);
});

test('generated PDFs have a valid header, cross-reference table and trailer', () => {
  const bytes = textPdf('Škoda Octavia (Mk4)', ['Länge 4698 mm', 'Price (EUR)']).toString('latin1');
  assert.ok(bytes.startsWith('%PDF-1.4\n'));
  const xref = Number(bytes.match(/startxref\n(\d+)\n%%EOF\n$/)[1]);
  assert.ok(bytes.slice(xref).startsWith('xref\n0 6\n'));
  for (const [index, offset] of [...bytes.slice(xref).matchAll(/^(\d{10}) 00000 n $/gm)].entries())
    assert.ok(bytes.slice(Number(offset[1])).startsWith(`${index + 1} 0 obj`));
});

test('the generator only writes attributes the pack blueprints declare', async () => {
  const vehicle = parseYaml(await readFile(new URL('../pack/blueprints/vehicle.yaml', import.meta.url), 'utf8'));
  const declared = new Set(vehicle.attributes.map((attribute) => attribute.code));
  const source = await readFile(new URL('../generator/scenarios/showroom.mjs', import.meta.url), 'utf8');
  const vehiclePhase = source.slice(source.indexOf('name: "vehicles"'), source.indexOf('name: "reusable-values"'));
  for (const [, attribute] of vehiclePhase.matchAll(/(?:scalar|relationship)\("([a-z_]+)"/g))
    assert.ok(declared.has(attribute), `vehicle.${attribute}`);
});
