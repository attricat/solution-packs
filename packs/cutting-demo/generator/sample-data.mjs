// Writes pack/sample-data/sample-data.json: a fictional workshop that cuts
// steel profiles on a saw. Run with `pnpm generate`.
import { writeFile } from 'node:fs/promises';

const records = [];
const attr = (blueprint, code) => `blueprints/${blueprint}/attributes/${code}`;
function add(blueprint, key, facts, relationships = {}) {
  records.push({
    key: `sample-records/${key}`,
    blueprint: `blueprints/${blueprint}`,
    facts: Object.entries(facts).map(([code, value]) => ({ attribute: attr(blueprint, code), value })),
    relationships: Object.entries(relationships).map(([code, targets]) => ({
      attribute: attr(blueprint, code),
      targets: (Array.isArray(targets) ? targets : [targets]).map((target) => `sample-records/${target}`),
    })),
  });
  return key;
}

add('material_grade', 'grade-s235', { code: 'S235JR', family: 'carbon_steel', density: 7.85 });
add('material_grade', 'grade-s355', { code: 'S355J2', family: 'carbon_steel', density: 7.85 });

add('machine', 'machine-saw', { name: 'Piła taśmowa', code: 'PIL-1', process: 'saw', kerf_mm: 2, edge_trim_mm: 10, max_length_mm: 12000 });
add('machine', 'machine-saw-2', { name: 'Piła tarczowa', code: 'PIL-2', process: 'saw', kerf_mm: 3, edge_trim_mm: 5, max_length_mm: 6500 });
add('machine', 'machine-laser', {
  name: 'Laser światłowodowy', code: 'LAS-1', process: 'laser', kerf_mm: 0.3, part_spacing_mm: 5, edge_trim_mm: 8,
  min_thickness_mm: 0.5, max_thickness_mm: 20, max_width_mm: 1500, max_length_mm: 3000,
});

add('machine', 'machine-guillotine', { name: 'Gilotyna hydrauliczna', code: 'GIL-1', process: 'guillotine', kerf_mm: 0, edge_trim_mm: 5, guillotine_only: true, max_thickness_mm: 6, max_width_mm: 3100, max_length_mm: 3100 });
add('machine', 'machine-plasma', {
  name: 'Plazma CNC', code: 'PLZ-1', process: 'plasma', kerf_mm: 3, part_spacing_mm: 10, edge_trim_mm: 12,
  min_thickness_mm: 6, max_thickness_mm: 30, max_width_mm: 1500, max_length_mm: 3000,
});

add('scrap', 'scrap-steel', { name: 'Złom stalowy', code: 'ZLOM-ST', family: 'carbon_steel' });

// Sections with their mass per metre.
const sections = {
  rp40: { section: 'RP 40×40×3', grade: 'grade-s235', kgPerM: 3.41 },
  rp60: { section: 'RP 60×40×3', grade: 'grade-s235', kgPerM: 4.35 },
  l50: { section: 'L 50×50×5', grade: 'grade-s355', kgPerM: 3.77 },
};
const kg = (section, length) => Math.round(sections[section].kgPerM * length) / 1000;
function profile(key, section, length, code) {
  const { section: name, grade } = sections[section];
  return add('profile', key, { name: `${name} ${length} mm`, code, section: name, length_mm: length, unit_weight_kg: kg(section, length) }, { grade });
}

// Bars and sheets in stock, received with goods receipts; stock levels are
// balances that only receipts and completed production orders change.
const receipts = [
  [profile('bar-rp40-6000', 'rp40', 6000, 'RP40-6000'), 40],
  [profile('bar-rp40-4000', 'rp40', 4000, 'RP40-4000'), 12],
  [profile('bar-rp60-6000', 'rp60', 6000, 'RP60-6000'), 30],
  [profile('bar-l50-6000', 'l50', 6000, 'L50-6000'), 25],
];

// Sheets: weight from dimensions and a density of 7.85 kg/dm³ (left out on
// one size, so the planner computes it from the grade).
function sheet(key, grade, thickness, width, length, withWeight = true) {
  const weight = Math.round(thickness * width * length * 7.85e-3) / 1000;
  const facts = { name: `Blacha ${thickness} mm ${width}×${length}`, code: `BL${thickness}-${width}x${length}`, thickness_mm: thickness, width_mm: width, length_mm: length };
  if (withWeight) facts.unit_weight_kg = weight;
  return add('sheet', key, facts, { grade });
}
receipts.push(
  [sheet('sheet-3-1500x3000', 'grade-s235', 3, 1500, 3000), 15],
  [sheet('sheet-3-1250x2500', 'grade-s235', 3, 1250, 2500, false), 10],
  [sheet('sheet-10-1500x3000', 'grade-s355', 10, 1500, 3000), 6],
);

// Remnants left from earlier work: a bar end and a sheet offcut.
receipts.push(
  [add('remnant', 'remnant-rp40-2300', { name: 'Pozostałość RP 40×40×3 2300 mm', section: 'RP 40×40×3', length_mm: 2300, unit_weight_kg: kg('rp40', 2300) }, { grade: 'grade-s235', material: 'bar-rp40-6000' }), 1],
  [add('remnant', 'remnant-sheet-3', { name: 'Pozostałość blachy 3 mm 1500×900', thickness_mm: 3, width_mm: 1500, length_mm: 900, unit_weight_kg: 31.793 }, { grade: 'grade-s235', material: 'sheet-3-1500x3000' }), 1],
);
receipts.forEach(([item, quantity], i) => add('stock_receipt', `receipt-${i + 1}`, { quantity }, { item }));

// Plates cut from sheet; one is shaped and goes to the laser's CAM.
const plates = {
  'base-plate': ['Płyta podstawy słupka', 'grade-s235', 3, 200, 200, true, false],
  'gusset': ['Blacha węzłowa', 'grade-s235', 3, 340, 260, true, false],
  'cover': ['Osłona', 'grade-s235', 3, 1200, 600, false, false],
  'flange': ['Kołnierz z otworami', 'grade-s235', 3, 300, 300, true, true],
  'anchor-plate': ['Blacha kotwowa', 'grade-s355', 10, 400, 300, true, false],
};
for (const [key, [name, grade, thickness, length, width, rotation, shaped]] of Object.entries(plates)) {
  add('cut_element', `plate-${key}`, { name, code: `E-${key.toUpperCase()}`, thickness_mm: thickness, width_mm: width, length_mm: length, rotation_allowed: rotation, shaped }, { grade });
}

// Products: each specification is a profile cut to the product's length.
const products = {
  'post': ['Słupek ogrodzeniowy', 'rp40', 1250],
  rail: ['Poprzeczka', 'rp40', 2480],
  brace: ['Zastrzał', 'rp40', 860],
  'frame-long': ['Rama, bok długi', 'rp60', 1840],
  'frame-short': ['Rama, bok krótki', 'rp60', 720],
  bracket: ['Wspornik kątowy', 'l50', 640],
  lintel: ['Nadproże', 'l50', 1530],
};
for (const [key, [name, section, length]] of Object.entries(products)) {
  const spec = profile(`spec-${key}`, section, length, `${section.toUpperCase()}-${length}`);
  add('product', `product-${key}`, { name, code: `W-${key.toUpperCase()}` }, { spec });
}

add('customer', 'customer-1', { name: 'Ogrodzenia Brzozowscy', city: 'Kalisz' });
add('customer', 'customer-2', { name: 'Konstrukcje Leśne', city: 'Ostrów' });
add('customer', 'customer-3', { name: 'Hale i Wiaty Nowak', city: 'Jarocin' });

const orders = [
  ['ZK/2026/101', 'customer-1', 'accepted', '2026-12-10', { post: 48, rail: 24, brace: 30 }],
  ['ZK/2026/102', 'customer-2', 'accepted', '2026-12-12', { 'frame-long': 16, 'frame-short': 16, bracket: 40 }],
  ['ZK/2026/103', 'customer-3', 'new', '2026-12-18', { post: 20, lintel: 12, bracket: 24 }],
  ['ZK/2026/104', 'customer-1', 'new', '2027-01-08', { rail: 18, brace: 22, 'frame-long': 6 }],
  ['ZK/2026/105', 'customer-3', 'accepted', '2026-12-15', { 'plate:base-plate': 60, 'plate:gusset': 40, 'plate:cover': 6, 'plate:flange': 12, 'plate:anchor-plate': 16 }],
];
orders.forEach(([number, customer, status, due, lines], i) => {
  const order = add('customer_order', `order-${i + 1}`, { number, status, due_date: due }, { customer });
  Object.entries(lines).forEach(([product, quantity], j) =>
    add('customer_order_line', `order-${i + 1}-line-${j + 1}`, { quantity }, { customer_order: order, item: product.startsWith('plate:') ? `plate-${product.slice(6)}` : `product-${product}` }));
});

const data = { format_version: 1, kind: 'solution_pack_sample_data', classification: 'synthetic', records };
await writeFile(new URL('../pack/sample-data/sample-data.json', import.meta.url), `${JSON.stringify(data, null, 2)}\n`);
console.log(`${records.length} sample records`);
