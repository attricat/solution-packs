import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { parse as parseYaml } from 'yaml';
import { buildMovements, buildProduction, catalog, COUNTED_UNIT, DOCUMENT_BLUEPRINTS, DOCUMENT_STATUSES, isIncoming, ITEM_KINDS, stockChange, MAX_DOCUMENT_LINES, products, tenths, units } from '../generator/data/warehouse.mjs';
import { plan, profiles } from '../generator/scenarios/warehouse.mjs';

const today = new Date('2026-11-23T00:00:00Z');
const history = (seed = 214, profile = profiles.small, at = today) =>
  buildMovements({ productCount: profile.products, count: profile.documents, seed, today: at });

test('posted documents never take a stock level below zero and end at the expected levels', () => {
  const { documents, expected, products: stock } = history();
  assert.equal(documents.length, profiles.small.documents);
  const balance = Object.fromEntries(stock.map((product) => [product.key, 0]));
  for (const document of documents) {
    assert.ok(document.lines.length >= 1 && document.lines.length <= MAX_DOCUMENT_LINES, `document ${document.index} lines`);
    assert.equal(new Set(document.lines.map((line) => line.product)).size, document.lines.length, `document ${document.index} repeats an item`);
    if (document.status !== DOCUMENT_STATUSES.posted) continue;
    for (const line of document.lines) {
      balance[line.product] += stockChange(document.kind, line);
      assert.ok(balance[line.product] >= 0, `document ${document.index} overdraws ${line.product}`);
    }
  }
  assert.deepEqual(balance, expected);
  assert.ok(documents.some((document) => document.lines.length > 1), 'some documents have several lines');
  for (const kind of Object.keys(DOCUMENT_BLUEPRINTS).filter((kind) => !kind.endsWith('_correction')))
    assert.ok(documents.some((document) => document.kind === kind && document.status === DOCUMENT_STATUSES.posted), `some ${kind} documents are posted`);
  const corrections = documents.filter((document) => document.kind.endsWith('_correction'));
  for (const correction of corrections) {
    const corrected = documents[correction.corrected];
    assert.equal(`${corrected.kind}_correction`, correction.kind, `document ${correction.index} corrects its own kind`);
    assert.equal(corrected.status, DOCUMENT_STATUSES.posted);
    assert.ok(corrected.index < correction.index);
    for (const line of correction.lines) {
      const original = corrected.lines[line.corrects.line];
      assert.equal(line.corrects.document, corrected.index);
      assert.equal(line.product, original.product);
      assert.equal(line.conversion, original.conversion);
    }
  }
  // Corrections never take a line below nothing.
  for (const document of documents.filter((entry) => !entry.kind.endsWith('_correction')))
    for (const line of document.lines) assert.ok(line.net >= 0, `document ${document.index} line corrected below zero`);
  const correctionLines = corrections.filter((document) => document.status === DOCUMENT_STATUSES.posted).flatMap((document) => document.lines);
  assert.ok(correctionLines.some((line) => line.base < 0), 'some corrections decrease');
  assert.ok(correctionLines.some((line) => line.base > 0), 'some corrections increase');
  assert.ok(correctionLines.some((line) => line.base === 0 && line.price > 0), 'some receipt corrections only change the price');
  for (const document of documents.filter((entry) => entry.kind.startsWith('internal_')))
    assert.ok(document.purpose && !document.supplier && !document.recipient, `document ${document.index} has a purpose`);
  assert.ok(documents.some((document) => document.kind === 'issue' && document.status === DOCUMENT_STATUSES.posted));
  for (const status of [DOCUMENT_STATUSES.draft, DOCUMENT_STATUSES.cancelled])
    assert.ok(documents.some((document) => document.status === status), `some documents are ${status}`);
});

test('every product opens with a posted receipt in a pack, and quantities suit their unit', () => {
  const { documents, products: stock } = history();
  const lines = documents.filter((document) => !document.kind.endsWith('_correction')).flatMap((document) => document.lines.map((line) => ({ document, line })));
  for (const product of stock) {
    const first = lines.find(({ line }) => line.product === product.key);
    assert.equal(first.document.kind, 'receipt');
    assert.equal(first.document.status, DOCUMENT_STATUSES.posted);
    assert.ok(first.line.conversion, `${product.name} opening stock comes in a pack`);
  }
  for (const { document, line } of lines) {
    assert.ok(line.quantity > 0);
    const product = catalog.find((entry) => entry.key === line.product);
    if (product.unit === COUNTED_UNIT || line.conversion) assert.ok(Number.isInteger(line.quantity), `document ${document.index}`);
    else assert.equal(tenths(line.quantity), line.quantity * 10, `document ${document.index} has at most one decimal`);
  }
});

test('the history is deterministic per seed and dated in order', () => {
  assert.deepEqual(history(), history());
  assert.notDeepEqual(history(7).documents, history().documents);
  const dates = history().documents.map((document) => document.date);
  assert.deepEqual(dates, [...dates].sort());
});

test('every receipt line carries a net price and every material a scrap price', () => {
  const { documents } = history();
  const receipts = documents.filter((document) => isIncoming(document.kind));
  assert.ok(receipts.length > 0);
  for (const line of receipts.flatMap((receipt) => receipt.lines)) {
    assert.ok(line.price > 0, 'receipt lines have a price');
    assert.match(String(line.price), /^\d+(\.\d{1,2})?$/, 'prices are to the grosz');
  }
  for (const line of documents.filter((document) => !isIncoming(document.kind) && document.kind !== 'receipt_correction').flatMap((issue) => issue.lines))
    assert.equal(line.price, undefined);
  for (const item of catalog.filter((item) => item.kind === ITEM_KINDS.material))
    assert.ok(item.scrap >= 0, `${item.name} has a scrap price`);
});

test('items have unique codes, existing units and packs, and spread over families', () => {
  assert.deepEqual(new Set(catalog.map((product) => product.kind)), new Set(Object.values(ITEM_KINDS)));
  assert.ok(products(8).some((product) => product.kind === ITEM_KINDS.material));
  assert.equal(new Set(catalog.map((product) => product.sku)).size, catalog.length);
  const codes = new Set(units.map((unit) => unit.code));
  for (const product of catalog) {
    assert.ok(codes.has(product.unit));
    for (const pack of product.packs) assert.ok(codes.has(pack.unit) && pack.factor > 0);
  }
  assert.equal(new Set(products(8).map((product) => product.key.split('-')[0])).size, 8);
  assert.ok(profiles.small.products <= catalog.length);
});

test('the plan counts every record the scenario creates', () => {
  const counted = plan(profiles.micro);
  const stock = products(profiles.micro.products);
  const { documents, expected } = history(0, profiles.micro, new Date(0));
  const { orders } = buildProduction({
    products: stock,
    expected,
    count: profiles.micro.orders,
    seed: 0,
  });
  assert.equal(counted.records, units.length + stock.length + stock.reduce((total, product) => total + product.packs.length, 0)
    + documents.reduce((total, document) => total + 1 + document.lines.length, 0)
    + orders.reduce((total, order) => total + 1 + order.materials.length + order.outputs.length, 0));
});

test('production never reserves or consumes more than is free', () => {
  for (const seed of [0, 1, 7, 42]) {
    const stock = products(profiles.small.products);
    const { expected } = history(seed, profiles.small, new Date(0));
    const { orders, expected: after, reserved } = buildProduction({ products: stock, expected, count: profiles.small.orders, seed });
    assert.ok(orders.length > 0);
    for (const product of stock) {
      assert.ok(reserved[product.key] >= 0);
      assert.ok(after[product.key] - reserved[product.key] >= 0, `${product.key} with seed ${seed}`);
    }
    for (const order of orders) assert.ok(order.materials.every((line) => line.base >= 1));
  }
});

test('generated values match the pack blueprints', async () => {
  const blueprint = async (code) => parseYaml(await readFile(new URL(`../pack/blueprints/${code}.yaml`, import.meta.url), 'utf8'));
  for (const [code, fields] of Object.entries({
    unit: ['code', 'name'],
    product: ['name', 'sku', 'base_unit'],
    material: ['name', 'code', 'base_unit'],
    unit_conversion: ['label', 'item', 'unit', 'factor'],
    goods_receipt: ['status', 'document_date', 'supplier'],
    goods_receipt_line: ['document', 'item', 'quantity', 'conversion', 'unit_price_net'],
    goods_issue: ['status', 'document_date', 'recipient'],
    goods_issue_line: ['document', 'item', 'quantity'],
    internal_receipt: ['status', 'document_date', 'purpose'],
    internal_receipt_line: ['document', 'item', 'quantity', 'conversion', 'unit_price_net'],
    internal_issue: ['status', 'document_date', 'purpose'],
    internal_issue_line: ['document', 'item', 'quantity'],
    goods_receipt_correction: ['status', 'document_date', 'corrected_document', 'reason'],
    goods_receipt_correction_line: ['document', 'corrected_line', 'item', 'quantity_change', 'conversion', 'unit_price_net'],
    goods_issue_correction: ['status', 'document_date', 'corrected_document', 'reason'],
    goods_issue_correction_line: ['document', 'corrected_line', 'item', 'quantity_change', 'conversion'],
    production_order: ['status'],
    production_material: ['production_order', 'item', 'quantity'],
    production_output: ['production_order', 'item', 'quantity', 'kind'],
  })) {
    const attributes = new Set((await blueprint(code)).attributes.map((attribute) => attribute.code));
    for (const field of fields) assert.ok(attributes.has(field), `${code}.${field}`);
  }
});
