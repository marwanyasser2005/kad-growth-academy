// Sharing a piece of real work: what was done, what came of it, and what comes next. Used by lessons, cases and KAD LEAD.
import {esc} from "../core/dom.mjs";
import {catalog} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,tr} from "../core/store.mjs";
import {request} from "../core/team.mjs";
import {closeDialog,field,fieldError,input,openDialog,select,textarea,toast} from "./components.mjs";
const val=id=>document.getElementById(id)?.value||"";
export function evidenceDialog(unitId,values={},edit=""){
  openDialog({title:edit?T("Edit evidence","تعديل الدليل"):T("Share evidence","شارك دليلًا"),body:`<p class="soft small">${T("Your reviewer sees only what you write here. Remove names of clients, projects and people, and confidential data.","يرى المراجع فقط ما تكتبه هنا. احذف أسماء العملاء والمشروعات والأشخاص والبيانات السرية.")}</p><form class="form" id="evidence-form" data-form="evidence" data-id="${esc(unitId)}" data-edit="${esc(edit)}" novalidate>
  ${field({id:"ev-summary",label:T("What did you do?","ماذا فعلت؟"),control:textarea({id:"ev-summary",value:values.summary||"",rows:3})})}${field({id:"ev-result",label:T("What was the result? How do you know?","ما النتيجة؟ وكيف عرفت؟"),control:textarea({id:"ev-result",value:values.result||"",rows:3})})}${field({id:"ev-next",label:T("What will you do next?","ما خطوتك التالية؟"),control:textarea({id:"ev-next",value:values.nextStep||"",rows:2})})}${edit?"":field({id:"ev-skill",label:T("Which skill does it show?","أي مهارة يوضحها؟"),optional:true,control:select({id:"ev-skill",value:values.skill||"",options:[["",T("Not sure","لست متأكدًا")],...catalog.skills.map(s=>[s.id,esc(tr(s.title))])]})})}${field({id:"ev-link",label:T("Link to the document","رابط المستند"),optional:true,hint:T("On your company storage, for example SharePoint. Only people with access there can open it.","على مساحة التخزين في شركتك مثل SharePoint. ولا يفتحه إلا من لديه صلاحية هناك."),control:input({id:"ev-link",type:"url",value:values.link||"",hint:true,attrs:'dir="ltr" maxlength="500" placeholder="https://"'})})}
  <label class="check"><input type="checkbox" id="ev-shared"${values.shared===false?"":" checked"}><span>${T("Share it for review. Without the tick it stays a private draft.","شاركه للمراجعة. ودون العلامة يبقى مسودة خاصة.")}</span></label></form>`,foot:`<button class="btn primary" type="submit" form="evidence-form">${T("Save","حفظ")}</button>`});
}
on({"submit evidence":async form=>{
  const data={unitId:form.dataset.id,summary:val("ev-summary"),result:val("ev-result"),nextStep:val("ev-next"),link:val("ev-link").trim(),skill:val("ev-skill"),shared:document.getElementById("ev-shared").checked};let ok=true;
  for(const [id,key] of [["ev-summary","summary"],["ev-result","result"],["ev-next","nextStep"]])ok=fieldError(id,data[key].trim().length<30?T("Write at least 30 characters.","اكتب 30 حرفًا على الأقل."):"")&&ok;
  ok=fieldError("ev-link",data.link&&!/^https:\/\/\S+\.\S+/.test(data.link)?T("The link must start with https://","يجب أن يبدأ الرابط بـ https://"):"")&&ok;if(!ok)return;
  await request(form.dataset.edit?"PUT":"POST",form.dataset.edit?`/evidence/${form.dataset.edit}`:"/evidence",data);closeDialog();toast(data.shared?T("Shared for review.","تمت المشاركة للمراجعة."):T("Saved privately.","حُفظ بشكل خاص."));return refresh();
}});
