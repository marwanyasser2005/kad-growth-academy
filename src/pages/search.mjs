import {debounce,esc} from "../core/dom.mjs";
import {on,refresh} from "../core/kit.mjs";
import {T,number,route,tr} from "../core/store.mjs";
import {empty,pageHead,row,rows,searchBox} from "../ui/components.mjs";
import {findAll,noteText,typeInfo} from "../ui/finder.mjs";
import {icon} from "../ui/icons.mjs";
let filter="";
export const page={
  title:()=>T("Search","بحث"),
  async load(p,q){const text=q.get("q")||"";return {text,found:text?await findAll(text,{limit:120}):[]};},
  view(p,{text,found}){
    const types=[...new Set(found.map(d=>d.type))],list=filter&&types.includes(filter)?found.filter(d=>d.type===filter):found;
    return `<div class="page read">${pageHead(T("Search","بحث"))}<form data-form="search" role="search">${searchBox({id:"q",label:T("Lessons, prompts, templates, terms…","دروس وأوامر ونماذج ومصطلحات…"),value:text})}</form>
    ${text?`<p role="status" class="soft">${T(`${number(found.length)} results`,`عدد النتائج: ${number(found.length)}`)}</p>`:""}${types.length>1?`<div class="chips">${[["",T("All","الكل"),found.length],...types.map(t=>[t,typeInfo(t).label,found.filter(d=>d.type===t).length])].map(([v,l,n])=>`<button type="button" class="chip" data-action="search-type" data-value="${v}" aria-pressed="${filter===v}">${l} <span class="num">${number(n)}</span></button>`).join("")}</div>`:""}
    ${list.length?rows(list.map(d=>row({path:d.path,title:esc(tr(d.title)),text:esc(noteText(d)),mark:icon(typeInfo(d.type).icon,"s"),end:`<span class="tiny">${typeInfo(d.type).label}</span>`}))):text?empty("search",T("Nothing found","لا توجد نتائج"),T("Check the spelling, or try a related word in Arabic or English.","راجع الكتابة أو جرّب كلمة قريبة بالعربية أو الإنجليزية.")):""}</div>`;
  },leave(){filter="";}
};
on({"submit search":()=>{location.hash=`#/search?q=${encodeURIComponent(document.getElementById("q").value.trim())}`;},"click search-type":el=>{filter=el.dataset.value;return refresh();}});
