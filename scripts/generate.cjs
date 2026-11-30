const fs=require('node:fs');
const path=require('node:path');
const {transform}=require('../src/transform.cjs');
const fixtures={
 orders:{order_id:'order_demo_01',status:'paid'},
 whatsapp:{contact_id:'contact_demo_01',consent:true,opt_out:false},
 inventory:{sku:'SKU_DEMO_01',saved_version:1,stock:3,threshold:5},
 crm:{contact_id:'contact_demo_02',consent:true,opt_out:false},
 catalog:{sku:'SKU_DEMO_01',saved_version:1,status:'active'},
 erp:{order_id:'order_demo_01',items:[{sku:'SKU_DEMO_01',quantity:2}]},
 marketplace:{sku:'SKU_DEMO_01',saved_version:1,status:'archived'},
 seo:{sku:'SKU_DEMO_01',title:'Caderno Aurora - exemplo ficticio'},
 support:{case_id:'case_demo_01',category:'installation'},
 reports:{revenue:1200,spend:300,orders:10},
 errors:{operation_id:'operation_demo_01',code:'TIMEOUT'}
};
const filenames={whatsapp:'whatsapp-order-alert',inventory:'low-stock-review'};
const manifest=[];
for(const [kind,payload] of Object.entries(fixtures)){
 const fixture={tenant_id:'store_demo_01',event_id:'event_demo_01',kind,version:2,payload};
 const name=filenames[kind]||kind+'-review';
 const jsCode=`const transform = ${transform.toString()};\nreturn transform($input.all().map(item => item.json), ${JSON.stringify(kind)}).map(json => ({json}));`;
 const nodes=[
  {parameters:{},id:'manual',name:'Manual Trigger',type:'n8n-nodes-base.manualTrigger',typeVersion:1,position:[0,0]},
  {parameters:{jsCode:`return [{json:${JSON.stringify(fixture)}}];`},id:'fixture',name:'Fictional event',type:'n8n-nodes-base.code',typeVersion:2,position:[240,0]},
  {parameters:{mode:'runOnceForAllItems',jsCode},id:'plan',name:'Validate and plan',type:'n8n-nodes-base.code',typeVersion:2,position:[480,0]}
 ];
 const workflow={name:`${kind} - offline review contract`,nodes,connections:{'Manual Trigger':{main:[[{node:'Fictional event',type:'main',index:0}]]},'Fictional event':{main:[[{node:'Validate and plan',type:'main',index:0}]]}},active:false,settings:{executionOrder:'v1',saveDataSuccessExecution:'none',saveDataErrorExecution:'none',saveManualExecutions:false}};
 fs.writeFileSync(path.join(__dirname,'../workflows',name+'.json'),JSON.stringify(workflow,null,2)+'\n');
 manifest.push({kind,file:'workflows/'+name+'.json',fixture,expected_action:transform([fixture],kind)[0].action});
}
fs.writeFileSync(path.join(__dirname,'../examples/manifest.json'),JSON.stringify(manifest,null,2)+'\n');
