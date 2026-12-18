import assert from 'node:assert/strict';
import {host} from './host.mjs';
const {auth,id,mapping,api,scalar,get,update,create,replace,test,until,finish}=await host('attricat.parts-compatibility');
const facts=async key=>(await get(id(key))).projections.preview.default;
await test('eighteen fictional records begin unverified; direction and scope are explicit',async()=>{
 for(const x of ['a','b','c']){assert.equal((await get(id(`fit-${x}`))).is_sample,true);assert.equal((await facts(`fit-${x}`)).qualification_state,'unverified');}
 assert.equal((await facts('replace-a-b')).relation_kind,'substitution');assert.equal((await facts('cross-a-c')).relation_kind,'cross_reference');
});
await test('structured specifications enforce exclusive numeric/text forms and units',async()=>{
 await create('part_specification',{name:'Invalid numeric spec',specification_code:'invalid',value_kind:'numeric',numeric_value:10,evidence_reference:'Fictional review'},{part:id('part-a')},422,'record_schema_mismatch');
 await update(id('diameter-a'),{text_value:'Ambiguous'},422,'record_schema_mismatch');
 await update(id('material-a'),{unit:'mm'},422,'record_schema_mismatch');
 await create('part',{name:'  ',part_number:'BLANK'},{manufacturer:id('maker-alder')},422,'attribute_value_schema_mismatch');
});
await test('manufacturer-part and specification identities reject concurrent duplicates',async()=>{
 await create('part',{name:'Duplicate part',part_number:'  part-a  '},{manufacturer:id('maker-alder')},409,'unique_key_conflict');
 await create('part_specification',{name:'Duplicate spec',specification_code:'DIAMETER',value_kind:'numeric',numeric_value:10,unit:'mm',evidence_reference:'Fictional evidence'},{part:id('part-a')},409,'unique_key_conflict');
 const results=await Promise.allSettled([1,2].map(n=>create('part',{name:`Race ${n}`,part_number:'RACE-PART'},{manufacturer:id('maker-alder')})));
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.match(results.find(r=>r.status==='rejected').reason.message,/unique_key_conflict/);
});
await test('self-replacement, wrong specification ownership and application/model mismatches fail',async()=>{
 await update(id('replace-a-b'),{},422,'record_check_failed',auth,true,[replace('compatibility_candidate_part',id('part-a'))]);
 await update(id('fit-a'),{},422,'record_check_failed',auth,true,[replace('compatibility_specifications',id('diameter-b'))]);
 await update(id('fit-a'),{},422,'record_check_failed',auth,true,[replace('compatibility_equipment_model',id('model-b'))]);
 await update(id('replace-a-b'),{},422,'record_check_failed',auth,true,[replace('compatibility_supporting_fitment',id('fit-c'))]);
});
await test('cross references cannot validate and replacement needs a validated candidate fitment',async()=>{
 await update(id('cross-a-c'),{qualification_state:'validated'},422,'record_schema_mismatch');
 await update(id('replace-a-b'),{qualification_state:'validated'},422,'transition_conditions_unmet');
 await update(id('fit-b'),{qualification_state:'validated'},428,'status_precondition_required',auth,false);
});
await test('publication permission is required to validate',async()=>{
 const token=await api('/personal-access-tokens','POST',{label:'Parts limited reviewer',permissions:['records.read','records.write']},201);
 try{await update(id('fit-b'),{qualification_state:'validated'},403,'status_transition_forbidden',{authorization:`Bearer ${token.secret}`});}
 finally{await api(`/personal-access-tokens/${token.id??token.token.id}`,'DELETE',undefined,204);}
});
await test('fitment and scoped directional replacement validate and lock reviewed content',async()=>{
 await update(id('fit-b'),{qualification_state:'validated',compatibility_review_required:false});
 await update(id('replace-a-b'),{qualification_state:'validated',compatibility_review_required:false});
 await update(id('replace-a-b'),{qualifiers:'Another application'},409,'record_locked');
 await api(`/records/${id('replace-a-b')}`,'DELETE',undefined,409,'record_locked');
 const approvals=await api(`/v1/records/${id('replace-a-b')}/approvals`);assert.ok(JSON.stringify(approvals).includes('digest'));
});
await test('technical specification changes directly invalidate both fitment and replacement approvals',async()=>{
 await update(id('diameter-b'),{numeric_value:11});
 for(const key of ['fit-b','replace-a-b'])await until(`review flag and approval void on ${key}`,()=>facts(key),v=>v.compatibility_review_required===true&&v.qualification_state==='unverified');
 for(const key of ['fit-b','replace-a-b']){const approvals=await api(`/v1/records/${id(key)}/approvals`);assert.ok(JSON.stringify(approvals).includes('content_changed'));}
 await update(id('fit-b'),{qualification_state:'validated'},422,'transition_conditions_unmet');
 assert.equal((await facts('cross-a-c')).qualification_state,'unverified');
});
await test('re-review restores validation and authorized withdrawal permits separate correction',async()=>{
 await update(id('fit-b'),{qualification_state:'validated',compatibility_review_required:false,evidence_summary:'Reviewed revised fictional diameter'});
 // The fitment update itself legitimately flags its dependent replacement. Wait
 // for that asynchronous direct target update before the operator re-reviews it.
 await until('supporting fitment change marked replacement',()=>facts('replace-a-b'),v=>v.compatibility_review_required===true);
 await update(id('replace-a-b'),{qualification_state:'validated',compatibility_review_required:false,evidence_summary:'Reviewed revised candidate and original drawings'});
 await update(id('replace-a-b'),{qualification_state:'withdrawn',qualifiers:'Cannot edit during unlock'},409,'record_locked');
 await update(id('replace-a-b'),{qualification_state:'withdrawn'});
 await update(id('replace-a-b'),{qualification_state:'unverified'});
 await update(id('replace-a-b'),{qualifiers:'Revised scope awaiting another review'});
});
await test('stale review precondition cannot overwrite a changed assertion',async()=>{
 const prior=await get(id('fit-a'));await update(id('fit-a'),{evidence_summary:'Updated fictional review note'});
 await api(`/v1/records/${id('fit-a')}`,'PUT',{expected_updated_at:prior.updated_at,values:[scalar('qualification_state','validated')]},409,'stale_record');
});
await test('value append and history restore also invalidate direct reviewed dependents',async()=>{
 await api(`/records/${id('diameter-b')}/values`,'POST',{values:[scalar('numeric_value',12)]},201);
 await until('append invalidated fitment',()=>facts('fit-b'),v=>v.compatibility_review_required===true&&v.qualification_state==='unverified');
 await update(id('fit-b'),{qualification_state:'validated',compatibility_review_required:false});
 const history=await api(`/records/${id('diameter-b')}/values/history`);
 const original=history.find(v=>v.value===10);assert.ok(original);
 await api(`/records/${id('diameter-b')}/values/history/${original.id}/restore`,'POST',undefined,201);
 await until('restore invalidated fitment',()=>facts('fit-b'),v=>v.compatibility_review_required===true&&v.qualification_state==='unverified');
});
await test('installed workflow is enabled and has bounded direct target actions',async()=>{
 const workflow=await api(`/workflows/${mapping('workflows/review-changed-evidence').target_id}`);assert.equal(workflow.enabled_version,1);assert.equal(workflow.compiled_plan.actions.length,7);
 for(const a of workflow.compiled_plan.actions)assert.equal(a.max_targets,100);
});
finish();
