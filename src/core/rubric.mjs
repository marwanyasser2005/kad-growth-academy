// Four points. Three are enough, and a required point must be among them. The browser and the server share the rule.
export const NEEDED=3;
export function rubricResult(checked=[],must=[],total=4){
  const met=Array.from({length:total},(_,i)=>Boolean(checked[i])),count=met.filter(Boolean).length,open=must.filter(i=>!met[i]);
  return {count,total,passed:count>=Math.min(NEEDED,total)&&!open.length,missing:open};
}
