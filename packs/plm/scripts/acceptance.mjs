// Destructive qualification of fictional records in an explicitly disposable workspace.
// Run only AFTER reviewing and applying a sample-selected plan; never on production.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
if (process.env.ALLOW_DISPOSABLE_PACK_TEST !== '1') throw new Error('Set ALLOW_DISPOSABLE_PACK_TEST=1 only for a disposable workspace');
const server = process.env.ATTRICAT_SERVER;
if (!server) throw new Error('ATTRICAT_SERVER is required');
const plan = JSON.parse(await readFile(process.argv[2], 'utf8'));
assert.equal(plan.pack_id, 'attricat.plm');
assert.equal(plan.ready, true);
assert.equal(plan.sample_data_selected, true);
const ids = Object.fromEntries(plan.mappings.map(m => [m.logical_key, m.target_id]));
const code = key => plan.mappings.find(m => m.logical_key === `blueprints/${key}`).target_code;
const id = key => ids[`sample-records/${key}`];
async function credentials(token, sessionFile) {
  if (token) return { authorization: `Bearer ${token}` };
  if (!sessionFile) throw new Error('Provide ATTRICAT_TOKEN and REVIEWER_TOKEN, or their SESSION_FILE alternatives');
  const s = JSON.parse(await readFile(sessionFile, 'utf8'));
  return { cookie: `attricat_session=${s.session}; attricat_csrf=${s.csrf}`, 'x-attricat-csrf': s.csrf };
}
const owner = await credentials(process.env.ATTRICAT_TOKEN, process.env.ATTRICAT_SESSION_FILE);
const reviewer = await credentials(process.env.REVIEWER_TOKEN, process.env.REVIEWER_SESSION_FILE);
const evidence = [];
async function api(route, method = 'GET', body, auth = owner, expected = 200, error) {
  const r = await fetch(`${server}${route}`, { method, headers: { ...auth, 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const raw = await r.text();
  const data = raw ? JSON.parse(raw) : null;
  assert.equal(r.status, expected, `${method} ${route}: ${raw}`);
  if (error) assert.equal(data.error.code, error, raw);
  return data;
}
const scalar = (attribute_code, value) => ({ kind: 'scalar', attribute_code, context_id: null, value });
const relationship = (attribute_code, target_record_id) => ({ kind: 'relationship', attribute_code, context_id: null, target_record_id });
const values = o => Object.entries(o).map(([k,v]) => scalar(k,v));
const get = async record => (await api(`/v1/records/${record}`)).record;
async function update(record, fields, expected = 200, error, auth = owner, precondition = true) {
  const before = await get(record);
  const body = { values: values(fields), ...(precondition ? { expected_updated_at: before.updated_at } : {}) };
  const result = await api(`/v1/records/${record}`, 'PUT', body, auth, expected, error);
  if (expected !== 200) assert.equal((await get(record)).updated_at, before.updated_at, 'Rejected write changed the record');
  return result;
}
async function create(blueprint, fields, links = {}, expected = 201, error) {
  return api('/v1/records', 'POST', { blueprint: { code: code(blueprint) }, values: [...values(fields), ...Object.entries(links).map(([k,v]) => relationship(k,v))] }, owner, expected, error);
}
async function test(name, run) {
  if (process.env.ACCEPTANCE_FILTER && !name.includes(process.env.ACCEPTANCE_FILTER)) return;
  await run(); evidence.push(name); console.log(`PASS ${name}`);
}
await test('sample graph starts with distinct draft revisions and quantities', async () => {
  for (const r of ['a','b']) assert.equal((await get(id(`revision-${r}`))).is_sample, true);
  assert.notEqual(id('bom-a'), id('bom-b'));
  assert.equal((await get(id('line-a'))).projections.preview.default.quantity, 1);
  assert.equal((await get(id('line-b'))).projections.preview.default.quantity, 2);
});
await test('required names, quantity, ranges and unique normalized codes', async () => {
  await create('product', { product_code: 'INVALID', name: '   ' }, {}, 422, 'attribute_value_schema_mismatch');
  await update(id('line-a'), { quantity: 0 }, 422, 'attribute_value_schema_mismatch');
  await update(id('line-a'), { waste_percentage: 101 }, 422, 'attribute_value_schema_mismatch');
  await create('product', { product_code: '  shoe-100  ', name: 'Duplicate' }, {}, 409, 'unique_key_conflict');
  const duplicate = await Promise.allSettled([create('material', { material_code: 'RACE', name: 'Sample race one' }), create('material', { material_code: 'race', name: 'Sample race two' })]);
  assert.equal(duplicate.filter(r => r.status === 'fulfilled').length, 1);
  assert.match(duplicate.find(r => r.status === 'rejected').reason.message, /unique_key_conflict/);
});
await test('BOM currencies, one BOM per revision and unique line numbers', async () => {
  await update(id('bom-a'), { currency: 'USD' }, 422, 'record_check_failed');
  await create('bom', { name: 'Extra BOM', bom_code: 'EXTRA', currency: 'EUR' }, { product_revision: id('revision-a') }, 409, 'relationship_cardinality_conflict');
  await create('bom_item', { name: 'Duplicate line', line_number: 1, quantity: 1, unit: 'each' }, { bom: id('bom-a'), material: id('rubber') }, 409, 'unique_key_conflict');
});
await test('status preconditions, release blockers and snapshot consistency', async () => {
  await update(id('line-a'), { line_state: 'RELEASED' }, 428, 'status_precondition_required', owner, false);
  await update(id('line-b'), { line_state: 'RELEASED' }, 422, 'transition_conditions_unmet');
  await update(id('line-a'), { line_state: 'RELEASED', material_code_snapshot: 'WRONG' }, 422, 'transition_conditions_unmet');
  await update(id('bom-a'), { bom_state: 'RELEASED' }, 422, 'transition_conditions_unmet');
  await update(id('revision-a'), { revision_state: 'RELEASED' }, 422, 'attribute_value_schema_mismatch');
});
await test('permission-limited actors cannot release or inspect packs; assignments validate membership', async () => {
  const token = await api('/personal-access-tokens','POST',{ label:'PLM acceptance restricted actor', permissions:['records.read','records.write'] },owner,201);
  const limited = { authorization:`Bearer ${token.secret}` };
  try {
    await update(id('line-a'), { line_state:'RELEASED' },403,'status_transition_forbidden',limited);
    await api('/solution-packs/applications','GET',undefined,limited,403,'forbidden');
    await update(id('revision-b'), { reviewer:'user:00000000-0000-4000-8000-000000000099' },422,'attribute_value_schema_mismatch');
  } finally { await api(`/personal-access-tokens/${token.id ?? token.token.id}`,'DELETE',undefined,owner,204); }
});
await test('stale status writes are rejected', async () => {
  const before = await get(id('revision-b'));
  await update(id('revision-b'), { change_summary: 'Independent draft change' });
  await api(`/v1/records/${id('revision-b')}`, 'PUT', { values: [scalar('revision_state','REVIEW')], expected_updated_at: before.updated_at }, owner, 409, 'stale_record');
});
await test('failed ordered release batch rolls back earlier line release', async () => {
  const line = await get(id('line-a')), bom = await get(id('bom-a'));
  await api('/v1/records/batch', 'POST', { operations: [
    { op: 'update', record_id: line.id, expected_updated_at: line.updated_at, values: [scalar('line_state','RELEASED')] },
    { op: 'update', record_id: bom.id, expected_updated_at: bom.updated_at, values: [scalar('currency','USD'),scalar('bom_state','RELEASED')] },
  ] }, owner, 422, 'record_check_failed');
  assert.equal((await get(line.id)).updated_at, line.updated_at);
  assert.equal((await get(line.id)).projections.preview.default.line_state, 'DRAFT');
});
await test('independent reviewer atomically releases lines, BOM and revision', async () => {
  await update(id('revision-a'), { revision_state: 'REVIEW' });
  const records = await Promise.all(['line-a','bom-a','revision-a'].map(k => get(id(k))));
  const body = { operations: records.map((r,i) => ({ op: 'update', record_id: r.id, expected_updated_at: r.updated_at, values: [scalar(['line_state','bom_state','revision_state'][i], 'RELEASED')] })) };
  await api('/v1/records/batch','POST',body,owner,403,'status_separation_of_duties');
  assert.equal((await get(id('line-a'))).updated_at, records[0].updated_at);
  await api('/v1/records/batch','POST',body,reviewer);
  for (const [i,r] of records.entries()) assert.equal((await get(r.id)).projections.preview.default[['line_state','bom_state','revision_state'][i]], 'RELEASED');
});
await test('release locks content, deletion and graph membership; corrections are ordered', async () => {
  await update(id('line-a'), { quantity: 7 }, 409, 'record_locked');
  await api(`/v1/records/${id('line-a')}`, 'PUT', { relationships:[{attribute_code:'bom',context_id:null,target_record_ids:[id('bom-b')]}] },owner,409,'record_locked');
  await api(`/records/${id('line-a')}`, 'DELETE', undefined, owner, 409, 'record_locked');
  await create('bom_item', { name:'Late line',line_number:2,quantity:1,unit:'each' }, {bom:id('bom-a'),material:id('rubber')},422,'record_check_failed');
  await update(id('line-a'), { line_state:'DRAFT' },422,'record_check_failed');
  await update(id('bom-a'), { bom_state:'DRAFT' },422,'record_check_failed');
  await update(id('revision-a'), { revision_state:'DRAFT',change_summary:'Must not combine unlock and edits' },409,'record_locked');
  const approvals = await api(`/v1/records/${id('revision-a')}/approvals`);
  assert.ok(JSON.stringify(approvals).includes('content_sha256') || JSON.stringify(approvals).includes('digest'), 'Approval digest missing');
  await update(id('revision-a'), { revision_state:'DRAFT' });
  await update(id('bom-a'), { bom_state:'DRAFT' });
  await update(id('line-a'), { line_state:'DRAFT' });
  await update(id('line-a'), { quantity:3 });
  assert.equal((await get(id('line-b'))).projections.preview.default.quantity,2);
});
console.log(JSON.stringify({ passed:evidence.length, tests:evidence, pack:plan.pack_id, archive_sha256:plan.archive_sha256 }, null, 2));
