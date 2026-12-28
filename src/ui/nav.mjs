// The map of the academy: what stands in the navigation, for whom, and in which colour.
import {T,route} from "../core/store.mjs";
import {available,can} from "../core/team.mjs";
// [path, icon, label, other path starts that belong to it, permission, feature, colour family]
export const NAV=()=>[
  ["",[["/","house",T("Home","الرئيسية"),[],"","","aieng"],["/learning","book-open",T("My learning","تعلمي"),["/lesson","/test"],"","","digital"],["/academies","building-2",T("Courses","الكورسات"),["/tracks"],"","","lead"],["/specializations","medal",T("Specializations","التخصصات المهنية"),[],"","","innovation"],["/lead","compass","KAD LEAD",[],"","","lead"],["/knowledge/videos","clapperboard",T("Videos","الفيديوهات"),["/knowledge/video"],"","","soft"],["/practice","flask-conical",T("Practice lab","معمل التطبيق"),["/cases"],"","","data"],["/ai","brain-circuit",T("AI workspace","الذكاء الاصطناعي"),[],"","","ai"],["/knowledge","library-big",T("Knowledge hub","مركز المعرفة"),[],"","","practice"],["/achievements","trophy",T("Achievements","إنجازاتي وشهاداتي"),["/certificate"],"","","pm"]]],
  [T("More","المزيد"),[["/mentor","message-circle-question","KAD Mentor",[],"","","innovation"],["/plan","route",T("Development plan","خطة التطوير"),["/career","/onboarding","/mentoring"],"","","digital"],["/skills","target",T("Skills","المهارات"),[],"","","lead"],["/progress","chart-column",T("My progress","تقدمي"),[],"","","data"],["/resources","clipboard-list",T("Templates","النماذج"),[],"","","security"],["/innovation","lightbulb",T("Innovation hub","مركز الابتكار"),[],"","ideas","innovation"]]],
  [T("Manage","الإدارة"),[["/team","users",T("My team","فريقي"),[],"team","","practice"],...(can("review")&&!can("team")?[["/team/evidence","clipboard-check",T("Reviews","مراجعة الأعمال"),[],"review","","practice"]]:[]),["/insights","chart-spline",T("Company view","الصورة العامة"),["/pilot"],"insights","","pm"],["/analytics","chart-line",T("Analytics","التحليلات"),[],"analytics","","business"],["/studio","pencil",T("Content studio","استوديو المحتوى"),[],"content","","soft"],["/admin","settings",T("Administration","إدارة النظام"),[],["admin","company"],"","security"]]]
];
export const allowed=item=>(!item[4]||[].concat(item[4]).some(can))&&available(item[5]);
// The entry whose path fits best. "Videos" wins over "Knowledge hub" on a video page.
export const reach=([path,,,also=[]])=>path==="/"?(route.path==="/"?1:0):Math.max(0,...[path,...also].map(p=>route.path===p||route.path.startsWith(`${p}/`)?p.length:0));
// The entry that the open page belongs to. It gives the page its colour.
export const currentNav=()=>NAV().flatMap(([,items])=>items).filter(reach).sort((a,b)=>reach(b)-reach(a))[0]||null;
