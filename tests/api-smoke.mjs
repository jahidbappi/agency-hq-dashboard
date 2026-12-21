import assert from 'node:assert/strict';
const origin='http://localhost:3000';
const headers={'Content-Type':'application/json','Origin':origin,'oai-authenticated-user-id':'local-test-'+crypto.randomUUID()};
async function request(body){const r=await fetch(origin+'/api/workspace',{headers,method:body?'POST':'GET',...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()}}
const first=await request();assert.equal(first.status,200,JSON.stringify(first.data));const revision=first.data.state.revision;
const entry={id:'',kind:'opportunity',title:'LOCAL TEST ONLY',client:'Test client',platform:'Direct',value:1250,stage:'Qualified',notes:'Disposable local test fixture',url:'https://example.com',date:'2026-09-05',created:''};
const saved=await request({action:'save',revision,entry});assert.equal(saved.status,200,JSON.stringify(saved.data));assert.equal(saved.data.state.revision,revision+1);assert.equal(saved.data.state.entries.at(-1).title,entry.title);
const stale=await request({action:'goal',revision,target:800,start:'2026-09-05'});assert.equal(stale.status,409);
const invalid=await request({action:'save',revision:revision+1,entry:{...entry,url:'javascript:alert(1)'}});assert.equal(invalid.status,400);
const read=await request();assert.equal(read.data.state.revision,revision+1);assert.equal(read.data.state.target,50000);
const exportResult=await fetch(origin+'/api/workspace?export=1',{headers});const backup=await exportResult.json();assert.equal(backup.format,'magic-mirror-backup-v1');assert.equal(backup.state.revision,revision+1);
const csrf=await fetch(origin+'/api/workspace',{method:'POST',headers:{...headers,Origin:'https://untrusted.example'},body:JSON.stringify({action:'goal',revision:revision+1,target:1,start:'2026-09-05'})});assert.equal(csrf.status,403);
console.log('PASS: durable save/read, revision conflicts, invalid link rejection, backup export, and cross-origin write rejection.');
