import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from 'yaml';
import Ajv2020 from 'ajv/dist/2020.js';
import { prepare, MANIFEST } from '../scripts/pack.mjs';
const files=await prepare();
const manifest=JSON.parse(files.get(MANIFEST));
const blueprints=new Map(manifest.resources.blueprints.map(r=>[r.key,parse(files.get(r.path).toString())]));
const samples=JSON.parse(files.get(manifest.resources.sample_data.path));
const ajv=new Ajv2020({strict:false});

test('seven native domain blueprints, no scaffold, and navigation for every record',()=>{
 assert.equal(manifest.id,'attricat.parts-compatibility');
 assert.deepEqual([...blueprints.keys()].sort(),['manufacturer','part','part_specification','equipment_model','application','fitment','substitute'].map(s=>`blueprints/${s}`).sort());
 const nav=JSON.parse(files.get('workspace/explore-navigation.json'));
 assert.deepEqual(nav.entries.map(e=>e.blueprint).sort(),[...blueprints.keys()].sort());
 for(const b of blueprints.values())for(const v of ['detail','table','dropdown_option'])assert.ok(b.views[v]);
});

test('all synthetic samples satisfy scalar/record contracts, logical targets and initial status edges',()=>{
 const records=new Map(samples.records.map(e=>[e.key,e])),done=new Set(),visiting=new Set();
 function visit(e){
  if(done.has(e.key))return;assert.ok(!visiting.has(e.key));visiting.add(e.key);
  const b=blueprints.get(e.blueprint);assert.ok(b);
  const doc=Object.fromEntries(b.attributes.filter(a=>a.default_value!==undefined).map(a=>[a.code,a.default_value]));
  for(const f of e.facts){const a=b.attributes.find(a=>f.attribute===`${e.blueprint}/attributes/${a.code}`);assert.ok(a);if(a.value_schema)assert.ok(ajv.validate(JSON.parse(a.value_schema),f.value),JSON.stringify(ajv.errors));doc[a.code]=f.value;}
  for(const r of e.relationships){const a=b.attributes.find(a=>r.attribute===`${e.blueprint}/attributes/${a.code}`);assert.equal(a.value_type,'relationship');if(a.cardinality==='one')assert.equal(r.targets.length,1);for(const k of r.targets){const target=records.get(k);assert.ok(target);assert.equal(target.blueprint,a.target_blueprint);visit(target);}doc[a.code]=r.targets;}
  assert.ok(ajv.validate(JSON.parse(b.record_schema),doc),`${e.key}: ${JSON.stringify(ajv.errors)}`);
  for(const a of b.attributes){assert.equal(a.context_editable,'default');const s=a.value_schema&&JSON.parse(a.value_schema)['x-attricat-status'];if(s?.transitions&&doc[a.code]!==undefined)assert.ok(s.transitions.some(t=>t.from===null&&t.to===doc[a.code]));}
  visiting.delete(e.key);done.add(e.key);
 }
 for(const e of records.values())visit(e);assert.equal(done.size,18);assert.equal(samples.classification,'synthetic');
});

test('specification schemas reject ambiguous forms and missing units',()=>{
 const b=blueprints.get('blueprints/part_specification'),schema=JSON.parse(b.record_schema);
 const valid={name:'Sample',part:['sample'],specification_code:'size',evidence_reference:'Fictional',value_kind:'numeric',numeric_value:10,unit:'mm'};
 assert.ok(ajv.validate(schema,valid));
 assert.equal(ajv.validate(schema,{...valid,text_value:'ten'}),false);
 const {unit,...noUnit}=valid;assert.equal(ajv.validate(schema,noUnit),false);
 assert.equal(ajv.validate(schema,{...valid,value_kind:'text'}),false);
});

test('validated content is locked but direct review flags can void approvals',()=>{
 for(const k of ['fitment','substitute']){
  const b=blueprints.get(`blueprints/${k}`),s=JSON.parse(b.attributes.find(a=>a.code==='qualification_state').value_schema)['x-attricat-status'];
  assert.deepEqual(s.transitions.filter(e=>e.from===null),[{from:null,to:'unverified'}]);
  const option=s.options.find(o=>o.code==='validated');assert.ok(Array.isArray(option.lock));assert.ok(!option.lock.includes('compatibility_review_required'));
  assert.deepEqual(option.approval,{covers:'all',void_to:'unverified'});
  const validate=s.transitions.find(e=>e.to==='validated');assert.equal(validate.permission,'records.publish');assert.ok(validate.conditions.some(c=>c.code==='review-acknowledged'));
 }
 const sub=blueprints.get('blueprints/substitute');assert.ok(JSON.parse(sub.record_schema)['x-attricat-checks'].some(c=>c.code==='distinct-parts'&&c.predicate.op==='disjoint'));
});

test('canonical Part and Manufacturer have no assertion-specific view dependencies',()=>{
 for(const k of ['manufacturer','part']){
  const b=blueprints.get(`blueprints/${k}`);assert.ok(b.unique_keys.length);
  assert.ok(!JSON.stringify(b.views).includes('incoming_relationship_list'));
 }
 assert.deepEqual(blueprints.get('blueprints/part').unique_keys[0].attributes,['manufacturer','part_number']);
 assert.deepEqual(blueprints.get('blueprints/part_specification').unique_keys[0].attributes,['part','specification_code']);
});

test('bounded enabled workflow has only namespaced direct targets, no cascade or remote action',()=>{
 assert.equal(manifest.resources.workflows.length,1);
 const workflow=parse(files.get(manifest.resources.workflows[0].path).toString());assert.equal(workflow.enabled,true);assert.equal(workflow.actions.length,7);
 for(const action of workflow.actions){assert.equal(action.type,'referencing_records_update');assert.equal(action.max_targets,100);assert.ok(action.relationship_attribute.startsWith('compatibility_'));assert.deepEqual(JSON.parse(JSON.stringify(action.actions)),[{type:'attribute_write',attribute_code:'compatibility_review_required',fixed:true}]);}
 assert.ok(workflow.triggers.every(t=>(t.event_type==='record.migrated.v1'||t.attributes.length>0)&&!t.envelope&&!t.facts));
 assert.deepEqual(workflow.triggers.map(t=>t.event_type).sort(),['record.updated.v1','attribute_value.changed.v1','attribute_value.restored.v1','relationship.changed.v1','record.migrated.v1'].sort());
 const searches=manifest.resources.saved_searches.map(r=>JSON.parse(files.get(r.path)));
 const validated=searches.find(s=>s.name==='Validated directional replacements');assert.ok(validated.state.attributeFilters.some(f=>f.field==='compatibility_review_required'&&f.value===false));
});

test('English labels and all blueprint plural forms are covered',()=>{
 const entries=JSON.parse(files.get('workspace/lexicon.json')).languages[0].entries;
 const present=new Set(entries.map(e=>`${e.key}|${e.context??''}`));
 for(const b of blueprints.values()){
  for(const match of JSON.stringify(b).matchAll(/\{\{([^{}]+)\}\}/g)){const [key,context]=match[1].split('|');assert.ok(present.has(`${key}|${context??''}`),match[1]);}
  assert.deepEqual(entries.filter(e=>e.key===b.name.slice(2,-2)).map(e=>e.plural_category).sort(),['one','other']);
 }
});
