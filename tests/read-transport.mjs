import {createReadTransport} from '../integration/read-transport.mjs';
async function verify(make){
 const id="11111111-1111-4111-8111-111111111111";
 let calls=[],token="fixture.session.signature",reply={ok:true,status:200,redirected:false,headers:{get:k=>k==="content-type"?"application/json":null},text:async()=> "[]"};
 const cfg={projectUrl:"https://abcdefghijklmnopqrst.supabase.co",publishableKey:"sb_publishable_fixture",getAccessToken:async()=>token,fetchImpl:async(url,options)=>{calls.push({url,options});return reply}};
 const q={table:"dente72_test_snapshot_status",fields:["user_id","revision","updated_at","payload_bytes","version_count","oldest_revision","newest_revision","history_matches_revision"],eq:{user_id:id},limit:2,sort:null};
 const test=[],ok=(label,value)=>{if(!value)throw Error(label);test.push(label)};
 const reject=async(label,fn)=>{try{await fn()}catch{test.push(label);return}throw Error(label)};
 await reject("Reject arbitrary hostname",()=>make({...cfg,projectUrl:"https://evil.example"}));
 await reject("Reject secret key type",()=>make({...cfg,publishableKey:"sb_secret_fixture"}));
 const read=make(cfg);
 await reject("Reject nonallowlisted resource",()=>read({...q,table:"auth_users"}));
 await reject("Reject added sensitive field",()=>read({...q,fields:[...q.fields,"payload"]}));
 await reject("Reject arbitrary filter",()=>read({...q,eq:{user_id:id,other:"1"}}));
 await reject("Reject unbounded limit",()=>read({...q,limit:10000}));
 ok("Invalid plans do not invoke network",calls.length===0);
 token=null;await reject("No session token prevents request",()=>read(q));ok("No request without token",calls.length===0);
 token="fixture.session.signature";ok("Empty JSON response accepted",Array.isArray(await read(q)));
 let last=calls.at(-1);ok("Only scoped GET with no redirect or cache",last.options.method==="GET"&&last.options.redirect==="error"&&last.options.cache==="no-store"&&last.options.credentials==="omit"&&last.url.includes("user_id=eq."+id)&&last.url.includes("limit=2"));
 ok("Token only in request header",last.options.headers.Authorization==="Bearer "+token&&!last.url.includes(token));
 reply={...reply,status:403,ok:false,text:async()=> "private detail"};await reject("Forbidden rejected",()=>read(q));
 reply={...reply,status:200,ok:true,redirected:true};await reject("Redirect rejected",()=>read(q));
 reply={...reply,redirected:false,headers:{get:k=>k==="content-type"?"text/html":null}};await reject("Non JSON rejected",()=>read(q));
 reply={...reply,headers:{get:k=>k==="content-type"?"application/json":null},text:async()=>"{not json"};await reject("Malformed JSON rejected",()=>read(q));
 reply={...reply,text:async()=>"[{},{},{}]"};await reject("Oversize row count rejected",()=>read(q));
 reply={...reply,text:async()=>"[{\"revision\":1}]"};ok("Valid response passed to scoped reader",(await read(q))[0].revision===1);
 return test;
}
for(const name of await verify(createReadTransport))console.log('PASS: '+name);
