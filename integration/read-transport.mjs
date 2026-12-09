// Test-only, injected authenticated read transport. No credential values or real calls included. Server RLS is mandatory. Not production authorization.
export function createReadTransport({projectUrl,publishableKey,getAccessToken,fetchImpl}){
 const endpoint=typeof projectUrl==="string"?projectUrl.replace(/\/$/,""):"";
 if(!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(endpoint))throw new Error("Invalid test project URL");
 if(typeof publishableKey!=="string"||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(publishableKey)||typeof getAccessToken!=="function"||typeof fetchImpl!=="function")throw new Error("Invalid test configuration");
 const monthly="clinic_id period_month charge_rub collected_rub outstanding_on_month_services_rub material_cost_rub doctor_accrued_rub assistant_accrued_rub contribution_before_overhead_rub planned_count completed_count cancelled_count completed_booked_minutes planned_booked_minutes service_lines service_units";
 const allowed={
  dente71_test_clinic_month:[monthly+" reporting_doctors","clinic_id period_month",2,null],
  dente71_test_doctor_month:[monthly+" doctor_id billed_patients","clinic_id doctor_id period_month",2,null],
  dente65_test_worklist_counts:["clinic_id doctor_id task_count patient_count overdue_count today_count due_soon_count planned_count","clinic_id doctor_id",2,null],
  dente69_test_stock_status:["id clinic_id name unit min_qty remaining_qty unexpired_qty unknown_expiry_qty low_stock","clinic_id",101,"id"],
  dente70_test_order_status:["id clinic_id item_id item_name unit requested_qty stage revision supplier unit_price_rub received_qty missing_qty delivery_status ordered_cost_rub received_cost_rub","clinic_id",101,"id"],
  dente72_test_snapshot_status:["user_id revision updated_at payload_bytes version_count oldest_revision newest_revision history_matches_revision","user_id",2,null]
 };
 const uuid=s=>typeof s==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
 return async function readRows(query){
   try{
    if(!query||!Object.hasOwn(allowed,query.table))throw Error();
    const [columns,filters,limit,sort]=allowed[query.table],f=filters.split(" "),cols=columns.split(" ");
    if(!Array.isArray(query.fields)||query.fields.length!==cols.length||new Set(query.fields).size!==cols.length||!cols.every(k=>query.fields.includes(k))||!query.eq||Object.keys(query.eq).length!==f.length||!f.every(k=>Object.hasOwn(query.eq,k))||query.limit!==limit||query.sort!==sort)throw Error();
    for(const k of f){const v=query.eq[k];if(k==="period_month"?!/^\d{4}-(0[1-9]|1[0-2])-01$/.test(v):!uuid(v))throw Error();}
    const params=[["select",cols.join(",")],...f.map(k=>[k,"eq."+query.eq[k]]),["limit",String(limit)]];
    if(sort)params.push(["order",sort+".asc"]);
    const url=endpoint+"/rest/v1/"+query.table+"?"+params.map(([k,v])=>encodeURIComponent(k)+"="+encodeURIComponent(v)).join("&");
    const token=await getAccessToken();
    if(typeof token!=="string"||token.length>8192||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))throw Error();
    const response=await fetchImpl(url,{method:"GET",headers:{apikey:publishableKey,Authorization:"Bearer "+token,Accept:"application/json"},redirect:"error",cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});
    if(!response||response.ok!==true||response.redirected||response.status!==200||!/^application\/json(?:\s*;|$)/i.test(response.headers?.get("content-type")||""))throw Error();
    const advertised=response.headers?.get("content-length");if(advertised&&Number(advertised)>2097152)throw Error();
    const raw=await response.text();if(typeof raw!=="string"||raw.length>2097152)throw Error();
    const data=JSON.parse(raw);
    if(!Array.isArray(data)||data.length>limit)throw Error();
    return data;
   }catch{throw new Error("Unable to read test data");}
 };
}
