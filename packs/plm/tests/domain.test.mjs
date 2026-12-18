import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { parse } from 'yaml';
import Ajv2020 from 'ajv/dist/2020.js';
import { prepare, MANIFEST } from '../scripts/pack.mjs';
const files = await prepare();
const manifest = JSON.parse(files.get(MANIFEST));
const models = new Map(manifest.resources.blueprints.map(r => [r.key, parse(files.get(r.path).toString())]));
const samples = JSON.parse(files.get(manifest.resources.sample_data.path));
const ajv = new Ajv2020({ strict: false });

test('six domain blueprints have native views and published navigation, no example scaffold', () => {
  assert.equal(manifest.id, 'attricat.plm');
  assert.deepEqual([...models.keys()].sort(), ['bom','bom_item','material','product','product_revision','supplier'].map(k => `blueprints/${k}`).sort());
  const navigation = JSON.parse(files.get('workspace/explore-navigation.json'));
  assert.deepEqual(navigation.entries.map(e => e.blueprint).sort(), [...models.keys()].sort());
  for (const b of models.values()) for (const view of ['detail','table','dropdown_option']) assert.ok(b.views[view]);
});

test('fictional samples satisfy scalar and record schemas and form a same-file DAG', () => {
  const records = new Map(samples.records.map(e => [e.key,e]));
  const visited = new Set(), visiting = new Set();
  function visit(e) {
    assert.ok(!visiting.has(e.key), `Cycle at ${e.key}`);
    if (visited.has(e.key)) return;
    visiting.add(e.key);
    const b = models.get(e.blueprint);
    assert.ok(b);
    const doc = Object.fromEntries(b.attributes.filter(a => a.default_value !== undefined).map(a => [a.code,a.default_value]));
    for (const f of e.facts) {
      const a = b.attributes.find(a => f.attribute === `${e.blueprint}/attributes/${a.code}`);
      assert.ok(a, f.attribute);
      if (a.value_schema) assert.ok(ajv.validate(JSON.parse(a.value_schema),f.value), JSON.stringify(ajv.errors));
      doc[a.code] = f.value;
    }
    for (const r of e.relationships) {
      const a = b.attributes.find(a => r.attribute === `${e.blueprint}/attributes/${a.code}`);
      assert.equal(a.value_type,'relationship');
      for (const target of r.targets) { const t = records.get(target); assert.ok(t); assert.equal(t.blueprint,a.target_blueprint); visit(t); }
      if (a.cardinality === 'one') assert.equal(r.targets.length,1);
      doc[a.code] = r.targets;
    }
    assert.ok(ajv.validate(JSON.parse(b.record_schema),doc), `${e.key}: ${JSON.stringify(ajv.errors)}`);
    for (const a of b.attributes) {
      const annotation = a.value_schema && JSON.parse(a.value_schema)['x-attricat-status'];
      if (annotation?.transitions && doc[a.code] !== undefined) assert.ok(annotation.transitions.some(t => t.from === null && t.to === doc[a.code]));
      assert.equal(a.context_editable,'default');
    }
    visiting.delete(e.key); visited.add(e.key);
  }
  for (const e of records.values()) visit(e);
  assert.equal(visited.size,11);
});

test('controlled release has initial draft edges, independent reviewer, locks and local approvals', () => {
  for (const [name,field] of [['product_revision','revision_state'],['bom','bom_state'],['bom_item','line_state']]) {
    const b = models.get(`blueprints/${name}`);
    const s = JSON.parse(b.attributes.find(a => a.code === field).value_schema)['x-attricat-status'];
    assert.deepEqual(s.transitions.filter(t => t.from === null),[{from:null,to:'DRAFT'}]);
    assert.equal(s.options.find(o => o.code === 'RELEASED').lock,'all');
    assert.deepEqual(s.options.find(o => o.code === 'RELEASED').approval,{covers:'all',void_to:'DRAFT'});
    assert.equal(s.transitions.find(t => t.code === 'correct').permission,'records.publish');
    assert.ok(s.transitions.find(t => t.code === 'release').conditions.length > 0);
    if (name === 'product_revision') assert.deepEqual(s.transitions.find(t => t.code === 'release').separate_from,['submit']);
  }
});

test('all business identities are unique and each revision owns at most one BOM', () => {
  for (const b of models.values()) assert.equal(b.unique_keys.length,1);
  const bom = models.get('blueprints/bom');
  assert.equal(bom.attributes.find(a => a.code === 'product_revision').target_cardinality,'one');
  assert.deepEqual(models.get('blueprints/product_revision').unique_keys[0].attributes,['product','revision_code']);
  assert.deepEqual(models.get('blueprints/bom_item').unique_keys[0].attributes,['bom','line_number']);
});

test('incomplete draft B remains distinct and cannot claim sample approval or identities', () => {
  const b = samples.records.find(e => e.key === 'sample-records/line-b');
  assert.ok(!b.facts.some(f => f.attribute.endsWith('/unit_cost')));
  assert.ok(!b.relationships.some(r => r.attribute.endsWith('/supplier')));
  assert.ok(!JSON.stringify(samples).includes('RELEASED'));
  assert.equal(samples.classification,'synthetic');
  assert.equal(manifest.extensions,undefined);
});

test('English labels cover every reference and blueprint plural', () => {
  const entries = JSON.parse(files.get('workspace/lexicon.json')).languages[0].entries;
  const id = (key,context) => `${key}|${context ?? ''}`;
  const covered = new Set(entries.map(e => id(e.key,e.context)));
  for (const b of models.values()) {
    for (const match of JSON.stringify(b).matchAll(/\{\{([^{}]+)\}\}/g)) {
      const [key,context] = match[1].split('|'); assert.ok(covered.has(id(key,context)),match[1]);
    }
    const name = b.name.slice(2,-2);
    assert.deepEqual(entries.filter(e => e.key === name).map(e => e.plural_category).sort(),['one','other']);
  }
});

test('rules explicitly enable findings, and review searches target declared status fields', () => {
  assert.equal(manifest.resources.rules.length,3);
  for (const ref of manifest.resources.rules) {
    const r = parse(files.get(ref.path).toString()); assert.equal(r.enabled,true); assert.ok(models.has(r.blueprint));
    assert.equal(r.enforcement,undefined,'Domain save invariants live in schemas/conditions, not disabled findings');
  }
  for (const ref of manifest.resources.saved_searches) {
    const s = JSON.parse(files.get(ref.path)); const b = models.get(s.state.blueprint); assert.ok(b);
    for (const filter of s.state.attributeFilters) assert.ok(b.attributes.some(a => a.code === filter.field));
  }
});
