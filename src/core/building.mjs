// The building of a learner: six stages from the first look to a habit. Learning raises the lower floors, work the upper
// ones. Every stage names what is counted. Nothing here is an approval, and nobody is compared.
import {catalog} from "./content.mjs";
import {readDraft} from "./drafts.mjs";
import {followUps,unitWork} from "./lead.mjs";
import {academyRecordReady,isDone,myDepartment,state,statuses,teamFacts} from "./store.mjs";
export const STAGES=[
  {id:"foundation",icon:"layers",title:{en:"Foundation",ar:"الأساس"},text:{en:"First look: skills rated or checked",ar:"نظرة أولى: مهارات قُيّمت أو اختُبرت"}},
  {id:"structure",icon:"building",title:{en:"Structure",ar:"الهيكل"},text:{en:"Core knowledge: lessons of your path",ar:"المعرفة الأساسية: دروس مسارك"}},
  {id:"floors",icon:"building-2",title:{en:"Floors",ar:"الأدوار"},text:{en:"Applied: lessons you used at work",ar:"التطبيق: دروس استخدمتها في عملك"}},
  {id:"facade",icon:"frame",title:{en:"Façade",ar:"الواجهة"},text:{en:"Shown: cases and practice with a sound result",ar:"الممارسة الظاهرة: حالات وتدريبات بنتيجة سليمة"}},
  {id:"handover",icon:"key",title:{en:"Handover",ar:"التسليم"},text:{en:"Capstone: one larger piece of own work",ar:"المشروع الختامي: عمل أكبر من صنعك"}},
  {id:"occupancy",icon:"door-open",title:{en:"Occupancy",ar:"الإشغال"},text:{en:"Habit: still in use after 30, 60 and 90 days",ar:"العادة: ما زال مستخدمًا بعد 30 و60 و90 يومًا"}}
];
const GOAL={foundation:5,floors:5,facade:6,handover:2,occupancy:3};
export function buildingStages({followups=[]}={}){
  const all=Object.values(statuses()),dept=myDepartment(),path=[...new Set([...(dept?.technical||[]),...(dept?.digital||[]),...(dept?.ai||[])])].filter(id=>catalog.lessons.some(l=>l.id===id)),core=path.length?path:catalog.tracks.slice(0,2).flatMap(t=>t.lessons);
  const applied=catalog.lessons.filter(l=>(state.unitProgress[l.id]?.application||"").trim().length>=80).length,runs=(id,max)=>(state.simulations[id]?.runs||[]).some(r=>r.points/max>=.75),sound=catalog.simulations.filter(s=>runs(s.id,s.max)).length+catalog.studies.filter(s=>runs(`case:${s.id}`,s.max)).length;
  const units=catalog.lead.flatMap(l=>catalog.units.map(u=>unitWork(l.id,u.id))),capstone=[state.capstone.status==="submitted",catalog.academies.some(academyRecordReady),units.some(w=>w.apply.text.trim().length>=80&&w.rubric.filter(Boolean).length>=3),catalog.studies.some(s=>s.flagship&&readDraft(`case:${s.id}`).done)].filter(Boolean).length;
  const habit=units.flatMap(followUps).filter(f=>f.state==="done").length+followups.filter(f=>f.status==="used").length;
  const done={foundation:all.filter(s=>s.self||s.verified||s.passed).length,structure:core.filter(isDone).length,floors:applied,facade:sound,handover:capstone,occupancy:habit},total={...GOAL,structure:core.length};
  return STAGES.map(s=>({...s,done:Math.min(done[s.id],total[s.id]),total:total[s.id],percent:total[s.id]?Math.min(100,Math.round(done[s.id]/total[s.id]*100)):0,complete:done[s.id]>=total[s.id]}));
}
// Verified by somebody else. Only Team mode can say this.
export const verifiedCount=()=>new Set(teamFacts.records.map(r=>r.skill)).size;
