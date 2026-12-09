// Portable integration helper. Synthetic test usage only. This is not authorization.
// Caller supplies a read-only transport bound to an authenticated session and existing server policies.
// Caller MUST clear rendered data on context change, ignore stale results, and validate domain values before display.
// No network, credentials, persistent storage, mutation, or live deployment in this module.
export function createScopedReader(readRows) {
  if(typeof readRows!=="function") throw new TypeError("Reader required");
  const uuid=v=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
  const monthly=["period_month","charge_rub","collected_rub","outstanding_on_month_services_rub","material_cost_rub","doctor_accrued_rub","assistant_accrued_rub","contribution_before_overhead_rub","planned_count","completed_count","cancelled_count","completed_booked_minutes","planned_booked_minutes","service_lines","service_units"];
  let context=null,epoch=0,serial=0;
  const latest=new Map();
  function setContext(c) {
    epoch++;latest.clear();context=null;
    if(c&&c.active===true&&c.anonymous===false&&uuid(c.userId)&&uuid(c.clinicId)&&["owner","doctor","assistant","admin","head_nurse","chief_doctor"].includes(c.role)&&["doctor","clinic"].includes(c.mode)){
      context=Object.freeze({userId:c.userId,clinicId:c.clinicId,role:c.role,mode:c.mode});
    }
  }
  function plan(kind,period,c) {
    let table,fields,filter;
    if(kind==="analytics"){
      if(typeof period!=="string"||!/^\d{4}-(0[1-9]|1[0-2])-01$/.test(period))return null;
      if(c.role==="owner"){table="dente71_test_clinic_month";fields=["clinic_id",...monthly,"reporting_doctors"];filter={clinic_id:c.clinicId,period_month:period}}
      else if(c.role==="doctor"){table="dente71_test_doctor_month";fields=["clinic_id","doctor_id",...monthly,"billed_patients"];filter={clinic_id:c.clinicId,doctor_id:c.userId,period_month:period}}
    }else if(kind==="worklist"&&c.role==="doctor"){
      table="dente65_test_worklist_counts";fields=["clinic_id","doctor_id","task_count","patient_count","overdue_count","today_count","due_soon_count","planned_count"];filter={clinic_id:c.clinicId,doctor_id:c.userId};
    }else if(kind==="stock"&&["owner","doctor","head_nurse"].includes(c.role)){
      table="dente69_test_stock_status";fields=["id","clinic_id","name","unit","min_qty","remaining_qty","unexpired_qty","unknown_expiry_qty","low_stock"];filter={clinic_id:c.clinicId};
    }else if(kind==="procurement"&&(["owner","head_nurse"].includes(c.role)||(c.role==="doctor"&&c.mode==="doctor"))){
      table="dente70_test_order_status";fields=["id","clinic_id","item_id","item_name","unit","requested_qty","stage","revision","supplier","unit_price_rub","received_qty","missing_qty","delivery_status","ordered_cost_rub","received_cost_rub"];filter={clinic_id:c.clinicId};
    }else if(kind==="snapshot"){
      table="dente72_test_snapshot_status";fields=["user_id","revision","updated_at","payload_bytes","version_count","oldest_revision","newest_revision","history_matches_revision"];filter={user_id:c.userId};
    }
    if(!table)return null;
    const many=kind==="stock"||kind==="procurement";
    return {table,fields,filter,limit:many?101:2,sort:many?"id":null,many};
  }
  async function load(kind,period) {
    const e=epoch,n=++serial;
    latest.set(kind,n);
    const stale=()=>e!==epoch||latest.get(kind)!==n;
    if(!context)return {state:"denied"};
    const p=plan(kind,period,context);
    if(!p)return {state:"denied"};
    try{
      const data=await readRows(Object.freeze({table:p.table,fields:Object.freeze([...p.fields]),eq:Object.freeze({...p.filter}),limit:p.limit,sort:p.sort}));
      if(stale())return {state:"stale"};
      if(!Array.isArray(data)||data.length>p.limit||(!p.many&&data.length>1))return {state:"error"};
      const out=[];
      for(const row of data){
        if(!row||typeof row!=="object"||Array.isArray(row)||!Object.entries(p.filter).every(([k,v])=>row[k]===v)||!p.fields.every(k=>Object.hasOwn(row,k)))return {state:"error"};
        const clean={};
        for(const k of p.fields){
          if(["clinic_id","doctor_id","user_id"].includes(k))continue;
          const val=row[k];
          if(val!==null&&!(["string","number","boolean"].includes(typeof val))||typeof val==="number"&&!Number.isFinite(val))return {state:"error"};
          clean[k]=val;
        }
        out.push(clean);
      }
      if(out.length===0)return {state:"empty",rows:[]};
      return {state:"ready",rows:out.slice(0,100),truncated:out.length>100};
    }catch{ return {state:stale()?"stale":"error"};}
  }
  return Object.freeze({setContext,clear:()=>setContext(null),load});
}
