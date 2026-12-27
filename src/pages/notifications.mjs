import {esc} from "../core/dom.mjs";
import {navigate,on,refresh} from "../core/kit.mjs";
import {NOTICE_TYPES,notices,serverNotices} from "../core/notices.mjs";
import {T,dateText,number,persist,state} from "../core/store.mjs";
import {request,signedIn,team} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,button,empty,pageHead,section,tabs,tag,toggle,toast} from "../ui/components.mjs";
const ICONS={assignment:"clipboard-check",review:"history",plan:"route",feedback:"message-square-text",content:"book-open",workshop:"calendar",certificate:"award",idea:"lightbulb",mentoring:"messages-square"};
export const page={
  title:()=>T("Notifications","الإشعارات"),
  view(p,d,query){
    const tab=query.get("tab")||"",list=notices(),open=list.filter(n=>!n.read).length;
    return `<div class="page read">${pageHead(T("Notifications","الإشعارات"),"",{actions:open&&!tab?button(T("Mark all as read","حدد الكل كمقروء"),{action:"notice-all",small:true,icon:"check-check"}):""})}<div>${tabs([["/notifications",T("Messages","الرسائل"),open],["/notifications?tab=settings",T("Settings","الإعدادات")]],`/notifications${tab?`?tab=${tab}`:""}`,T("Notifications","الإشعارات"))}
    ${tab?`<div class="card stack">${Object.entries(NOTICE_TYPES).map(([k,[en,ar]])=>toggle({id:`no-${k}`,label:T(en,ar),checked:!state.notices.off.includes(k),attrs:`data-change="notice-type" data-value="${k}"`})).join("")}</div><p class="hint" style="margin-block-start:var(--s4)">${T("Notices appear only inside the academy. Email, Teams and Outlook messages are switched off unless your company connects them.","تظهر الإشعارات داخل الأكاديمية فقط. رسائل البريد وTeams وOutlook متوقفة ما لم تربطها شركتك.")}</p>`
    :list.length?`<ul class="rows">${list.map(n=>`<li class="row lead"${n.read?"":' style="background:var(--surface)"'}><span class="row-mark ${n.read?"":"done"}">${icon(ICONS[n.type]||"bell","s")}</span><div class="row-main"><a class="row-title cover" href="#${esc(n.path)}" data-action="notice-open" data-id="${esc(n.id)}" data-local="${n.local?1:""}">${esc(n.title)}</a><span class="row-text">${esc(n.text||"")}</span></div><div class="end">${n.read?"":tag(T("New","جديد"),"brand")}<span class="nowrap">${dateText(n.at,{day:"numeric",month:"short"})}</span></div></li>`).join("")}</ul>`:empty("bell",T("Nothing new","لا جديد"),T("Due dates, review checks and answers to your work appear here.","تظهر هنا المواعيد واختبارات المراجعة والردود على عملك."))}</div></div>`;
  }
};
async function read(ids){
  const local=ids.filter(id=>!serverNotices.items.some(n=>n.id===id)),server=ids.filter(id=>serverNotices.items.some(n=>n.id===id&&!n.read));
  if(local.length){state.notices.read=[...new Set([...state.notices.read,...local])].slice(-2000);persist();}
  if(server.length&&signedIn()){for(const n of serverNotices.items)if(server.includes(n.id))n.read=true;await request("POST","/notifications/read",{ids:server}).catch(()=>{});}
}
on({
  "click notice-open":async el=>{const path=el.getAttribute("href").slice(1);read([el.dataset.id]);navigate(path);},
  "click notice-all":async()=>{await read(notices().filter(n=>!n.read).map(n=>n.id));toast(T("All read.","قُرئ الكل."));return refresh();},
  "change notice-type":el=>{const v=el.dataset.value;state.notices.off=el.checked?state.notices.off.filter(x=>x!==v):[...new Set([...state.notices.off,v])];persist();}
});
