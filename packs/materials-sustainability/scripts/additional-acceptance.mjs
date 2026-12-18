// Independent synthetic records; never run outside an explicitly disposable host.
import assert from 'node:assert/strict';import {host} from './host.mjs';
const {id,api,scalar,get,update,create,mapping,test,until,finish}=await host('attricat.materials-sustainability');const suffix=Date.now();
const spec=async(mode,unit)=>create('material-specification',{specification_code:`PATH-${mode}-${suffix}`,revision_label:'A',name:`Sample ${mode} test`,composition_mode:mode,composition_basis:'mass',reference_quantity:2,reference_unit:unit},{material:id('material'),supplier:id('supplier')});
await test('quantity and percentage composition enforce their specification mode and unit',async()=>{
 const q=await spec('quantity','kg'),p=await spec('percentage','kg');
 const fields={name:'Sample amount-path test',amount:1,amount_mode:'quantity',unit:'kg',measurement_basis:'mass',source_reference:'Fictional worksheet'};
 await create('composition',{...fields,unit:'g'},{specification:q.id,substance:id('fiber')},422,'record_check_failed');
 await create('composition',fields,{specification:q.id,substance:id('fiber')});
 await create('composition',{...fields,amount_mode:'percentage',amount:101,unit:'%'},{specification:p.id,substance:id('fiber')},422,'record_schema_mismatch');
 await create('composition',{...fields,amount_mode:'percentage',amount:70,unit:'%'},{specification:p.id,substance:id('fiber')});
});
const declarationFields={declaration_code:`PATH-DECL-${suffix}`,version_label:'A',name:'Sample date-path declaration',issuer:'Fictional issuer',methodology:'Sample method',methodology_version:'1',system_boundary:'cradle_to_gate',geography:'Sample region',period_from:'2024-01-01',period_until:'2024-12-31',declared_quantity:1,declared_unit:'kg',valid_from:'2025-01-01',valid_until:'2025-12-31'};
const declaration=await create('environmental-declaration',declarationFields,{specification:id('spec-incomplete')});
await test('actual date-relative findings flag expired environmental evidence',async()=>{
 const rule=mapping('rules/evidence-current').target_id;
 await api(`/rules/${rule}/run-now`,'POST',{dry_run:false,record_id:declaration.id,idempotency_key:`expiry-${suffix}`},202);
 await until('expiry finding',()=>api(`/rule-findings?record_id=${declaration.id}`),v=>v.some(f=>f.rule_id===rule&&f.state==='open'));
});
await test('date integrity applies to scalar append and history restore',async()=>{
 const before=await get(declaration.id);
 await api(`/records/${declaration.id}/values`,'POST',{values:[scalar('valid_until','2024-01-01')]},422,'record_check_failed');assert.equal((await get(declaration.id)).updated_at,before.updated_at);
 await api(`/records/${declaration.id}/values`,'POST',{values:[scalar('valid_until','2027-12-31')]},201);await update(declaration.id,{valid_from:'2026-01-01'});
 const old=(await api(`/records/${declaration.id}/values/history`)).find(v=>v.value==='2025-12-31');assert.ok(old);
 const current=await get(declaration.id);await api(`/records/${declaration.id}/values/history/${old.id}/restore`,'POST',undefined,422,'record_check_failed');assert.equal((await get(declaration.id)).updated_at,current.updated_at);
});
await test('review state cannot be cleared, initialized reviewed or bypass metadata requirements',async()=>{
 await update(declaration.id,{review_state:null},422);await update(declaration.id,{review_state:'reviewed'},422,'transition_conditions_unmet');
 await create('environmental-declaration',{...declarationFields,declaration_code:`INITIAL-${suffix}`,review_state:'reviewed'},{specification:id('spec-incomplete')},422);
});
await test('ordinary read boundaries protect records, related labels and administration',async()=>{
 const token=await api('/personal-access-tokens','POST',{label:'Materials write-only test',permissions:['records.write']},201),credential={authorization:`Bearer ${token.secret}`};
 try{await api(`/v1/records/${id('material')}`,'GET',undefined,403,'forbidden',credential);await api('/v1/records/labels','POST',{record_ids:[id('material'),id('supplier')]},403,'forbidden',credential);await api('/solution-packs/applications','GET',undefined,403,'forbidden',credential);}finally{await api(`/personal-access-tokens/${token.id??token.token.id}`,'DELETE',undefined,204);}
});finish();
