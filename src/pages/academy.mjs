import {unitComplete} from "../core/engine.mjs";
import {T,getTrack,number,tr,unitProgressFor} from "../core/store.mjs";
import {academyStats,academyTracks} from "../data/academy.mjs";
import {notFoundPage} from "./info.mjs";
import {pageHead,progressBar,routeLink,trackCard,unitCard} from "../ui/components.mjs";

export function academyPage(trackId=""){
 const selected=trackId?getTrack(trackId):null;if(trackId&&!selected)return notFoundPage();
 if(!selected)return `${pageHead(T("TRACKS","المسارات"),T("Choose where to grow.","اختر أين تتطور."),T(`${academyStats.units} practical units. Each takes about 15 to 20 minutes.`,`${number(academyStats.units)} وحدة عملية. تستغرق كل وحدة من 15 إلى 20 دقيقة تقريبًا.`),routeLink("/plan",T("Open my plan","افتح خطتي"),"btn btn-outline"))}<div class="academy-overview">${academyTracks.map(trackCard).join("")}</div>`;
 const completed=selected.units.filter(unit=>unitComplete(unitProgressFor(unit.id))).length;
 return `${pageHead(`KAD ${selected.code}`,tr(selected.title),tr(selected.description),routeLink(`/unit/${(selected.units.find(unit=>!unitComplete(unitProgressFor(unit.id)))||selected.units[0]).id}`,completed?T("Continue track","تابع المسار"):T("Start track","ابدأ المسار"),"btn btn-red"))}<section class="track-detail-hero track-${selected.id}"><div class="track-detail-code">0${selected.order}<span>KAD ${selected.code}</span></div><div><h2>${number(selected.units.length)} ${T("practical units","وحدات عملية")}</h2><p>${T("Suggested months in a yearly programme","الأشهر المقترحة في برنامج سنوي")}: ${selected.months}</p>${progressBar(Math.round(completed/selected.units.length*100),tr(selected.title))}<strong>${number(completed)} / ${number(selected.units.length)} ${T("completed","مكتملة")}</strong></div></section><div class="unit-grid">${selected.units.map(unitCard).join("")}</div>${routeLink("/academy",T("Back to all tracks","العودة لكل المسارات"),"text-link","back")}`;
}
