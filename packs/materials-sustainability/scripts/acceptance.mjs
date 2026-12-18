// Runs once against fresh opt-in records in an explicitly disposable workspace.
import assert from 'node:assert/strict';import {host} from './host.mjs';
const {plan,auth,id,mapping,api,scalar,get,update,create,replace,test,until,finish}=await host('attricat.materials-sustainability');
const facts=async key=>(await get(id(key))).projections.preview.default;
const review=key=>update(id(key),{review_state:'reviewed',sustainability_review_required:false});
await test('seven blueprints reuse exact PLM masters; sixteen samples record genuine incomplete composition',async()=>{
 assert.equal(plan.actions.filter(a=>a.reason_code==='prerequisite_blueprint_match').length,2);assert.equal(plan.sample_record_count,16);
 for(const k of ['spec-complete','spec-incomplete','declaration-a','declaration-b','declaration-missing','assessment-complete','assessment-incomplete','assessment-incompatible']){assert.equal((await facts(k)).review_state,'draft');assert.equal((await get(id(k))).is_sample,true);}
 assert.equal((await facts('complete-fiber')).amount+(await facts('complete-binder')).amount,1);
 assert.equal((await facts('incomplete-fiber')).amount+(await facts('incomplete-binder')).amount,0.8);
 assert.equal((await facts('assessment-incomplete')).composition_finding,'incomplete');
});
await test('positive amounts, fraction bounds, mode, basis and source specification are enforced',async()=>{
 await update(id('complete-fiber'),{amount:0},422,'attribute_value_schema_mismatch');await update(id('complete-fiber'),{amount:1.2},422,'record_schema_mismatch');
 await update(id('complete-fiber'),{unit:'%'},422,'record_schema_mismatch');await update(id('complete-fiber'),{measurement_basis:'volume'},422,'record_check_failed');
 await update(id('complete-fiber'),{},422,'record_check_failed',auth,true,[replace('declaration',id('declaration-missing'))]);
 await update(id('assessment-complete'),{},422,'record_check_failed',auth,true,[replace('sustainability_declarations',id('declaration-missing'))]);
 await update(id('spec-complete'),{reference_unit:'pcs'},422,'record_schema_mismatch');
});
await test('constituent identity is unique per specification, including concurrent writes',async()=>{
 const fields={name:'Sample duplicate constituent',amount:0.1,amount_mode:'fraction',unit:'1',measurement_basis:'mass',source_reference:'Fictional worksheet'};
 await create('composition',fields,{specification:id('spec-complete'),substance:id('fiber')},409,'unique_key_conflict');
 const s=await create('substance',{substance_code:`SUS-RACE-${Date.now()}`,name:'Sample race constituent'});
 const results=await Promise.allSettled([1,2].map(()=>create('composition',fields,{specification:id('spec-incomplete'),substance:s.id})));assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.match(results.find(r=>r.status==='rejected').reason.message,/unique_key_conflict/);
 // Remove only the new synthetic race winner, keeping the example total 0.8.
 await api(`/records/${results.find(r=>r.status==='fulfilled').value.id}`,'DELETE',undefined,204);
});
await test('date ordering and incomplete provenance block review, not useful draft evidence',async()=>{
 await update(id('declaration-a'),{valid_until:'2025-01-01'},422,'record_check_failed');await update(id('declaration-a'),{period_until:'2024-01-01'},422,'record_check_failed');
 await update(id('declaration-missing'),{review_state:'reviewed'},422,'transition_conditions_unmet');
 await update(id('assessment-complete'),{review_state:'reviewed'},422,'transition_conditions_unmet');
 await update(id('spec-complete'),{review_state:'reviewed'},428,'status_precondition_required',auth,false);
});
await test('reviewed metadata and current as-of evidence permit ordinary technical review',async()=>{
 await update(id('spec-complete'),{review_state:'reviewed'});for(const k of ['declaration-a','declaration-b'])await update(id(k),{review_state:'reviewed'});
 await until('specification/declaration changes flagged assessment',()=>facts('assessment-complete'),v=>v.sustainability_review_required===true);
 await until('selected evidence flagged incompatible assessment',()=>facts('assessment-incompatible'),v=>v.sustainability_review_required===true);
 const token=await api('/personal-access-tokens','POST',{label:'Materials ordinary reviewer',permissions:['records.read','records.write']},201);
 try{await update(id('assessment-complete'),{review_state:'reviewed',sustainability_review_required:false},200,undefined,{authorization:`Bearer ${token.secret}`});await api('/solution-packs/applications','GET',undefined,403,'forbidden',{authorization:`Bearer ${token.secret}`});}finally{await api(`/personal-access-tokens/${token.id??token.token.id}`,'DELETE',undefined,204);}
 assert.equal((await facts('assessment-complete')).review_state,'reviewed');assert.ok(JSON.stringify(await api(`/v1/records/${id('assessment-complete')}/approvals`)).includes('digest'));
});
await test('recorded totals and comparison profile cannot claim known mismatches are complete or compatible',async()=>{
 await update(id('assessment-incomplete'),{composition_finding:'complete'},422,'record_schema_mismatch');
 const valid=await facts('assessment-complete'),profile=Object.fromEntries(Object.entries(valid).filter(([k])=>k.startsWith('comparison_')&&!['comparison_finding','comparison_review_note'].includes(k)));
 await update(id('assessment-incompatible'),{...profile,comparison_finding:'compatible',sustainability_review_required:false});
 await update(id('assessment-incompatible'),{review_state:'reviewed'},422,'transition_conditions_unmet');
 await update(id('assessment-incompatible'),{comparison_finding:'incompatible'});await review('assessment-incompatible');await review('assessment-incomplete');
 assert.equal((await facts('assessment-incompatible')).comparison_finding,'incompatible');assert.equal((await facts('assessment-incomplete')).evidence_finding,'missing');
});
await test('review remains editable; a local content change invalidates the review marker',async()=>{
 await update(id('assessment-complete'),{rationale:'Revised fictional review rationale'});assert.equal((await facts('assessment-complete')).review_state,'draft');
 assert.ok(JSON.stringify(await api(`/v1/records/${id('assessment-complete')}/approvals`)).includes('content_changed'));await review('assessment-complete');
});
await test('composition edits require explicit manual impact review, never an assumed cascade',async()=>{
 await update(id('complete-fiber'),{amount:0.6});assert.equal((await facts('assessment-complete')).review_state,'reviewed');
 await update(id('assessment-complete'),{sustainability_review_required:true});assert.equal((await facts('assessment-complete')).review_state,'draft');
 await update(id('complete-fiber'),{amount:0.7});await review('assessment-complete');
});
await test('selected declaration scalar append directly reopens dependent assessments',async()=>{
 await api(`/records/${id('declaration-a')}/values`,'POST',{values:[scalar('methodology_version','2')]},201);
 for(const k of ['assessment-complete','assessment-incompatible'])await until(`changed declaration ${k}`,()=>facts(k),v=>v.sustainability_review_required===true&&v.review_state==='draft');
 assert.equal((await facts('declaration-a')).review_state,'draft');
 await update(id('declaration-a'),{review_state:'reviewed'});
 await update(id('assessment-complete'),{comparison_methodology_version:'2',sustainability_review_required:false,review_state:'reviewed'});
});
await test('history restore reopens directly reviewed assessments without transitive claims',async()=>{
 const history=await api(`/records/${id('declaration-a')}/values/history`),old=history.find(v=>v.value==='1');assert.ok(old);
 await api(`/records/${id('declaration-a')}/values/history/${old.id}/restore`,'POST',undefined,201);
 await until('restored declaration',()=>facts('assessment-complete'),v=>v.sustainability_review_required===true&&v.review_state==='draft');
 const w=await api(`/workflows/${mapping('workflows/review-selected-evidence').target_id}`);assert.equal(w.enabled_version,1);assert.equal(w.compiled_plan.actions.length,2);for(const a of w.compiled_plan.actions)assert.equal(a.max_targets,100);
});
await test('stale writes and reader-only actors cannot change a technical review',async()=>{
 const before=await get(id('assessment-incomplete'));await update(id('assessment-incomplete'),{rationale:'Updated fictional incomplete review'});
 await api(`/v1/records/${id('assessment-incomplete')}`,'PUT',{expected_updated_at:before.updated_at,values:[scalar('review_state','reviewed')]},409,'stale_record');
 const token=await api('/personal-access-tokens','POST',{label:'Materials reader',permissions:['records.read']},201);try{await update(id('assessment-incomplete'),{review_state:'reviewed'},403,'forbidden',{authorization:`Bearer ${token.secret}`});}finally{await api(`/personal-access-tokens/${token.id??token.token.id}`,'DELETE',undefined,204);}
});
await test('real findings expose incomplete recorded composition, unsupported comparisons and missing source',async()=>{
 for(const [rule,key] of [['composition-complete','assessment-incomplete'],['comparison-supported','assessment-incompatible'],['source-present','declaration-missing']]){
  await api(`/rules/${mapping(`rules/${rule}`).target_id}/run-now`,'POST',{dry_run:false,record_id:id(key),idempotency_key:`materials-${rule}-${Date.now()}`},202);
  await until(`${rule} finding`,()=>api(`/rule-findings?record_id=${id(key)}`),v=>v.some(f=>f.rule_id===mapping(`rules/${rule}`).target_id&&f.state==='open'));
 }
});
finish();
