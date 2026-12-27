import {esc} from "../core/dom.mjs";
import {details,loadFile} from "../core/content.mjs";
import {navigate,on,refresh} from "../core/kit.mjs";
import {T,persist,persistSoon,remember,state,tr} from "../core/store.mjs";
import {feature,signedIn} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,button,copyText,field,levelName,pageHead,rows,section,segments,textarea,ticks} from "../ui/components.mjs";
import {markButton} from "../ui/learning.mjs";
import {missing} from "./missing.mjs";
import {DATA,GROUPS,ownDialog,TOOLS} from "./prompts.mjs";

let item=null,language="";
const values=id=>state.prompts.values[id]??={};
const template=()=>item.template[language||state.language];
export function filledText(prompt,lang,filled={}){return prompt.template[lang].replace(/\{([a-z0-9_-]+)\}/g,(all,id)=>filled[id]?.trim()||`[${prompt.slots.find(s=>s.id===id)?.label[lang]||id}]`);}
function preview(){const lang=language||state.language,filled=state.prompts.values[item.id]||{};return template().split(/(\{[a-z0-9_-]+\})/).map(part=>{const m=/^\{(.+)\}$/.exec(part);if(!m)return esc(part);const text=filled[m[1]]?.trim(),slot=item.slots.find(s=>s.id===m[1]);return `<mark class="slot ${text?"filled":""}">${esc(text||`[${slot?.label[lang]||m[1]}]`)}</mark>`;}).join("");}
export const page={
  details:true,title:(p,x)=>tr(x?.title)||T("Not found","غير موجود"),crumbs:(p,x)=>[[T("Prompt library","مكتبة الأوامر"),"/ai/prompts"],[tr(x?.title)||"—"]],
  async load({id}){return (await loadFile("prompts.json")).find(x=>x.id===id)||null;},
  view({id},x){
    if(!x)return missing();item=x;const lang=language||state.language,[dataName,tone]=DATA()[x.data],filled=state.prompts.values[id]||{};
    return `<div class="page">${pageHead(esc(tr(x.title)),esc(tr(x.purpose)),{above:`<div><span class="tag">${GROUPS()[x.group]}</span></div>`,actions:markButton("prompt",id,false)})}
    ${alert(tone==="ok"?"":tone,dataName,esc(tr(x.privacy)),{name:"lock"})}
    <div class="split"><div class="stack l">
    <section class="card stack"><div class="card-head" style="margin:0;align-items:center"><h2 style="font-size:var(--t-card)">${T("Fill in","املأ البيانات")}</h2>${button(T("Use the example","استخدم المثال"),{action:"prompt-sample",small:true,variant:"quiet"})}</div>${x.slots.map(s=>field({id:`slot-${s.id}`,label:esc(tr(s.label)),control:textarea({id:`slot-${s.id}`,value:filled[s.id]||"",rows:2,max:4000,attrs:`data-input="prompt-slot" data-id="${s.id}" placeholder="${esc(tr(s.sample))}"`})})).join("")}</section>
    <section class="stack"><div class="card-head" style="margin:0;align-items:center"><h2>${T("Your prompt","أمرك الجاهز")}</h2>${segments({name:"prompt-lang",label:T("Language of the prompt","لغة الأمر"),value:lang,options:[["ar","العربية"],["en","English"]],attrs:'data-change="prompt-lang"'})}</div><div class="prompt-text" id="prompt-preview" lang="${lang}" dir="${lang==="ar"?"rtl":"ltr"}">${preview()}</div>
    <div class="actions">${button(T("Copy prompt","انسخ الأمر"),{action:"prompt-copy",variant:"primary",icon:"copy"})}${signedIn()&&feature("ai")?button(T("Use in the workspace","استخدمه في مساحة العمل"),{action:"prompt-run",icon:"send"}):""}${button(T("Check it","افحصه"),{action:"prompt-check",icon:"search-check"})}${button(T("Save my version","احفظ نسختي"),{action:"prompt-own",icon:"square-pen",variant:"quiet"})}</div></section>
    ${section(T("Check the answer","راجع الإجابة"),ticks(x.checks,"check"))}
    </div><aside class="stack l"><section class="card stack"><div><h2 style="font-size:var(--t-card)">${T("When to use it","متى تستخدمه")}</h2><p class="small soft">${esc(tr(x.when))}</p></div><div><h2 style="font-size:var(--t-card)">${T("What you should get","ما الذي تتوقعه")}</h2><p class="small soft">${esc(tr(x.output))}</p></div><div><h2 style="font-size:var(--t-card)">${T("Common mistake","خطأ شائع")}</h2><p class="small soft">${esc(tr(x.mistake))}</p></div></section>
    <section class="card stack"><h2 style="font-size:var(--t-card)">${T("If the answer is not good","إذا لم تكن الإجابة جيدة")}</h2>${ticks([].concat(x.improve||[]),"arrow-right","small")}</section>
    <p class="tiny muted">${T("Level","المستوى")}: ${levelName(x.level)}. ${T("Works best with","يعمل أفضل مع")}: ${TOOLS()[x.tool]}. ${T("Which AI tools you may use is decided by your company.","الأدوات المسموح بها تحددها شركتك.")}</p></aside></div></div>`;
  },
  after({id},x){if(x)remember("prompt",id);},leave(){language="";}
};
const save=persistSoon,draw=()=>{document.getElementById("prompt-preview").innerHTML=preview();},text=()=>filledText(item,language||state.language,state.prompts.values[item.id]);
on({
  "input prompt-slot":el=>{values(item.id)[el.dataset.id]=el.value;save();draw();},
  "change prompt-lang":el=>{language=el.value;return refresh();},
  "click prompt-sample":()=>{const v=values(item.id);for(const s of item.slots)v[s.id]=s.sample[language||state.language];persist();return refresh({fields:false});},
  "click prompt-copy":()=>copyText(text(),T("Prompt copied. Remember to check the answer.","تم نسخ الأمر. تذكر مراجعة الإجابة.")),
  "click prompt-run":()=>{state.drafts["ai:assistant"]=text();persist();navigate("/ai?tool=assistant");},
  "click prompt-check":()=>{state.drafts["prompt-check"]=text();persist();navigate("/ai/checker");},
  "click prompt-own":()=>ownDialog({id:"",title:tr(item.title),text:text()})
});
