import assert from 'node:assert/strict';import {test} from 'node:test';import {createHash} from 'node:crypto';import {parse} from 'yaml';import Ajv2020 from 'ajv/dist/2020.js';import {prepare,MANIFEST} from '../scripts/pack.mjs';
const files=await prepare(),manifest=JSON.parse(files.get(MANIFEST)),blueprints=new Map(manifest.resources.blueprints.map(r=>[r.key,parse(files.get(r.path).toString())]));
const samples=JSON.parse(files.get(manifest.resources.sample_data.path)),ajv=new Ajv2020({strict:false});
test('seven native blueprints include two byte-exact reused PLM masters',()=>{
 assert.equal(manifest.id,'attricat.materials-sustainability');assert.equal(blueprints.size,7);assert.equal(manifest.prerequisites.length,1);assert.equal(manifest.resources.blueprints.filter(b=>b.reuse).length,2);
 const hashes={material:'575adfe06e0776337bf8863e7fcacc58f810d1a9afeafd3fd258acc90315880e',supplier:'276d156204eb1e8360d7e8e748a57678b588dff30f299be9379ff8406af9f1a5'};
 for(const [code,hash] of Object.entries(hashes))assert.equal(createHash('sha256').update(files.get(`blueprints/${code}.yaml`)).digest('hex'),hash);
 for(const b of blueprints.values())for(const v of ['detail','table','dropdown_option'])assert.ok(b.views[v]);
 assert.deepEqual(blueprints.get('blueprints/composition').unique_keys[0].attributes,['specification','substance']);
 const d=blueprints.get('blueprints/environmental-declaration');
 assert.equal(d.views.detail.children.find(c=>c.field==='source_url').component.id,'attricat.url_display');
});
test('sixteen fictional samples satisfy all local contracts, default edges and a same-file DAG',()=>{
 const records=new Map(samples.records.map(e=>[e.key,e])),done=new Set(),visiting=new Set();
 function visit(e){if(done.has(e.key))return;assert.ok(!visiting.has(e.key));visiting.add(e.key);const b=blueprints.get(e.blueprint);assert.ok(b);const doc=Object.fromEntries(b.attributes.filter(a=>a.default_value!==undefined).map(a=>[a.code,a.default_value]));
  for(const f of e.facts){const a=b.attributes.find(a=>f.attribute===`${e.blueprint}/attributes/${a.code}`);assert.ok(a);if(a.value_schema)assert.ok(ajv.validate(JSON.parse(a.value_schema),f.value),JSON.stringify(ajv.errors));doc[a.code]=f.value;}
  for(const r of e.relationships){const a=b.attributes.find(a=>r.attribute===`${e.blueprint}/attributes/${a.code}`);assert.equal(a.value_type,'relationship');if(a.cardinality==='one')assert.equal(r.targets.length,1);for(const k of r.targets){const target=records.get(k);assert.ok(target);assert.equal(target.blueprint,a.target_blueprint);visit(target);}doc[a.code]=r.targets;}
  assert.ok(ajv.validate(JSON.parse(b.record_schema),doc),`${e.key}: ${JSON.stringify(ajv.errors)}`);
  for(const a of b.attributes){assert.equal(a.context_editable,'default');const s=a.value_schema&&JSON.parse(a.value_schema)['x-attricat-status'];if(s?.transitions&&doc[a.code]!==undefined)assert.ok(s.transitions.some(t=>t.from===null&&t.to===doc[a.code]));}
  visiting.delete(e.key);done.add(e.key);
 }for(const e of records.values())visit(e);assert.equal(done.size,16);assert.equal(samples.classification,'synthetic');assert.ok(samples.records.every(e=>!e.files));
});
test('sample complete and incomplete totals are fixture evidence, not an alleged Core aggregation',()=>{
 for(const [prefix,total] of [['complete',1],['incomplete',0.8]]){const records=samples.records.filter(e=>['fiber','binder'].some(s=>e.key===`sample-records/${prefix}-${s}`));assert.equal(records.length,2);assert.equal(records.reduce((n,e)=>n+e.facts.find(f=>f.attribute.endsWith('/amount')).value,0),total);}
 const readme=files.get('README.md').toString();assert.match(readme,/Core does not aggregate/);assert.match(readme,/zero tolerance/);assert.match(readme,/not scientific proof/);
});
test('mode-specific amount and unit constraints prevent incoherent records',()=>{
 const s=JSON.parse(blueprints.get('blueprints/composition').record_schema),base={name:'Sample',specification:['spec'],substance:['fiber'],source_reference:'Fictional',amount:0.7,amount_mode:'fraction',unit:'1',measurement_basis:'mass'};
 assert.ok(ajv.validate(s,base));assert.equal(ajv.validate(s,{...base,amount:1.1}),false);assert.equal(ajv.validate(s,{...base,unit:'kg'}),false);assert.ok(ajv.validate(s,{...base,amount_mode:'percentage',amount:70,unit:'%'}));assert.equal(ajv.validate(s,{...base,amount_mode:'percentage',amount:101,unit:'%'}),false);
 const a=JSON.parse(blueprints.get('blueprints/material-assessment').record_schema);assert.ok(a['x-attricat-checks'].some(c=>c.code==='recorded-quantity-total'));assert.ok(a['x-attricat-checks'].some(c=>c.code==='declarations-belong-to-specification'));
});
test('technical review stays editable and ordinary-permissioned, with local content invalidation',()=>{
 for(const k of ['material-specification','environmental-declaration','material-assessment']){const b=blueprints.get(`blueprints/${k}`),s=JSON.parse(b.attributes.find(a=>a.code==='review_state').value_schema)['x-attricat-status'];const o=s.options.find(o=>o.code==='reviewed'),edge=s.transitions.find(t=>t.to==='reviewed');assert.equal(o.lock,undefined);assert.deepEqual(o.approval,{covers:'all',void_to:'draft'});assert.equal(edge.permission,undefined);assert.ok(edge.conditions.length>0);assert.deepEqual(s.transitions.filter(t=>t.from===null),[{from:null,to:'draft'}]);}
 const s=JSON.parse(blueprints.get('blueprints/material-assessment').attributes.find(a=>a.code==='review_state').value_schema)['x-attricat-status'];assert.ok(s.transitions.find(t=>t.to==='reviewed').conditions.some(c=>c.code==='matching-declared-profile'));
});
test('bounded workflow only handles selected declarations/specifications; findings and searches are seeded',()=>{
 const w=parse(files.get(manifest.resources.workflows[0].path).toString());assert.equal(w.enabled,true);assert.deepEqual(w.actions.map(a=>a.relationship_attribute).sort(),['sustainability_declarations','sustainability_specification']);for(const a of w.actions){assert.equal(a.max_targets,100);assert.equal(a.type,'referencing_records_update');assert.deepEqual(JSON.parse(JSON.stringify(a.actions)),[{type:'attribute_write',attribute_code:'sustainability_review_required',fixed:true}]);}
 assert.ok(w.triggers.every(t=>!t.attributes?.includes('amount')&&!t.attributes?.includes('source_files')));assert.equal(manifest.resources.rules.length,5);assert.equal(manifest.resources.saved_searches.length,5);
});
test('whole-phrase English labels and blueprint plurals are complete',()=>{
 const entries=JSON.parse(files.get('workspace/lexicon.json')).languages[0].entries,present=new Set(entries.map(e=>`${e.key}|${e.context??''}`));for(const b of blueprints.values()){for(const m of JSON.stringify(b).matchAll(/\{\{([^{}]+)\}\}/g)){const [key,context]=m[1].split('|');assert.ok(present.has(`${key}|${context??''}`),m[1]);}assert.deepEqual(entries.filter(e=>e.key===b.name.slice(2,-2)).map(e=>e.plural_category).sort(),['one','other']);}
});
