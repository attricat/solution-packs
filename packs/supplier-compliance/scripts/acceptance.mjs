// Mutates opt-in fictional records. Fresh, disposable composition workspace only.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {host} from './host.mjs';
const {plan,auth,id,mapping,api,scalar,get,update,create,replace,test,until,finish}=await host('attricat.supplier-compliance');
let reviewer;if(process.env.REVIEWER_TOKEN)reviewer={authorization:`Bearer ${process.env.REVIEWER_TOKEN}`};else{const s=JSON.parse(await readFile(process.env.REVIEWER_SESSION_FILE,'utf8'));reviewer={cookie:`attricat_session=${s.session}; attricat_csrf=${s.csrf}`,'x-attricat-csrf':s.csrf};}
const member=await api('/auth/session','GET',undefined,200,undefined,reviewer);
const assigned=`user:${member.user_id}`;
const facts=async key=>(await get(id(key))).projections.preview.default;
const fileIds=async key=>(await api(`/v1/records/${id(key)}`)).values.filter(v=>v.kind==='file'&&v.attribute_code==='supporting_files').flatMap(v=>v.files.map(f=>f.id));
const finalize=async key=>{await update(id(key),{reviewer:assigned,compliance_review_required:false});await update(id(key),{review_state:'in_review'});await update(id(key),{review_state:'finalized'},200,undefined,reviewer);};
await test('composition maps eight exact prerequisite blueprints and creates five local models',async()=>{
 const shared=plan.actions.filter(a=>a.reason_code==='prerequisite_blueprint_match');assert.equal(shared.length,8);assert.equal(plan.actions.filter(a=>a.resource_kind==='blueprint'&&a.action==='create').length,5);
 assert.equal(plan.sample_record_count,13);for(const key of ['assessment-current','assessment-missing','assessment-expired','assessment-product']){assert.equal((await get(id(key))).is_sample,true);assert.equal((await facts(key)).review_state,'draft');}
 assert.equal((await facts('assessment-missing')).evidence_finding,'missing');assert.equal((await facts('assessment-expired')).evidence_finding,'expired');
});
await test('evidence has ordinary safe files; expiry and missing files are distinct activation failures',async()=>{
 const files=await fileIds('cert-current');assert.equal(files.length,1);const metadata=await api(`/files/${files[0]}`);assert.ok(JSON.stringify(metadata).includes('text/plain'));
 await update(id('cert-expired'),{record_state:'active'},422,'transition_conditions_unmet');
 const missing=await create('certificate',{evidence_code:`NO-FILE-${Date.now()}`,name:'Sample missing-file evidence',issuer:'Fictional issuer',evidence_type:'Demonstration',scope_kind:'facility',valid_from:'2026-01-01',valid_until:'2027-12-31'},{supplier:id('alder'),facility:id('south'),requirements:id('req-site')});
 await update(missing.id,{record_state:'active'},422,'transition_conditions_unmet');
 await update(id('cert-current'),{valid_until:'2024-01-01'},422,'record_check_failed');
});
await test('business identities reject normalized duplicates and concurrent facility duplicates',async()=>{
 await create('facility',{facility_code:' com-fac-n ',name:'Duplicate facility'},{supplier:id('alder')},409,'unique_key_conflict');
 await create('requirement',{requirement_code:' com-req-site ',revision_label:'a',name:'Duplicate revision',scope_kind:'facility',expected_evidence_kind:'certificate'},{},409,'unique_key_conflict');
 const raced=await Promise.allSettled([1,2].map(n=>create('facility',{facility_code:'RACE-COM-FAC',name:`Sample race ${n}`},{supplier:id('alder')})));assert.equal(raced.filter(r=>r.status==='fulfilled').length,1);assert.match(raced.find(r=>r.status==='rejected').reason.message,/unique_key_conflict/);
});
await test('scope, supplier, evidence kind, requirement revision and subject types are enforced',async()=>{
 await update(id('assessment-current'),{},422,'record_check_failed',auth,true,[replace('facility',id('south'))]);
 await update(id('assessment-current'),{},422,'record_check_failed',auth,true,[replace('compliance_requirement',id('req-product'))]);
 const alternate=await create('requirement',{requirement_code:`COM-REQ-ALT-${Date.now()}`,revision_label:'A',name:'Other site requirement',scope_kind:'facility',expected_evidence_kind:'certificate'});
 await update(id('assessment-current'),{},422,'record_check_failed',auth,true,[replace('compliance_requirement',alternate.id)]);
 await update(id('declaration'),{},422,'relationship_target_type_mismatch',auth,true,[replace('subject',id('north'))]);
 const other=await create('supplier',{supplier_code:'COM-OTHER',name:'Sample other supplier'});
 await update(id('cert-current'),{},422,'record_check_failed',auth,true,[replace('supplier',other.id)]);
 await update(id('assessment-missing'),{outcome:'compliant'},422,'record_schema_mismatch');
});
await test('membership, conditional transition, precondition and publication permission gates hold',async()=>{
 await update(id('assessment-current'),{reviewer:'user:00000000-0000-4000-8000-000000000099'},422,'attribute_value_schema_mismatch');
 await update(id('assessment-current'),{review_state:'in_review'},428,'status_precondition_required',auth,false);
 await update(id('assessment-current'),{review_state:'in_review'});
 await update(id('assessment-current'),{review_state:'finalized'},422,'transition_conditions_unmet',reviewer);
 await update(id('assessment-current'),{review_state:'draft'});
 const token=await api('/personal-access-tokens','POST',{label:'Compliance restricted reviewer',permissions:['records.read','records.write']},201);
 try{await update(id('cert-current'),{record_state:'active'},403,'status_transition_forbidden',{authorization:`Bearer ${token.secret}`});}finally{await api(`/personal-access-tokens/${token.id??token.token.id}`,'DELETE',undefined,204);}
});
await test('active evidence locks files and content, creates approvals and retains supporting bytes',async()=>{
 await update(id('cert-current'),{record_state:'active'});await update(id('declaration'),{record_state:'active'});
 await update(id('cert-current'),{issuer:'Changed issuer'},409,'record_locked');await api(`/records/${id('cert-current')}`,'DELETE',undefined,409,'record_locked');
 const files=await fileIds('cert-current');await api(`/records/${id('cert-current')}/file-attributes/supporting_files/references`,'PUT',{context_id:null,expected_file_ids:files,file_ids:[]},409,'record_locked');
 const holds=await api(`/v1/records/${id('cert-current')}/retention-holds`);assert.ok(JSON.stringify(holds).includes(files[0]));assert.ok(JSON.stringify(await api(`/v1/records/${id('cert-current')}/approvals`)).includes('digest'));
 await until('activation flags certificate assessment',()=>facts('assessment-current'),v=>v.compliance_review_required===true);
 await until('activation flags declaration assessment',()=>facts('assessment-product'),v=>v.compliance_review_required===true);
});
await test('independent reviewer finalizes current, missing, expired and typed-subject assessments',async()=>{
 await update(id('assessment-current'),{reviewer:assigned,compliance_review_required:false});await update(id('assessment-current'),{review_state:'in_review'});
 await update(id('assessment-current'),{review_state:'finalized'},403,'status_separation_of_duties');
 await update(id('assessment-current'),{review_state:'finalized'},200,undefined,reviewer);
 for(const key of ['assessment-missing','assessment-expired','assessment-product'])await finalize(key);
 for(const key of ['assessment-current','assessment-missing','assessment-expired','assessment-product']){assert.equal((await facts(key)).review_state,'finalized');assert.ok(JSON.stringify(await api(`/v1/records/${id(key)}/approvals`)).includes('digest'));}
 await update(id('assessment-current'),{rationale:'Cannot rewrite approved decision'},409,'record_locked');
 await update(id('assessment-current'),{review_state:'draft',rationale:'Cannot edit while unlocking'},409,'record_locked',reviewer);
});
await test('explicit evidence correction voids directly dependent assessment approval',async()=>{
 await update(id('cert-current'),{record_state:'draft',issuer:'Cannot bypass locked evidence'},409,'record_locked');
 await update(id('cert-current'),{record_state:'draft'});
 await until('source correction invalidates assessment',()=>facts('assessment-current'),v=>v.compliance_review_required===true&&v.review_state==='draft');
 assert.ok(JSON.stringify(await api(`/v1/records/${id('assessment-current')}/approvals`)).includes('content_changed'));
 await update(id('assessment-current'),{review_state:'in_review'});await update(id('assessment-current'),{review_state:'finalized'},422,'transition_conditions_unmet',reviewer);await update(id('assessment-current'),{review_state:'draft'});
 await update(id('cert-current'),{record_state:'active'});await until('reactivation flagged',()=>facts('assessment-current'),v=>v.compliance_review_required===true);await finalize('assessment-current');
});
await test('requirement edits and scalar history restore drive bounded direct re-review',async()=>{
 await api(`/records/${id('req-site')}/values`,'POST',{values:[scalar('name','Sample revised site requirement')]},201);
 for(const key of ['assessment-current','assessment-missing','assessment-expired'])await until(`changed requirement ${key}`,()=>facts(key),v=>v.compliance_review_required===true&&v.review_state==='draft');
 await finalize('assessment-current');
 const history=await api(`/records/${id('req-site')}/values/history`);const prior=history.find(v=>v.value==='Sample site evidence requirement');assert.ok(prior);
 await api(`/records/${id('req-site')}/values/history/${prior.id}/restore`,'POST',undefined,201);
 await until('restored requirement invalidated',()=>facts('assessment-current'),v=>v.compliance_review_required===true&&v.review_state==='draft');
 const workflow=await api(`/workflows/${mapping('workflows/review-evidence-changes').target_id}`);assert.equal(workflow.enabled_version,1);assert.equal(workflow.compiled_plan.actions.length,3);for(const a of workflow.compiled_plan.actions)assert.equal(a.max_targets,100);
});
await test('stale decisions and wrong as-of evidence findings cannot finalize',async()=>{
 const before=await get(id('assessment-current'));await update(id('assessment-current'),{rationale:'Updated fictional rationale'});
 await api(`/v1/records/${id('assessment-current')}`,'PUT',{expected_updated_at:before.updated_at,values:[scalar('review_state','in_review')]},409,'stale_record');
 await update(id('assessment-current'),{evidence_finding:'expired',outcome:'noncompliant',compliance_review_required:false,review_state:'in_review'});
 await update(id('assessment-current'),{review_state:'finalized'},422,'transition_conditions_unmet',reviewer);
 await update(id('assessment-current'),{review_state:'draft'});await update(id('assessment-current'),{evidence_finding:'current',outcome:'compliant'});await finalize('assessment-current');
});
await test('expiry rules produce actual findings without silently changing decisions',async()=>{
 await api(`/rules/${mapping('rules/certificate-current').target_id}/run-now`,'POST',{dry_run:false,record_id:id('cert-expired'),idempotency_key:`qualification-${Date.now()}`},202);
 await until('expired evidence finding',()=>api(`/rule-findings?record_id=${id('cert-expired')}`),v=>v.some(f=>f.state==='open'));
 await api(`/rules/${mapping('rules/assessment-live-evidence').target_id}/run-now`,'POST',{dry_run:false,record_id:id('assessment-expired'),idempotency_key:`assessment-expiry-${Date.now()}`},202);
 await until('assessment reports live stale evidence',()=>api(`/rule-findings?record_id=${id('assessment-expired')}`),v=>v.some(f=>f.rule_id===mapping('rules/assessment-live-evidence').target_id&&f.state==='open'));
 assert.equal((await facts('assessment-current')).review_state,'finalized');assert.equal((await facts('cert-expired')).record_state,'draft');
});
finish();
