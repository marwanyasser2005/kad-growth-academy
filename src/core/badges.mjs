// Recognition for finished learning. Every badge has a plain rule and shows how far someone is.
// None of them is compared with colleagues, and none is an external qualification.
export const BADGES=[
  {id:"ai-essentials",icon:"brain-circuit",title:{en:"AI Essentials Completed",ar:"إتمام أساسيات الذكاء الاصطناعي"},rule:{en:"Complete the required AI essentials modules and pass the final test.",ar:"أكمل الوحدات المطلوبة في أساسيات الذكاء الاصطناعي واجتز الاختبار النهائي."},steps:f=>[f.requiredDone("ai"),f.requiredTotal("ai"),f.final("ai")]},
  {id:"digital-foundations",icon:"monitor",title:{en:"Digital Productivity Foundations",ar:"أساسيات الإنتاجية الرقمية"},rule:{en:"Complete the modules Foundations and Productivity of the course Digital transformation.",ar:"أكمل وحدتي الأساسيات والإنتاجية في كورس التحول الرقمي."},steps:f=>[f.done("digital",["foundations","productivity"]),f.total("digital",["foundations","productivity"])]},
  {id:"communicator",icon:"messages-square",title:{en:"Effective Communicator",ar:"متواصل فعّال"},rule:{en:"Complete the module Communicate clearly and handle three communication simulations well.",ar:"أكمل وحدة التواصل بوضوح وتعامل جيدًا مع ثلاث محاكاة تواصل."},steps:f=>[f.done("soft",["communicate"])+Math.min(3,f.sims("communication")),f.total("soft",["communicate"])+3]},
  {id:"problem-solver",icon:"search-check",title:{en:"Problem Solver",ar:"حلّال المشكلات"},rule:{en:"Complete the module Think and decide and three simulations with a strong result.",ar:"أكمل وحدة التفكير واتخاذ القرار وثلاث محاكاة بنتيجة قوية."},steps:f=>[f.done("soft",["thinking"])+Math.min(3,f.sims("")),f.total("soft",["thinking"])+3]},
  {id:"contributor",icon:"notebook-pen",title:{en:"Knowledge Contributor",ar:"مساهم في المعرفة"},rule:{en:"Have an article published in the knowledge hub (Team mode).",ar:"انشر مقالًا في مركز المعرفة (وضع الفريق)."},steps:f=>[Math.min(1,f.articles),1]},
  {id:"practice",icon:"clipboard-check",title:{en:"Proven at Work",ar:"أثبته في العمل"},rule:{en:"Have three pieces of evidence acknowledged by a reviewer (Team mode).",ar:"احصل على إقرار مراجع بثلاثة أدلة من عملك (وضع الفريق)."},steps:f=>[Math.min(3,f.evidence),3]},
  {id:"mentor",icon:"handshake",title:{en:"Mentor",ar:"مرشد"},rule:{en:"Hold three mentoring meetings as a mentor, with notes (Team mode).",ar:"اعقد ثلاثة لقاءات إرشاد كمرشد مع تدوين ملاحظات (وضع الفريق)."},steps:f=>[Math.min(3,f.mentoring),3]},
  {id:"learner",icon:"calendar-check",title:{en:"Continuous Learner",ar:"متعلم مستمر"},rule:{en:"Learn in eight different weeks. They do not have to follow each other.",ar:"تعلّم في ثمانية أسابيع مختلفة، وليس شرطًا أن تكون متتالية."},steps:f=>[Math.min(8,f.weeks),8]},
  {id:"leadership",icon:"flag",title:{en:"Leadership Foundations",ar:"أساسيات القيادة"},rule:{en:"Complete the modules Lead yourself and Lead people.",ar:"أكمل وحدتي قيادة الذات وقيادة الناس."},steps:f=>[f.done("lead",["self","people"]),f.total("lead",["self","people"])]},
  {id:"explorer",icon:"compass",title:{en:"Digital Transformation Explorer",ar:"مستكشف التحول الرقمي"},rule:{en:"Complete at least one lesson in every module of the course Digital transformation.",ar:"أكمل درسًا واحدًا على الأقل في كل وحدة من كورس التحول الرقمي."},steps:f=>[f.touched("digital"),f.modules("digital")]}
];
export function badgeFacts({catalog,isDone,simulations={},activity={},finals=()=>false,articles=0,evidence=0,mentoring=0,simMax=id=>catalog.simulations.find(s=>s.id===id)?.max||1}){
  const find=id=>catalog.academies.find(a=>a.id===id),pick=(id,names)=>(find(id)?.modules||[]).filter(m=>!names||names.includes(m.id)).flatMap(m=>m.lessons);
  const required=id=>(find(id)?.modules||[]).filter(m=>m.id!=="advanced").flatMap(m=>m.lessons);
  const weeks=new Set(Object.entries(activity).filter(([,d])=>d.minutes>0).map(([day])=>{const d=new Date(`${day}T12:00:00Z`);d.setUTCDate(d.getUTCDate()-d.getUTCDay());return d.toISOString().slice(0,10);}));
  return {
    done:(id,names)=>pick(id,names).filter(isDone).length,total:(id,names)=>pick(id,names).length,requiredDone:id=>required(id).filter(isDone).length,requiredTotal:id=>required(id).length,
    final:id=>finals(id),sims:group=>catalog.simulations.filter(s=>(!group||s.group===group)&&(simulations[s.id]?.runs||[]).some(r=>r.points/simMax(s.id)>=.8)).length,
    touched:id=>(find(id)?.modules||[]).filter(m=>m.lessons.some(isDone)).length,modules:id=>find(id)?.modules.length||0,weeks:weeks.size,articles,evidence,mentoring
  };
}
export function badgeStatus(facts){
  return BADGES.map(b=>{const [done,total,extra=true]=b.steps(facts);return {...b,done,total,earned:total>0&&done>=total&&extra,percent:Math.round(Math.min(1,done/(total||1))*(extra?100:95))};});
}
