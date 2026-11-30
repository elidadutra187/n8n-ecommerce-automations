const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {transform}=require('../src/transform.cjs'),manifest=require('../examples/manifest.json');
const clone=x=>JSON.parse(JSON.stringify(x));
for(const entry of manifest){
 test(entry.kind+' exported graph executes its fixture without external effects',()=>{
  const w=JSON.parse(fs.readFileSync(path.join(__dirname,'..',entry.file)));
  assert.equal(w.active,false);assert.equal(w.settings.saveDataSuccessExecution,'none');
  const names=new Set(w.nodes.map(n=>n.name));
  assert.equal(names.size,3);assert(w.nodes.every(n=>n.type==='n8n-nodes-base.code'||n.type==='n8n-nodes-base.manualTrigger'));
  for(const [from,links] of Object.entries(w.connections)){assert(names.has(from));for(const branch of links.main)for(const to of branch)assert(names.has(to.node));}
  const input=Function(w.nodes[1].parameters.jsCode)();
  const actual=Function('$input',w.nodes[2].parameters.jsCode)({all:()=>input});
  assert.equal(actual[0].json.action,entry.expected_action);assert.equal(actual[0].json.dry_run,true);
  assert.deepEqual(actual.map(i=>i.json),transform([entry.fixture],entry.kind));
  assert.equal(transform([entry.fixture,entry.fixture],entry.kind)[1].action,'skip_duplicate');
  const other=clone(entry.fixture);other.tenant_id='other_demo_store';
  assert.notEqual(transform([entry.fixture,other],entry.kind)[0].idempotency_key,transform([entry.fixture,other],entry.kind)[1].idempotency_key);
 });
}
test('invalid and oversized batches fail before planning',()=>{
 assert.throws(()=>transform([], 'unknown'),/INVALID_BATCH/);
 assert.throws(()=>transform(Array(501).fill({}),'orders'),/INVALID_BATCH/);
 for(const patch of [{tenant_id:''},{event_id:'a:b'},{version:0},{kind:'erp'},{payload:null}])assert.throws(()=>transform([{...manifest[0].fixture,...patch}],'orders'),/INVALID_EVENT/);
});
test('current opt-out overrides previous consent',()=>{
 for(const kind of ['crm','whatsapp']){const e=clone(manifest.find(x=>x.kind===kind).fixture);e.payload.opt_out=true;assert.equal(transform([e],kind)[0].action,'suppress_contact');}
});
test('old versions cannot overwrite catalog or stock',()=>{
 for(const kind of ['inventory','catalog','marketplace']){const e=clone(manifest.find(x=>x.kind===kind).fixture);e.version=e.payload.saved_version;assert.equal(transform([e],kind)[0].action,'skip_stale');}
});
test('negative and nonfinite metrics and stock fail',()=>{
 let e=clone(manifest.find(x=>x.kind==='inventory').fixture);e.payload.stock=-1;assert.throws(()=>transform([e],'inventory'),/INVALID_STOCK/);
 e=clone(manifest.find(x=>x.kind==='reports').fixture);e.payload.spend=0;assert.equal(transform([e],'reports')[0].roas,null);e.payload.revenue=NaN;assert.throws(()=>transform([e],'reports'),/INVALID_METRICS/);
});
test('errors whitelist codes and never forward raw provider messages',()=>{
 const e=clone(manifest.find(x=>x.kind==='errors').fixture);e.payload.message='PRIVATE_PROVIDER_BODY';assert(!JSON.stringify(transform([e],'errors')).includes(e.payload.message));
});
