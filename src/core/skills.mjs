// Skill levels. A verified level comes only from a manager, reviewed work or a confirmed certificate.
// Tests, practice and a person's own rating are shown beside it and never turned into it.
export const SCALE=[
  {level:1,title:{en:"Awareness",ar:"إلمام"},text:{en:"Knows the idea and can recognize it",ar:"يعرف الفكرة ويستطيع التعرف عليها"}},
  {level:2,title:{en:"Basic",ar:"أساسي"},text:{en:"Applies it with guidance",ar:"يطبقها مع توجيه"}},
  {level:3,title:{en:"Working",ar:"ممارس"},text:{en:"Applies it alone in usual situations",ar:"يطبقها بمفرده في المواقف المعتادة"}},
  {level:4,title:{en:"Advanced",ar:"متقدم"},text:{en:"Handles difficult cases and helps others",ar:"يتعامل مع الحالات الصعبة ويساعد الآخرين"}},
  {level:5,title:{en:"Expert",ar:"خبير"},text:{en:"Shapes how the organization does it",ar:"يشكل طريقة المؤسسة في تطبيقها"}}
];
const BY_RANK={
  core:[1,2,3,4,4,4,4,4],people:[1,2,3,3,4,4,4,4],digital:[1,2,2,3,3,3,3,3],prompting:[1,1,2,2,3,3,2,2],
  leading:[0,0,1,2,3,4,4,4],strategy:[0,0,0,1,2,3,4,5]
};
const EVERYONE={people:["communication","listening","collaboration","self-management"],digital:["security","ai-literacy","responsible-ai","digital-collaboration"],prompting:["prompting"],leading:["leading-people","coaching"],strategy:["strategy-change"]};
export const SKILL_BANDS=EVERYONE;
// Proposed targets by career stage. "company" holds targets that an administrator approved.
export function skillTargets({department=null,rank=0,company=null}={}){
  const targets={},put=(id,level,basis)=>{if(level>0&&(!targets[id]||targets[id].level<level||basis==="company"))targets[id]={level,basis};};
  if(rank){
    for(const id of department?.skills||[])put(id,BY_RANK.core[rank-1],"proposed");
    for(const [band,ids] of Object.entries(EVERYONE))for(const id of ids)put(id,BY_RANK[band][rank-1],"proposed");
  }
  for(const [id,level] of Object.entries(company||{}))if(Number.isInteger(level)&&level>=0&&level<=5){if(level)targets[id]={level,basis:"company"};else delete targets[id];}
  return targets;
}
const YEAR=365*86400000;
export function skillStatus({skill,lessons,progress={},target=null,self=null,records=[],practice=0,pass=80,now=Date.now()}){
  const own=lessons.filter(l=>l.skills.includes(skill)),passed=own.filter(l=>(progress[l.id]?.bestScore||0)>=(l.pass||pass));
  const share=own.length?passed.length/own.length:0;
  const verified=[...records].filter(r=>r.skill===skill&&r.level).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at))[0]||null;
  // How much the tests show. It stops at 3, because a test cannot show advanced practice.
  const knowledge=share>=.9?3:share>=.5?2:passed.length?1:0;
  const sources=[verified&&"verified",passed.length&&"knowledge",practice>0&&"practice",self&&"self"].filter(Boolean);
  const confidence=verified?(now-Date.parse(verified.at)<YEAR?"high":"medium"):passed.length&&practice?"low":"none";
  // For planning only: the best signal available when nobody has verified the skill yet.
  const working=verified?.level??(self?Math.min(self.level,Math.max(self.level-1,knowledge,1)):knowledge);
  return {skill,target:target?.level||0,basis:target?.basis||null,verified,self,knowledge,practice,passed:passed.length,total:own.length,confidence,sources,working,gap:Math.max(0,(target?.level||0)-working),estimated:!verified};
}
// What people want to do more of. Each interest names the skills that belong to it.
export const INTERESTS=[
  {id:"depth",title:{en:"Go deeper in my discipline",ar:"التعمق في تخصصي"},skills:["design-process","coordination","quality","site-support"]},
  {id:"lead",title:{en:"Lead people",ar:"قيادة الناس"},skills:["leading-people","coaching","collaboration"]},
  {id:"projects",title:{en:"Run projects",ar:"إدارة المشروعات"},skills:["planning-control","risk-change"]},
  {id:"clients",title:{en:"Work with clients",ar:"العمل مع العملاء"},skills:["client-service","negotiation","presenting"]},
  {id:"digital",title:{en:"Digital tools and automation",ar:"الأدوات الرقمية والأتمتة"},skills:["automation","spreadsheets","digital-engineering"]},
  {id:"ai",title:{en:"Work with AI",ar:"العمل بالذكاء الاصطناعي"},skills:["prompting","ai-engineering","ai-literacy"]},
  {id:"teach",title:{en:"Teach and mentor",ar:"التعليم والإرشاد"},skills:["coaching","presenting"]},
  {id:"improve",title:{en:"Improve how we work",ar:"تحسين طريقة عملنا"},skills:["process-improvement","innovation","transformation"]}
];
