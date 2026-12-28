// The figures of a pilot, checked with a group whose results are known by hand. Everybody here is invented.
import test from "node:test";
import assert from "node:assert/strict";
import {MEASURES,PLACES,dayOf,phaseOf,pilotReport,scorecard} from "../src/core/pilot.mjs";
const START="2026-01-01",UNITS=["*.handover","*.delegation"],member=n=>({id:`p${n}`,place:"core",left:false}),group=n=>Array.from({length:n},(_,i)=>member(i+1)),run=more=>pilotReport({cohort:{start:START,units:UNITS},members:group(10),today:"2026-03-15",...more}),of=(r,id)=>r.metrics.find(m=>m.id===id);
const work=(n,unit,at="2026-01-20")=>({user:`p${n}`,ref:`lead:senior.${unit}`,at}),range=n=>Array.from({length:n},(_,i)=>i+1),proof=(n,submitted,reviewedAt,decision="acknowledged",shared=true)=>({user:`p${n}`,shared,submitted,reviewedAt,decision:reviewedAt?decision:null});

test("the example of sixteen people, four phases and their edges",()=>{
  assert.equal(PLACES.reduce((n,[,x])=>n+x,0),16);assert.equal(dayOf(START,START),1);assert.deepEqual([0,1,14,15,30,31,60,61,90,91].map(phaseOf),["before","baseline","baseline","learn","learn","apply","apply","compare","compare","after"]);
});
test("no data is not zero",()=>{const r=run({members:[]});for(const m of r.metrics)assert.equal(m.status,"none",m.id);const s=run({});assert.deepEqual([of(s,"start").percent,of(s,"start").status],[0,"open"]);assert.equal(of(s,"review").percent,null);assert.equal(of(s,"sustained").status,"none");assert.equal(s.recommendation,"insufficient");});
test("people count once, work before the start and other lessons do not count, who left is shown apart",()=>{
  const r=run({members:[...group(10),{...member(11),left:true}],activity:[...range(9).map(n=>work(n,"handover")),work(1,"handover"),work(1,"delegation"),work(10,"handover","2025-12-30"),{user:"p10",ref:"lead-trust",at:"2026-01-20"},work(11,"handover")],finished:[...range(8).flatMap(n=>[work(n,"handover"),work(n,"delegation")]),work(9,"handover"),work(11,"handover"),work(11,"delegation")]});
  assert.deepEqual([of(r,"start").done,of(r,"start").total,of(r,"start").percent,of(r,"start").status],[9,10,90,"met"]);assert.deepEqual([of(r,"complete").done,of(r,"complete").percent,of(r,"complete").status],[8,80,"open"]);assert.deepEqual([r.enrolled,r.left],[10,1]);
});
test("accepted evidence and the seven days: the edge counts, private drafts never do, late ones are named",()=>{
  const r=run({today:"2026-03-01",evidence:[proof(1,"2026-02-01T10:00:00Z","2026-02-08T10:00:00Z"),proof(2,"2026-02-01T10:00:00Z","2026-02-08T10:00:01Z"),proof(3,"2026-02-01T10:00:00Z",null),proof(4,"2026-02-26T10:00:00Z",null),proof(5,"2026-02-26T10:00:00Z","2026-02-27T10:00:00Z","revise"),proof(6,"2026-02-01T10:00:00Z","2026-02-02T10:00:00Z","acknowledged",false),proof(1,"2026-02-10T10:00:00Z","2026-02-11T10:00:00Z")]});
  assert.deepEqual([of(r,"accepted").done,of(r,"accepted").total],[2,10],"person 1 counts once");const m=of(r,"review");assert.deepEqual([m.done,m.total,m.late,m.waiting],[3,5,1,2],"a young open piece is not due yet");
});
test("day 60: people, not answers; no opportunity leaves the count and stays visible",()=>{
  const f=(n,status,due="2026-03-10",day=60)=>({user:`p${n}`,day,due,status}),r=run({followups:[f(1,"used"),f(1,"not_used"),f(2,"used"),f(3,"not_used"),f(4,"no_opportunity"),f(5,"open"),f(6,"used","2026-04-01"),f(7,"used","2026-03-10",30)]}),m=of(r,"sustained");
  assert.deepEqual([m.done,m.total,m.due,m.answered,m.none],[2,4,5,4,1]);assert.equal(m.percent,50);
});
test("satisfaction shows how many answered",()=>{const m=of(run({answers:[{user:"p1",score:5},{user:"p2",score:4},{user:"p3",score:3},{user:"stranger",score:1}]}),"satisfaction");assert.deepEqual([m.value,m.done,m.total,m.status],[4,3,10,"met"]);});
const samples=(phase,n,complete,reopened=0,comparable=true)=>range(n).map(i=>({phase,complete:i<=complete,reopened:i<=reopened,comparable}));
const strong={evidence:range(8).map(n=>proof(n,"2026-02-01T10:00:00Z","2026-02-03T10:00:00Z")),today:"2026-03-20"};
test("the rules prepare the decision to expand and stay careful",()=>{
  assert.equal(run({...strong,samples:[...samples("before",10,5),...samples("after",9,9)]}).recommendation,"insufficient","nine samples are too few");assert.equal(run({...strong,samples:[...samples("before",10,5),...samples("after",9,9),...samples("after",5,5,0,false)]}).recommendation,"insufficient","work that cannot be compared does not help");
  const good=run({...strong,samples:[...samples("before",10,5,1),...samples("after",10,6,1)]});assert.equal(good.handover.change,10);assert.equal(good.recommendation,"criteria_met");assert.equal(run({...strong,samples:[...samples("before",20,10),...samples("after",20,11)]}).recommendation,"not_yet","five points are not ten");
  assert.equal(run({...strong,samples:[...samples("before",10,9),...samples("after",10,9)]}).recommendation,"criteria_met","kept at ninety");assert.equal(run({...strong,samples:[...samples("before",10,5),...samples("after",10,9,2)]}).recommendation,"not_yet","more work came back");
  assert.equal(run({...strong,cohort:{start:START,units:UNITS,blockers:[{text:"Backup could not be restored",solved:false}]},samples:[...samples("before",10,5),...samples("after",10,9)]}).recommendation,"blocked");
});
test("six months: relative changes, points, no comparison, and a baseline of zero",()=>{
  const row=(measure,period,value,exposure,source="QA log")=>({measure,period,value,exposure,source}),s=scorecard([row("qa_repeat","2026-01",20,100),row("qa_repeat","2026-06",8,50),row("rework","2026-01",0,40),row("rework","2026-06",2,40),row("info_complete","2026-01",60,100),row("info_complete","2026-06",74,100),row("escalation","2026-01",5,10),row("sessions","2026-06",1,1)]),of=id=>s.find(m=>m.id===id);
  assert.deepEqual([of("qa_repeat").change,of("qa_repeat").status],[-20,"met"],"compared by exposure, 20% to 16%");assert.equal(of("rework").status,"zero_base");assert(!("change" in of("rework")));assert.deepEqual([of("info_complete").change,of("info_complete").status],[14,"open"]);assert.equal(of("escalation").status,"no_comparison");assert.equal(of("followup_delay").status,"none");assert.equal(of("sessions").status,"met");assert.equal(MEASURES.length,6);
});
