import {esc} from "../core/dom.mjs";
import {navigate,on,refresh} from "../core/kit.mjs";
import {NOTICE_TYPES,notices,serverNotices} from "../core/notices.mjs";
import {T,dateText,persist,state,teamFacts} from "../core/store.mjs";
import {feature,request,signedIn} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {button,copyText,empty,openDialog,pageHead,segments,tabs,tag,toast,toggle} from "../ui/components.mjs";
const ICONS={assignment:"clipboard-check",review:"history",plan:"route",feedback:"message-square-text",content:"book-open",workshop:"calendar",certificate:"award",idea:"lightbulb",mentoring:"messages-square",suggestion:"calendar-check"};
export const page={
  title:()=>T("Notifications","الإشعارات"),
  async load(p,query){return query.get("tab")&&feature("calendar")?request("GET","/calendar/link").catch(()=>null):null;},
  view(p,d,query){
    const tab=query.get("tab")||"",list=notices(),open=list.filter(n=>!n.read).length;
    return `<div class="page read">${pageHead(T("Notifications","الإشعارات"),"",{actions:open&&!tab?button(T("Mark all as read","حدد الكل كمقروء"),{action:"notice-all",small:true,icon:"check-check"}):""})}<div>${tabs([["/notifications",T("Messages","الرسائل"),open],["/notifications?tab=settings",T("Settings","الإعدادات")]],`/notifications${tab?`?tab=${tab}`:""}`,T("Notifications","الإشعارات"))}
    ${tab?`<div class="card stack">${Object.entries(NOTICE_TYPES).map(([k,[en,ar]])=>toggle({id:`no-${k}`,label:T(en,ar),checked:!state.notices.off.includes(k),attrs:`data-change="notice-type" data-value="${k}"`})).join("")}</div><p class="hint" style="margin-block-start:var(--s4)">${feature("mail")?T("Your company also sends emails. A notice that you read here within five minutes is not sent.","ترسل شركتك بريدًا أيضًا. الإشعار الذي تقرؤه هنا خلال خمس دقائق لا يُرسل."):T("Notices appear only inside the academy. Email is switched off unless your company connects it.","تظهر الإشعارات داخل الأكاديمية فقط. والبريد متوقف ما لم تربطه شركتك.")}</p>${feature("mail")?`<div class="card stack" style="margin-block-start:var(--s4)"><h2 style="font-size:var(--t-card)">${T("Email","البريد")}</h2>${segments({name:"no-mail",label:T("Email","البريد"),value:teamFacts.mail,options:[["important",T("Important only","المهم فقط")],["all",T("Everything","كل شيء")],["off",T("None","لا شيء")]],attrs:'data-change="notice-mail"'})}<p class="hint">${T("Important: due dates, feedback, workshops, mentoring and onboarding.","المهم: المواعيد والملاحظات والورش والإرشاد والتأهيل.")}</p></div>`:""}${d?calendarCard(d):""}`
    :list.length?`<ul class="rows">${list.map(n=>`<li class="row lead"${n.read?"":' style="background:var(--surface)"'}><span class="row-mark ${n.read?"":"done"}">${icon(ICONS[n.type]||"bell","s")}</span><div class="row-main"><a class="row-title cover" href="#${esc(n.path)}" data-action="notice-open" data-id="${esc(n.id)}" data-local="${n.local?1:""}">${esc(n.title)}</a><span class="row-text">${esc(n.text||"")}</span></div><div class="end">${n.read?"":tag(T("New","جديد"),"brand")}<span class="nowrap">${dateText(n.at,{day:"numeric",month:"short"})}</span></div></li>`).join("")}</ul>`:empty("bell",T("Nothing new","لا جديد"),T("Due dates, review checks and answers to your work appear here.","تظهر هنا المواعيد واختبارات المراجعة والردود على عملك."))}</div></div>`;
  }
};
function calendarCard(d){
  return `<div class="card stack" style="margin-block-start:var(--s4)"><h2 style="font-size:var(--t-card)">${T("Outlook and other calendars","Outlook والتقاويم الأخرى")}</h2><p class="small soft">${T("Your calendar can read due dates, workshops and mentoring meetings from a private address. Everybody who has the address sees their titles, so do not pass it on.","يستطيع تقويمك قراءة المواعيد والورش ولقاءات الإرشاد من عنوان خاص بك. وكل من لديه العنوان يرى عناوينها، فلا تشاركه.")}</p>${d.active?`<p class="tiny muted">${T("Active since","نشط منذ")} ${dateText(d.createdAt)} · ${T("last read","آخر قراءة")}: ${d.lastUsedAt?dateText(d.lastUsedAt):T("not yet","لم يُقرأ بعد")}</p>`:""}<div class="actions">${button(d.active?T("New address","عنوان جديد"):T("Create my address","أنشئ عنواني"),{action:"calendar-link",small:true,icon:"calendar"})}${d.active?button(T("Remove","إزالة"),{action:"calendar-unlink",small:true,variant:"quiet"}):""}</div></div>`;
}
async function read(ids){
  const local=ids.filter(id=>!serverNotices.items.some(n=>n.id===id)),server=ids.filter(id=>serverNotices.items.some(n=>n.id===id&&!n.read));
  if(local.length){state.notices.read=[...new Set([...state.notices.read,...local])].slice(-2000);persist();}
  if(server.length&&signedIn()){for(const n of serverNotices.items)if(server.includes(n.id))n.read=true;await request("POST","/notifications/read",{ids:server}).catch(()=>{});}
}
on({
  "click notice-open":async el=>{const path=el.getAttribute("href").slice(1);read([el.dataset.id]);navigate(path);},
  "click notice-all":async()=>{await read(notices().filter(n=>!n.read).map(n=>n.id));toast(T("All read.","قُرئ الكل."));return refresh();},
  "click calendar-link":async()=>{
    const {path}=await request("POST","/calendar/link",{}),link=new URL(path.slice(1),location.href.split("#")[0]).href;await refresh();
    openDialog({title:T("Your calendar address","عنوان تقويمك"),body:`<p>${T("In Outlook choose Add calendar, then Subscribe from web, and paste this address. It is shown only now.","في Outlook اختر إضافة تقويم ثم الاشتراك من الويب والصق هذا العنوان. يظهر الآن فقط.")}</p><p class="prompt-text" dir="ltr">${esc(link)}</p><div>${button(T("Copy","نسخ"),{action:"calendar-copy",icon:"copy",attrs:`data-link="${esc(link)}"`})}</div>`});
  },
  "click calendar-copy":el=>copyText(el.dataset.link),
  "click calendar-unlink":async()=>{await request("DELETE","/calendar/link");toast(T("The address no longer works.","لم يعد العنوان يعمل."));return refresh();},
  "change notice-mail":async el=>{await request("PUT","/preferences",{mail:el.value});teamFacts.mail=el.value;toast(T("Saved.","تم الحفظ."));},
  "change notice-type":el=>{const v=el.dataset.value;state.notices.off=el.checked?state.notices.off.filter(x=>x!==v):[...new Set([...state.notices.off,v])];persist();}
});
