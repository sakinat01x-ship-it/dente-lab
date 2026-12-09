import {createScopedReader} from "../integration/scoped-reader.mjs";
import {createReadTransport} from "../integration/read-transport.mjs";
async function combined(createScopedReader,createReadTransport){
 const u="11111111-1111-4111-8111-111111111111",c="22222222-2222-4222-8222-222222222222",period="2026-12-01",member={userId:u,clinicId:c,role:"doctor",active:true,anonymous:false,mode:"clinic"};
 let requests=[],bad=false;
 const mock=async(url,options)=>{
   requests.push({url,method:options.method});
   const q=Object.fromEntries(url.split("?")[1].split("&").map(s=>s.split("=").map(decodeURIComponent)));
   const row=Object.fromEntries(q.select.split(",").map(k=>[k,q[k]?.startsWith("eq.")?q[k].slice(3):1]));
   if(bad)row.clinic_id="33333333-3333-4333-8333-333333333333";
   return {ok:true,status:200,redirected:false,headers:{get:k=>k==="content-type"?"application/json":null},text:async()=>JSON.stringify([row])};
 };
 const transport=createReadTransport({projectUrl:"https://abcdefghijklmnopqrst.supabase.co",publishableKey:"sb_publishable_fixture",getAccessToken:async()=>"fixture.session.signature",fetchImpl:mock});
 const reader=createScopedReader(transport),passed=[];
 const assert=(name,ok)=>{if(!ok)throw Error(name);passed.push(name)};
 reader.setContext(member);
 for(const [kind,t] of [["analytics","dente71_test_doctor_month"],["worklist","dente65_test_worklist_counts"],["stock","dente69_test_stock_status"],["snapshot","dente72_test_snapshot_status"]]){
   const r=await reader.load(kind,period);assert(kind+" composite contract",r.state==="ready"&&requests.at(-1).url.includes("/"+t+"?"));
 }
 reader.setContext({...member,role:"owner"});
 for(const [kind,t] of [["analytics","dente71_test_clinic_month"],["procurement","dente70_test_order_status"]]){
   const r=await reader.load(kind,period);assert(kind+" owner composite contract",r.state==="ready"&&requests.at(-1).url.includes("/"+t+"?"));
 }
 bad=true;assert("Mismatch fails closed through full pipeline",(await reader.load("analytics",period)).state==="error");
 const previous=requests.length;reader.clear();assert("Logout stops further read requests",(await reader.load("stock")).state==="denied"&&requests.length===previous);
 assert("All generated requests use GET",requests.every(r=>r.method==="GET"));
 return passed;
}
for(const name of await combined(createScopedReader,createReadTransport))console.log("PASS: "+name);
