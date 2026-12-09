// Portable source/fixture smoke tests only; does not execute browser UI or prove authorization.
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
function smoke(html) {
 const out=[]; const check=(name,ok)=>out.push({name,ok:!!ok});
 const match=html.match(/const rows=(\[[^\r\n]*\]);/);
 check("Synthetic fixture present",!!match);
 if(!match)return out;
 const rows=JSON.parse(match[1]);
 const fields=["charged","collected","doctorPay","assistantPay","materials","completed","planned","cancelled","minutes"];
 check("Nonnegative finite fixture values",rows.every(r=>fields.every(k=>Number.isFinite(r[k])&&r[k]>=0)));
 const sum=(m,d,k)=>rows.filter(r=>r.month===m&&(!d||r.doctor===d)).reduce((acc,r)=>acc+r[k],0);
 check("December clinic charges",sum("2026-12","","charged")===80000);
 check("December clinic cash receipts",sum("2026-12","","collected")===73000);
 check("Doctor-level filter",sum("2026-12","Врач А","doctorPay")===17500);
 check("Empty period",sum("2026-11","Врач Б","charged")===0);
 check("Pre-overhead contribution",sum("2026-12","","charged")-sum("2026-12","","doctorPay")-sum("2026-12","","assistantPay")-sum("2026-12","","materials")===33000);
 check("Viewport metadata",/<meta name="viewport"/.test(html));
 check("Demo disclosure",html.includes("Все показатели вымышленные"));
 check("No obvious network/storage APIs or external script",!/\b(?:fetch|XMLHttpRequest|localStorage|sessionStorage|indexedDB|WebSocket|sendBeacon)\s*[(.]|<script\s+[^>]*src\s*=/i.test(html));
 check("No credential inputs",!/<input[^>]*type=["']?password/i.test(html));
 return out;
}
const html=readFileSync(fileURLToPath(new URL("../analytics-demo.html",import.meta.url)),"utf8");
const results=smoke(html);
for(const r of results) console.log((r.ok?"PASS":"FAIL")+": "+r.name);
if(results.some(r=>!r.ok)) process.exitCode=1;
