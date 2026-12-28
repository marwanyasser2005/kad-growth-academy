// The figures of a 90-day pilot and of the six-month scorecard. Pure functions: the server feeds them, tests check them
// with known numbers, and the pages show numerator, denominator, target and what is missing beside every result.
export const PILOT_TARGETS={start:90,complete:85,accepted:75,review:80,satisfaction:4,sustained:70,improvement:10,maintain:90,samples:10};
export const PLACES=[["executive",1],["head",3],["pm",2],["lead",4],["core",4],["support",2]];
export const PHASES=[{id:"baseline",from:1,to:14},{id:"learn",from:15,to:30},{id:"apply",from:31,to:60},{id:"compare",from:61,to:90}];
const DAY=86400000,at=d=>Date.parse(String(d).length===10?`${d}T00:00:00Z`:d);
export const dayOf=(start,today)=>Math.floor((at(today)-at(start))/DAY)+1;
export const phaseOf=day=>day<1?"before":PHASES.find(p=>day<=p.to)?.id||"after";
const rate=(n,d)=>d?Math.round(n/d*1000)/10:null;
// status: "met", "open" (measured, below the target) or "none" (nothing to measure yet). No data is never shown as zero.
const metric=(id,done,total,target,extra={})=>{const percent=rate(done,total);return {id,done,total,percent,target,status:percent===null?"none":percent>=target?"met":"open",...extra};};
export function pilotReport({cohort,members,activity=[],finished=[],evidence=[],followups=[],answers=[],samples=[],today}){
  const t={...PILOT_TARGETS,...cohort.targets},inside=members.filter(m=>!m.left),ids=new Set(inside.map(m=>m.id)),units=cohort.units,since=cohort.start,mine=x=>ids.has(x.user)&&String(x.at||since).slice(0,10)>=since,people=list=>new Set(list.map(x=>x.user)).size;
  // Each person counts once, however often somebody practised.
  const matches=(unit,ref)=>unit===ref||(unit.startsWith("*")&&ref.endsWith(unit.slice(1))),pilotWork=x=>units.some(u=>matches(u,x.ref));
  const started=people([...activity,...finished].filter(x=>mine(x)&&pilotWork(x))),complete=inside.filter(m=>units.every(u=>finished.some(f=>f.user===m.id&&mine(f)&&matches(u,f.ref)))).length;
  const work=evidence.filter(e=>ids.has(e.user)&&e.shared&&e.submitted.slice(0,10)>=since),accepted=people(work.filter(e=>e.decision==="acknowledged"));
  // A piece is due for the seven-day rule once it was reviewed or is older than seven days.
  const old=e=>at(today)-at(e.submitted)>7*DAY,eligible=work.filter(e=>e.reviewedAt||old(e)),quick=eligible.filter(e=>e.reviewedAt&&at(e.reviewedAt)-at(e.submitted)<=7*DAY),late=work.filter(e=>!e.reviewedAt&&old(e)).length;
  const scores=answers.filter(a=>ids.has(a.user)&&a.score),mean=scores.length?Math.round(scores.reduce((s,a)=>s+a.score,0)/scores.length*10)/10:null;
  // Day 60: one result per person. A person without any opportunity leaves the denominator and is shown beside it.
  const due=new Map();for(const f of followups)if(ids.has(f.user)&&f.day===60&&f.due<=today)due.set(f.user,[...(due.get(f.user)||[]),f.status]);
  const state=[...due.values()].map(list=>list.includes("used")?"used":list.includes("not_used")?"not_used":list.every(s=>s==="no_opportunity")?"none":"open"),used=state.filter(s=>s==="used").length,none=state.filter(s=>s==="none").length,answered=state.filter(s=>s!=="open").length;
  const quality=phase=>{const list=samples.filter(s=>s.phase===phase),fair=list.filter(s=>s.comparable);return {all:list.length,comparable:fair.length,complete:fair.filter(s=>s.complete).length,percent:rate(fair.filter(s=>s.complete).length,fair.length),reopened:rate(fair.filter(s=>s.reopened).length,fair.length)};},before=quality("before"),after=quality("after"),enough=before.comparable>=t.samples&&after.comparable>=t.samples;
  const metrics=[metric("start",started,inside.length,t.start),metric("complete",complete,inside.length,t.complete),metric("accepted",accepted,inside.length,t.accepted),metric("review",quick.length,eligible.length,t.review,{late,waiting:work.filter(e=>!e.reviewedAt).length}),
    {id:"satisfaction",value:mean,done:scores.length,total:inside.length,target:t.satisfaction,status:mean===null?"none":mean>=t.satisfaction?"met":"open"},metric("sustained",used,due.size-none,t.sustained,{due:due.size,answered,none})];
  const change=enough?Math.round((after.percent-before.percent)*10)/10:null,better=enough&&(change>=t.improvement||(before.percent>=t.maintain&&after.percent>=t.maintain)),reopen=enough&&after.reopened<=before.reopened,blockers=(cohort.blockers||[]).filter(b=>!b.solved),need=["accepted","review"].map(id=>metrics.find(m=>m.id===id));
  // The rules prepare a decision. They never take it.
  const recommendation=blockers.length?"blocked":!enough||need.some(m=>m.status==="none")?"insufficient":need.every(m=>m.status==="met")&&better&&reopen?"criteria_met":"not_yet";
  const day=dayOf(since,today);return {day,phase:phaseOf(day),enrolled:inside.length,left:members.length-inside.length,metrics,handover:{before,after,enough,change,needed:t.samples,reopenOk:reopen},blockers,recommendation,targets:t};
}
// Outside measures of the quality team. "down" means a relative reduction, "up" percentage points, "count" a number a month.
export const MEASURES=[{id:"qa_repeat",kind:"down",target:20},{id:"rework",kind:"down",target:15},{id:"followup_delay",kind:"down",target:15},{id:"escalation",kind:"down",target:20},{id:"info_complete",kind:"up",target:15},{id:"sessions",kind:"count",target:1}];
export function scorecard(rows){
  return MEASURES.map(m=>{
    const periods=new Map();for(const r of rows.filter(r=>r.measure===m.id)){const p=periods.get(r.period)||{period:r.period,value:0,exposure:0,sources:new Set()};p.value+=r.value;p.exposure+=r.exposure;p.sources.add(r.source);periods.set(r.period,p);}
    const list=[...periods.values()].sort((a,b)=>a.period.localeCompare(b.period)).map(p=>({...p,sources:[...p.sources],rate:p.exposure?p.value/p.exposure:null})),first=list[0],last=list.at(-1);
    if(!list.length)return {...m,points:[],status:"none"};if(m.kind==="count")return {...m,points:list,now:last.value,status:last.value>=m.target?"met":"open"};
    if(list.length<2)return {...m,points:list,base:first.rate,status:"no_comparison"};
    // From a baseline of zero no percentage can be given. The absolute rates stand there instead.
    if(m.kind==="down"&&!first.rate)return {...m,points:list,base:0,now:last.rate,status:"zero_base"};
    const change=m.kind==="down"?Math.round((last.rate-first.rate)/first.rate*1000)/10:Math.round((last.rate-first.rate)*1000)/10;return {...m,points:list,base:first.rate,now:last.rate,change,status:(m.kind==="down"?-change:change)>=m.target?"met":"open"};
  });
}
