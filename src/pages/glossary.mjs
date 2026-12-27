import {esc} from "../core/dom.mjs";
import {lessonCard,loadFile} from "../core/content.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,number,state,tr} from "../core/store.mjs";
import {chips,empty,pageHead,searchBox} from "../ui/components.mjs";
import {prepare,search} from "../core/search.mjs";
import {knowledgeTabs} from "./knowledge.mjs";
const GROUPS=()=>({design:T("Design","التصميم"),project:T("Projects","المشروعات"),site:T("Site","الموقع"),cost:T("Cost and tender","التكلفة والطرح"),quality:T("Quality","الجودة"),digital:T("Digital","الرقمي"),ai:T("AI","الذكاء الاصطناعي"),data:T("Data","البيانات"),security:T("Security","الأمن"),people:T("People","الناس")});
const view={text:"",group:""};let index=null;
export const page={
  title:()=>T("Glossary","المصطلحات"),crumbs:()=>[[T("Knowledge hub","مركز المعرفة"),"/knowledge"],[T("Glossary","المصطلحات")]],
  async load(p,query){const g=(await loadFile("knowledge.json")).glossary;index??=prepare(g.map(x=>({type:"term",id:x.id,title:x.title,text:`${x.meaning.en} ${x.meaning.ar}`})));const term=query.get("term");if(term&&!view.text){const hit=g.find(x=>x.id===term);if(hit)view.text=tr(hit.title);}return g;},
  view(p,list){
    const other=state.language==="ar"?"en":"ar",found=(view.text.trim()?search(index,view.text,{limit:90}).map(d=>list.find(x=>x.id===d.id)):[...list].sort((a,b)=>tr(a.title).localeCompare(tr(b.title),state.language))).filter(x=>!view.group||x.group===view.group);
    return `<div class="page">${pageHead(T("Glossary","المصطلحات"),T("The words of a design office, explained in one sentence.","كلمات مكتب التصميم مشروحة في جملة واحدة."))}<div>${knowledgeTabs("/knowledge/glossary")}<div class="stack">${searchBox({id:"g-search",label:T("Search a term","ابحث عن مصطلح"),value:view.text,attrs:'data-input="glossary-text"'})}${chips([["",T("All","الكل")],...Object.entries(GROUPS())],view.group,"glossary-group")}
    <p class="sr" role="status">${T(`${number(found.length)} terms`,`عدد المصطلحات: ${number(found.length)}`)}</p>${found.length?`<dl class="rows">${found.map(x=>`<div class="row" style="grid-template-columns:minmax(0,1fr)"><div><dt class="row-title">${esc(tr(x.title))} <span class="muted small" lang="${other}" dir="${other==="ar"?"rtl":"ltr"}" style="font-weight:500;unicode-bidi:isolate">${esc(x.title[other])}</span></dt><dd class="row-text">${esc(tr(x.meaning))}${x.lessons?.length?` <span class="tiny">${x.lessons.map(l=>lessonCard(l)?`<a href="#/lesson/${l}">${esc(tr(lessonCard(l).title))}</a>`:"").filter(Boolean).join(T(", ","، "))}</span>`:""}</dd></div></div>`).join("")}</dl>`:empty("search",T("No term found","لا يوجد مصطلح"),T("Try the English or the Arabic form.","جرّب الصيغة العربية أو الإنجليزية."))}</div></div></div>`;
  },leave(){view.text="";view.group="";}
};
on({"input glossary-text":el=>{view.text=el.value;return refresh({fields:false});},"click glossary-group":el=>{view.group=el.dataset.value;return refresh({fields:false});}});
