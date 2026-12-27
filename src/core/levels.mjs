// The level of a learner, told as a building that rises with the points. It is private and compares nobody.
export const LEVELS=[
  {from:0,title:{en:"Foundation stone",ar:"حجر الأساس"}},{from:60,title:{en:"Footings",ar:"الأساسات"}},{from:180,title:{en:"Columns",ar:"الأعمدة"}},
  {from:400,title:{en:"First floor",ar:"الدور الأول"}},{from:800,title:{en:"Structure",ar:"الهيكل"}},{from:1500,title:{en:"Façade",ar:"الواجهة"}},
  {from:2600,title:{en:"Tower",ar:"البرج"}},{from:4200,title:{en:"Landmark",ar:"المَعلَم"}},{from:6500,title:{en:"City",ar:"المدينة"}}
];
export function levelOf(points){
  const at=LEVELS.findLastIndex(l=>points>=l.from),level=LEVELS[Math.max(0,at)],next=LEVELS[at+1]?.from||0;
  return {number:Math.max(0,at)+1,title:level.title,from:level.from,next,percent:next?Math.round((points-level.from)/(next-level.from)*100):100};
}
