import {esc} from "../core/dom.mjs";
import {details,loadFile} from "../core/content.mjs";
import {T,remember,state,tr} from "../core/store.mjs";
import {external,pageHead,rows,section} from "../ui/components.mjs";
import {lessonRow,markButton} from "../ui/learning.mjs";
import {missing} from "./missing.mjs";
export const page={
  details:true,title:(p,a)=>tr(a?.title)||T("Not found","غير موجود"),crumbs:(p,a)=>[[T("Knowledge hub","مركز المعرفة"),"/knowledge"],[tr(a?.title)||"—"]],
  async load({id}){return (await loadFile("knowledge.json")).articles.find(a=>a.id===id)||null;},
  view({id},a){
    if(!a)return missing();const refs=(a.refs||[]).map(r=>details.sources.find(s=>s.id===r)).filter(Boolean);
    return `<div class="page read">${pageHead(esc(tr(a.title)),esc(tr(a.summary)),{actions:markButton("guide",id,false)})}<ol class="numbered prose">${a.body.map(b=>`<li><span>${esc(tr(b))}</span></li>`).join("")}</ol><p class="hint">${T("General guidance written for this academy. Company procedures and contracts always come first.","إرشاد عام كُتب لهذه الأكاديمية. إجراءات الشركة والعقود لها الأولوية دائمًا.")}</p>
    ${a.lessons?.length?section(T("Related lessons","دروس مرتبطة"),rows(a.lessons.map(l=>lessonRow(l,{showAcademy:true})))):""}${refs.length?section(T("Sources","المصادر"),`<ul class="stack s">${refs.map(r=>`<li>${external(r.url,`${esc(r.publisher)}: ${esc(r.name)}`)}</li>`).join("")}</ul>`):""}</div>`;
  },after({id},a){if(a&&state.recent[0]?.id!==id)remember("guide",id);}
};
