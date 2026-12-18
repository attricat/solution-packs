// Independent synthetic evidence exercises rejection on alternate write paths.
import assert from 'node:assert/strict';
import {host} from './host.mjs';
const {id,api,scalar,get,update,create,test,finish}=await host('attricat.supplier-compliance');
const evidence=await create('certificate',{evidence_code:`PATHS-${Date.now()}`,name:'Sample write-path evidence',issuer:'Fictional issuer',evidence_type:'Path test',scope_kind:'facility',valid_from:'2025-01-01',valid_until:'2025-12-31'},{supplier:id('alder'),facility:id('north'),requirements:id('req-site')});
await test('scalar append cannot bypass ordered evidence dates',async()=>{
 const before=await get(evidence.id);
 await api(`/records/${evidence.id}/values`,'POST',{values:[scalar('valid_until','2024-01-01')]},422,'record_check_failed');
 assert.equal((await get(evidence.id)).updated_at,before.updated_at);
});
await test('history restore revalidates against current evidence dates',async()=>{
 await api(`/records/${evidence.id}/values`,'POST',{values:[scalar('valid_until','2027-12-31')]},201);
 await update(evidence.id,{valid_from:'2026-01-01'});
 const history=await api(`/records/${evidence.id}/values/history`),old=history.find(v=>v.value==='2025-12-31');assert.ok(old);
 const before=await get(evidence.id);
 await api(`/records/${evidence.id}/values/history/${old.id}/restore`,'POST',undefined,422,'record_check_failed');
 assert.equal((await get(evidence.id)).updated_at,before.updated_at);
});
await test('status cannot be cleared, initialized active, or traverse two edges in one save',async()=>{
 await update(evidence.id,{record_state:null},422);
 await update(evidence.id,{record_state:'withdrawn'},422);
 await api(`/v1/records/${evidence.id}`,'PUT',{expected_updated_at:(await get(evidence.id)).updated_at,values:[scalar('record_state','active'),scalar('record_state','withdrawn')]},422);
 assert.equal((await get(evidence.id)).projections.preview.default.record_state,'draft');
 await create('certificate',{evidence_code:`INITIAL-${Date.now()}`,name:'Sample invalid active initialization',issuer:'Fictional issuer',evidence_type:'Path test',scope_kind:'facility',valid_from:'2026-01-01',valid_until:'2027-12-31',record_state:'active'},{supplier:id('alder'),facility:id('north'),requirements:id('req-site')},422);
});
finish();
