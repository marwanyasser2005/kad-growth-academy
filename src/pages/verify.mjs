import {esc} from "../core/dom.mjs";
import {academy} from "../core/content.mjs";
import {T,dateText,tr} from "../core/store.mjs";
import {request,team} from "../core/team.mjs";
import {alert,pageHead} from "../ui/components.mjs";
export const page={
  title:()=>T("Verify a record","تحقق من سجل"),
  async load({code}){return team.available?request("GET",`/verify/${encodeURIComponent(code)}`).catch(error=>({valid:false,offline:error.code==="OFFLINE"})):{valid:false,personal:true};},
  view({code},r){return `<div class="page read">${pageHead(T("Verify a record","تحقق من سجل"),`<bdi dir="ltr">${esc(code)}</bdi>`)}${r.valid?alert("ok",T("This record is valid","هذا السجل صحيح"),`${esc(tr(academy(r.academy)?.title||r.academy))} · ${dateText(r.issuedAt)}. ${T("Compare the name on the paper with the person. Names are not shown here to protect privacy.","قارن الاسم على الورقة بالشخص. لا تُعرض الأسماء هنا حفاظًا على الخصوصية.")}`):alert(r.offline?"warn":"danger",r.offline?T("The service cannot be reached","تعذر الوصول إلى الخدمة"):T("No valid record with this code","لا يوجد سجل صالح بهذا الرمز"),r.personal?T("Records are verified on the company’s Team server, not on this copy of the academy.","يتم التحقق على خادم الفريق في الشركة وليس على هذه النسخة."):r.revoked?T("It was withdrawn.","تم سحبه."):T("Check the code and try again.","راجع الرمز وحاول مرة أخرى."))}</div>`;}
};
