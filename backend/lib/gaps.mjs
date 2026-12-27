// How many people of a group have a verified level at their target. Self-ratings and test results are never part of
// it, because managers do not see the first and the second proves less.
import {skillTargets} from "../../src/core/skills.mjs";
export function createGaps({all},{library,settings}){
  const ranks=new Map(library.base.stages.map(s=>[s.id,Number(s.rank)]));
  function departmentOf(id){const c=settings.read("departments"),d=library.base.departments.find(x=>x.id===id)||c.added.find(x=>x.id===id);return d?{...d,skills:c.changes[id]?.skills||d.skills}:null;}
  return people=>{
    const latest=new Map(),out=new Map();for(const r of all("SELECT user_id,skill,level FROM skill_records ORDER BY created_at"))latest.set(`${r.user_id}|${r.skill}`,r.level);
    for(const p of people)for(const [skill,{level}] of Object.entries(skillTargets({department:departmentOf(p.department),rank:ranks.get(p.stage)||0,company:settings.targetsFor(p.stage)}))){
      const row=out.get(skill)||{skill,people:0,reached:0,below:0,open:0,target:0},have=latest.get(`${p.id}|${skill}`);
      row.people++;row.target+=level;if(have===undefined)row.open++;else if(have>=level)row.reached++;else row.below++;out.set(skill,row);
    }
    return [...out.values()].map(r=>({...r,target:Math.round(r.target/r.people*10)/10})).sort((a,b)=>b.below-a.below||(b.people-b.reached)-(a.people-a.reached)||a.skill.localeCompare(b.skill));
  };
}
