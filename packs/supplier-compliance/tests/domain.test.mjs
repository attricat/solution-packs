import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {parse} from 'yaml';
import Ajv2020 from 'ajv/dist/2020.js';
import {prepare,MANIFEST} from '../scripts/pack.mjs';
const files=await prepare(),manifest=JSON.parse(files.get(MANIFEST));
const blueprints=new Map(manifest.resources.blueprints.map(r=>[r.key,parse(files.get(r.path).toString())]));
const samples=JSON.parse(files.get(manifest.resources.sample_data.path)),ajv=new Ajv2020({strict:false});
const status=(code,attribute)=>JSON.parse(blueprints.get(`blueprints/${code}`).attributes.find(a=>a.code===attribute).value_schema)['x-attricat-status'];

test('five local blueprints and eight explicitly reused exact canonical resources',async()=>{
 assert.equal(manifest.id,'attricat.supplier-compliance');assert.equal(blueprints.size,13);
 assert.equal(manifest.prerequisites.length,2);assert.equal(manifest.resources.blueprints.filter(b=>b.reuse).length,8);
 const pinned=JSON.parse(await readFile(new URL('../docs/shared-blueprints.json',import.meta.url)));
 for(const r of manifest.resources.blueprints.filter(b=>b.reuse))assert.equal(createHash('sha256').update(files.get(r.path)).digest('hex'),pinned.sha256[r.key]);
 assert.deepEqual(manifest.resources.blueprints.filter(b=>!b.reuse).map(b=>b.key).sort(),['facility','certificate','declaration','requirement','assessment'].map(c=>`blueprints/${c}`).sort());
 for(const b of blueprints.values())for(const v of ['detail','table','dropdown_option'])assert.ok(b.views[v]);
});

test('thirteen synthetic opt-in records satisfy initial edges, typed targets and local contracts',()=>{
 const records=new Map(samples.records.map(e=>[e.key,e])),done=new Set(),visiting=new Set();
 function visit(e){if(done.has(e.key))return;assert.ok(!visiting.has(e.key));visiting.add(e.key);const b=blueprints.get(e.blueprint);assert.ok(b);
  const doc=Object.fromEntries(b.attributes.filter(a=>a.default_value!==undefined).map(a=>[a.code,a.default_value]));
  for(const f of e.facts){const a=b.attributes.find(a=>f.attribute===`${e.blueprint}/attributes/${a.code}`);assert.ok(a);if(a.value_schema)assert.ok(ajv.validate(JSON.parse(a.value_schema),f.value),JSON.stringify(ajv.errors));doc[a.code]=f.value;}
  for(const r of e.relationships){const a=b.attributes.find(a=>r.attribute===`${e.blueprint}/attributes/${a.code}`);assert.equal(a.value_type,'relationship');if(a.cardinality==='one')assert.equal(r.targets.length,1);for(const key of r.targets){const target=records.get(key);assert.ok(target);assert.ok((a.target_blueprints??[a.target_blueprint]).includes(target.blueprint));visit(target);}doc[a.code]=r.targets;}
  for(const v of e.files??[]){const a=b.attributes.find(a=>v.attribute===`${e.blueprint}/attributes/${a.code}`);assert.equal(a.value_type,'file');for(const f of v.files){assert.ok(files.has(f.path));assert.equal(f.media_type,'text/plain');assert.match(files.get(f.path).toString(),/Fictional/);}}
  assert.ok(ajv.validate(JSON.parse(b.record_schema),doc),`${e.key}: ${JSON.stringify(ajv.errors)}`);
  for(const a of b.attributes){assert.equal(a.context_editable,'default');const s=a.value_schema&&JSON.parse(a.value_schema)['x-attricat-status'];if(s?.transitions&&doc[a.code]!==undefined)assert.ok(s.transitions.some(t=>t.from===null&&t.to===doc[a.code]));}
  visiting.delete(e.key);done.add(e.key);
 }
 for(const e of records.values())visit(e);assert.equal(done.size,13);assert.equal(samples.classification,'synthetic');assert.equal(manifest.resources.sample_data.files.length,1);
});

test('assessment missing/current classifications and mutually exclusive evidence shapes are structural',()=>{
 const s=JSON.parse(blueprints.get('blueprints/assessment').record_schema);
 const base={assessment_code:'A',name:'Sample',compliance_requirement:['req'],supplier:['supplier'],scope_kind:'supplier',scope_description:'Supplier scope',evidence_kind:'none',evidence_finding:'missing',outcome:'noncompliant',review_state:'draft',compliance_review_required:false};
 assert.ok(ajv.validate(s,base));assert.ok(ajv.validate(s,{...base,facility:[],subject:[],compliance_certificates:[],compliance_declarations:[]}));
 assert.equal(ajv.validate(s,{...base,outcome:'compliant'}),false);assert.equal(ajv.validate(s,{...base,evidence_kind:'certificate'}),false);
 assert.equal(ajv.validate(s,{...base,facility:['site']}),false);
 assert.equal(ajv.validate(s,{...base,evidence_kind:'certificate',evidence_finding:'current',outcome:'compliant',compliance_certificates:['cert'],compliance_declarations:['dec']}),false);
});

test('evidence activation owns local approval, file lock and explicit retention policy',()=>{
 for(const code of ['certificate','declaration']){const s=status(code,'record_state');assert.deepEqual(s.transitions.filter(t=>t.from===null),[{from:null,to:'draft'}]);const active=s.options.find(o=>o.code==='active');assert.equal(active.lock,'all');assert.equal(active.retention_days,365);assert.deepEqual(active.approval,{covers:'all',void_to:'draft'});const edge=s.transitions.find(t=>t.to==='active');assert.equal(edge.permission,'records.publish');assert.ok(edge.conditions.find(c=>c.code==='valid-now'));assert.ok(edge.conditions.find(c=>c.code==='supporting-file'));}
});

test('finalized assessments require independent controlled review and allow only review-flag invalidation',()=>{
 const s=status('assessment','review_state'),final=s.options.find(o=>o.code==='finalized'),edge=s.transitions.find(t=>t.to==='finalized');
 assert.ok(!final.lock.includes('compliance_review_required'));assert.ok(final.lock.includes('reviewer'));assert.ok(final.lock.includes('compliance_certificates'));assert.deepEqual(final.approval,{covers:'all',void_to:'draft'});
 assert.equal(edge.permission,'records.publish');assert.deepEqual(edge.separate_from,['submit']);
 for(const code of ['review-complete','review-acknowledged','recorded-outcome','recorded-finding','compliance_certificates-current','compliance_declarations-current','expired-as-of-review','requirement-active'])assert.ok(edge.conditions.some(c=>c.code===code));
 const checks=JSON.parse(blueprints.get('blueprints/assessment').record_schema)['x-attricat-checks'];assert.ok(checks.some(c=>c.code==='compliance_certificates-requirement'));assert.ok(checks.some(c=>c.code==='compliance_declarations-scope'));
});

test('enabled re-review is direct, namespaced and bounded; expiry findings and personal queue are seeded',()=>{
 const w=parse(files.get(manifest.resources.workflows[0].path).toString());assert.equal(w.enabled,true);assert.equal(w.actions.length,3);
 for(const a of w.actions){assert.equal(a.type,'referencing_records_update');assert.ok(a.relationship_attribute.startsWith('compliance_'));assert.equal(a.max_targets,100);assert.deepEqual(JSON.parse(JSON.stringify(a.actions)),[{type:'attribute_write',attribute_code:'compliance_review_required',fixed:true}]);}
 assert.deepEqual(w.triggers.map(t=>t.event_type).sort(),['record.updated.v1','attribute_value.changed.v1','attribute_value.restored.v1','relationship.changed.v1','record.migrated.v1'].sort());
 assert.equal(manifest.resources.rules.length,4);for(const r of manifest.resources.rules.filter(r=>r.key.includes('current'))){const rule=parse(files.get(r.path).toString());assert.equal(rule.predicate.type,'relative_date');assert.ok(rule.triggers.some(t=>t.type==='schedule'));}
 const searches=manifest.resources.saved_searches.map(r=>JSON.parse(files.get(r.path)));assert.equal(searches.length,5);assert.ok(searches.some(s=>s.state.attributeFilters.some(f=>f.field==='reviewer'&&f.value==='@me')));
});

test('every native English label and blueprint plural is included',()=>{
 const entries=JSON.parse(files.get('workspace/lexicon.json')).languages[0].entries,present=new Set(entries.map(e=>`${e.key}|${e.context??''}`));
 for(const b of blueprints.values()){for(const m of JSON.stringify(b).matchAll(/\{\{([^{}]+)\}\}/g)){const [key,context]=m[1].split('|');assert.ok(present.has(`${key}|${context??''}`),m[1]);}assert.deepEqual(entries.filter(e=>e.key===b.name.slice(2,-2)).map(e=>e.plural_category).sort(),['one','other']);}
});
