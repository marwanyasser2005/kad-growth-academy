import {esc} from "../core/dom.mjs";
import {T,getModule,getTrack,lessonList,number,route,tr} from "../core/store.mjs";
import {academyUnits} from "../data/academy.mjs";
import {departments} from "../data/departments.mjs";
import {cases,tools} from "../data/practice.mjs";
import {sectors} from "../data/sectors.mjs";
import {emptyState,pageHead,routeLink} from "../ui/components.mjs";
import {icon} from "../ui/icons.mjs";

// Folds Arabic spelling variants and diacritics so that "ادارة" finds "إدارة".
export function normalizeSearch(text){
 return String(text).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/[^\p{L}\p{N}\s]/gu," ").replace(/\s+/g," ").trim();
}
// Everyday words for each sector that its guide text may not use.
const SECTOR_WORDS={communities:"villa apartment compound housing فيلا فلل شقة شقق كمبوند إسكان سكني",hospitality:"hotel resort guest فندق فنادق منتجع سياحة",mixeduse:"mall shop office restaurant مول محل محلات مكاتب مطعم تجاري إداري",education:"school university campus مدرسة مدارس جامعة",healthcare:"hospital clinic medical مستشفى مستشفيات عيادة طبي",mobility:"station airport metro road محطة مطار مترو طرق مواصلات",culture:"museum heritage gallery متحف متاحف تراث آثار ثقافي عام",sports:"club stadium tennis court نادي ملعب ملاعب تنس استاد"};
const both=value=>`${value.en} ${value.ar}`;
let index=null;
function entries(){
 return index??=[
  ...academyUnits.map(u=>({group:"units",href:`/unit/${u.id}`,icon:"compass",title:u.title,note:`KAD ${getTrack(u.trackId).code} · ${u.level}`,body:[u.principle,u.scenario,u.mission,...u.ideas,...u.steps].map(both).join(" ")})),
  ...sectors.map(s=>({group:"sectors",href:`/sectors/${s.id}`,icon:s.icon,title:s.title,note:"",body:[s.intro,...s.drivers,...s.risks,...s.questions].map(both).join(" ")+` ${s.projects.join(" ")} ${SECTOR_WORDS[s.id]||""}`})),
  ...departments.map(d=>({group:"departments",href:"/plan",icon:d.icon,title:d.title,note:"",body:[d.focus,...d.skills.map(s=>s.text)].map(both).join(" ")})),
  ...tools.map(t=>({group:"tools",href:`/toolkit/${t.id}`,icon:"tool",title:t.title,note:"",body:t.fields.map(f=>both(f.label)).join(" ")})),
  ...cases.map(c=>({group:"cases",href:`/practice/${c.id}`,icon:"layers",title:c.title,note:"",body:both(c.summary)})),
  ...lessonList.map(l=>({group:"lessons",href:`/learn/${l.id}`,icon:"play",title:l.title,note:`${l.source} · ${l.language.toUpperCase()}`,body:both(getModule(l.moduleId).title)}))
 ].map(item=>({...item,titleKey:normalizeSearch(both(item.title)),bodyKey:normalizeSearch(item.body)}));
}
export function searchAll(query){
 const words=normalizeSearch(query).split(" ").filter(Boolean).map(word=>word.length>4&&word.startsWith("ال")?word.slice(2):word);if(!words.length)return [];
 return entries().map(item=>{
  let score=0;for(const word of words){if(item.titleKey.includes(word))score+=10;else if(item.bodyKey.includes(word))score+=2;else return null;}
  return {item,score:score+(item.group==="units"?1:0)};
 }).filter(Boolean).sort((a,b)=>b.score-a.score).map(x=>x.item);
}
export function searchPage(){
 const query=(route.params.get("q")||"").trim().slice(0,100),results=searchAll(query);
 const groups=[["units",T("Units","الوحدات")],["sectors",T("Sectors","القطاعات")],["departments",T("Departments","الأقسام")],["tools",T("Tools","الأدوات")],["cases",T("Practice cases","مواقف التطبيق")],["lessons",T("Video lessons","دروس الفيديو")]];
 return `${pageHead(T("SEARCH","البحث"),query?`“${query}”`:T("Find what you need.","ابحث عما تحتاجه."),query?T(`${results.length} results`,`${number(results.length)} نتيجة`):"")}
 <form class="filter-bar" id="page-search" role="search"><div class="search-field">${icon("search")}<label class="sr-only" for="page-search-input">${T("Search the academy","ابحث في الأكاديمية")}</label><input id="page-search-input" name="q" type="search" maxlength="100" value="${esc(query)}" placeholder="${T("A skill, a sector, a tool...","مهارة أو قطاع أو أداة...")}"></div><button class="btn btn-dark" type="submit">${T("Search","ابحث")}</button></form>
 ${results.length?groups.map(([key,label])=>{const found=results.filter(r=>r.group===key);return found.length?`<section class="search-group"><h2>${label} <small>${number(found.length)}</small></h2>${found.slice(0,12).map(r=>`<a class="lesson-row" href="#${r.href}"><span class="row-icon">${icon(r.icon)}</span><div><h3>${esc(tr(r.title))}</h3>${r.note?`<span class="muted small">${esc(r.note)}</span>`:""}</div>${icon("chevron","directional")}</a>`).join("")}</section>`:"";}).join(""):query?emptyState("search",T("No results.","لا توجد نتائج."),T("Try one shorter word.","جرّب كلمة واحدة أقصر."),routeLink("/academy",T("Browse all tracks","تصفح كل المسارات"),"btn btn-dark")):""}`;
}
