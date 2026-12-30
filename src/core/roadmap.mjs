import {pathway} from "./positions.mjs";

const priorities={
  ai:["ai-data-classes","ai-prompt-parts","ai-prompt-compare","ai-accountability"],
  digital:["dig-files","dig-process-map","dig-automation","dig-measure"],
  communication:["connect-listen","soft-email","connect-updates","soft-present"]
};

export function roadmap(j,done=[],day=new Date().toISOString().slice(0,10)){
  const role=pathway(j.job,j.grade),goal=priorities[j.goal];
  if(!role||!Array.isArray(goal))throw Error("Invalid training profile");
  const student=j.path==="student",graduate=j.path==="graduate";
  const intro=student?["onb-consultancy","soft-conduct","soft-email","dig-files","adapt-responsible-ai"]:
    graduate?["onb-first-weeks","connect-updates","deliver-scope","dig-review","ai-accountability"]:["sec-sharing"];
  const steps=[],seen=new Set();
  const add=(ids,reason)=>{for(const id of ids)if(!seen.has(id)){seen.add(id);steps.push({id,reason});}};
  // Keep the first employee action specific to their discipline.
  if(!student&&!graduate)add([role.focus[1]||role.focus[0]],"job");
  add(intro,"base");
  add(goal.slice(0,2),"goal");
  add(role.focus,"job");
  add(goal.slice(2),"goal");
  add(student?["onb-mentor","soft-present"]:graduate?["pm-quality","pm-progress","deliver-handover","soft-present"]:["dig-measure","deliver-close-loop"],"apply");
  if(student){
    const size={30:9,45:12,60:16}[j.days];
    if(!size)throw Error("Invalid duration");
    add(["dig-teamwork","soft-receive-feedback","soft-focus","ai-writing","connect-meetings"],"apply");
    const core=steps.filter(x=>x.id!=="soft-present").slice(0,size-1);
    steps.splice(0,steps.length,...core,{id:"soft-present",reason:"apply"});
  }
  const remaining=steps.filter(s=>!done.includes(s.id));
  const left=student?j.days-Math.floor((Date.parse(day)-Date.parse(j.started))/86400000):null;
  return {role,steps,remaining,left,next:j.state==="active"&&(!student||left>0)?(remaining[0]??null):null};
}
