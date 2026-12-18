// Additional read-only security checks against the qualified synthetic dataset.
import assert from 'node:assert/strict';
import {host} from './host.mjs';
const {id,code,api,test,finish}=await host('attricat.supplier-compliance');
const form=await api(`/v1/records/${id('cert-current')}`);
const file=form.values.find(v=>v.kind==='file'&&v.attribute_code==='supporting_files').files[0].id;
await test('write-only actor cannot read records, related labels, search or evidence files',async()=>{
 const token=await api('/personal-access-tokens','POST',{label:'Compliance no-read acceptance',permissions:['records.write']},201),credential={authorization:`Bearer ${token.secret}`};
 try{
  await api(`/v1/records/${id('cert-current')}`,'GET',undefined,403,'forbidden',credential);
  await api(`/files/${file}`,'GET',undefined,403,'forbidden',credential);
  await api(`/files/${file}/download`,'GET',undefined,403,'forbidden',credential);
  await api('/v1/records/labels','POST',{record_ids:[id('alder'),id('north')]},403,'forbidden',credential);
  await api('/v1/records/search','POST',{blueprint:{code:code('assessment')}},403,'forbidden',credential);
 }finally{await api(`/personal-access-tokens/${token.id??token.token.id}`,'DELETE',undefined,204);}
});
await test('ordinary reader sees permitted records but cannot mutate or administer packs',async()=>{
 const token=await api('/personal-access-tokens','POST',{label:'Compliance reader acceptance',permissions:['records.read']},201),credential={authorization:`Bearer ${token.secret}`};
 try{
  assert.equal((await api(`/v1/records/${id('assessment-current')}`,'GET',undefined,200,undefined,credential)).record.id,id('assessment-current'));
  await api(`/v1/records/${id('assessment-current')}`,'PUT',{values:[]},403,'forbidden',credential);
  await api('/solution-packs/applications','GET',undefined,403,'forbidden',credential);
 }finally{await api(`/personal-access-tokens/${token.id??token.token.id}`,'DELETE',undefined,204);}
});
finish();
