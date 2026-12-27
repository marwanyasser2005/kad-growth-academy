import {esc} from "../core/dom.mjs";
import {skill} from "../core/content.mjs";
import {T,number,tr} from "../core/store.mjs";
import {table,tag} from "./components.mjs";
// Verified levels against targets. "Not verified" is an open question, not a weakness.
export const gapTable=(items,columns=[])=>table({caption:T("Skill targets","مستهدفات المهارات"),items,columns:[[T("Skill","المهارة"),g=>`<a href="#/skills/${g.skill}">${esc(tr(skill(g.skill)?.title))}</a>`],[T("Average target","متوسط المستهدف"),g=>number(g.target),{num:true}],[T("At target","عند المستهدف"),g=>`${number(g.reached)} ${T("of","من")} ${number(g.people)}`,{num:true}],[T("Below","أقل منه"),g=>g.below?tag(number(g.below),"warn"):number(0),{num:true}],[T("Not verified yet","لم يُتحقق بعد"),g=>number(g.open),{num:true}],...columns]});
