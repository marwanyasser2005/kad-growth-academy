import {dateLabel,downloadFile,esc} from "../core/dom.mjs";
import {lessonComplete} from "../core/engine.mjs";
import {storageHealth} from "../core/idb.mjs";
import {backupPayload} from "../core/state.mjs";
import {T,department,lessonList,number,recordKey,state,tr} from "../core/store.mjs";
import {team} from "../core/team.mjs";
import {careerStages,getDepartment} from "../data/departments.mjs";
import {pageHead,routeLink,toast} from "../ui/components.mjs";
import {icon} from "../ui/icons.mjs";

export function profilePage(){
 const p=state.profile,dept=getDepartment(department()),stage=careerStages.find(x=>x.id===p.role);
 return `${pageHead(T("PROFILE","الملف الشخصي"),p.name.trim()||T("Your profile","ملفك"),team.user?T("Your administrator manages your department and career stage.","يدير المسؤول قسمك ومرحلتك المهنية."):T("Optional. It stays on this device.","اختياري، ويبقى على هذا الجهاز."))}
 <div class="two-col"><form id="profile-form" class="panel"><div class="form-field"><label for="profile-name">${T("Display name","الاسم الظاهر")}</label><input id="profile-name" name="name" maxlength="100" value="${esc(p.name)}" autocomplete="nickname"></div><input type="hidden" name="weeklyGoal" value="${p.weeklyGoal||90}">${(p.sectors||[]).map(id=>`<input type="hidden" name="sectors" value="${esc(id)}">`).join("")}<button class="btn btn-red" type="submit">${T("Save name","احفظ الاسم")}</button></form>
 <aside class="panel"><h2>${T("My plan choices","اختيارات خطتي")}</h2><dl class="facts"><dt>${T("Department","القسم")}</dt><dd>${dept?esc(tr(dept.title)):T("Not set","غير محدد")}</dd><dt>${T("Career stage","المرحلة المهنية")}</dt><dd>${stage?esc(tr(stage.title)):T("Not set","غير محدد")}</dd><dt>${T("Minutes per week","دقائق أسبوعيًا")}</dt><dd>${number(p.weeklyGoal||90)}</dd></dl>${routeLink("/plan",T("Open my plan","افتح خطتي"),"btn btn-outline")}</aside></div>`;
}
export function settingsPage(){
 return `${pageHead(T("YOUR WORKSPACE SETTINGS","إعدادات مساحتك"),T("Stay in control.","احتفظ بالتحكم."),T("Manage language, accessibility, and your local learning data.","أدر اللغة وإمكانية الوصول وبيانات تعلّمك المحلية."))}
 <div class="settings-grid"><section class="panel"><h2>${T("Experience","التجربة")}</h2><div class="setting-row"><div><strong>${T("Interface language","لغة الواجهة")}</strong><p>${T("Video audio stays in its source language.","يظل صوت الفيديو بلغته الأصلية.")}</p></div><button class="btn btn-outline" data-action="language">${state.language==="ar"?"English":"العربية"}</button></div><label class="setting-row"><div><strong>${T("Reduce motion","تقليل الحركة")}</strong><p>${T("Disable nonessential transitions.","إيقاف الانتقالات غير الضرورية.")}</p></div><input class="switch-input" type="checkbox" data-setting="reducedMotion" ${state.reducedMotion?"checked":""}></label><label class="setting-row"><div><strong>${T("Higher contrast","تباين أعلى")}</strong><p>${T("Strengthen secondary text and boundaries.","زيادة وضوح النصوص الثانوية والحدود.")}</p></div><input class="switch-input" type="checkbox" data-setting="highContrast" ${state.highContrast?"checked":""}></label>
<div class="setting-row"><div><strong>${T("Theme","المظهر")}</strong><p>${T("Choose how the interface appears.","اختر شكل الواجهة.")}</p></div>
<select class="theme-select" data-setting="theme" aria-label="${T("Theme","المظهر")}"><option value="system" ${state.theme==="system"?"selected":""}>${T("System default","حسب النظام")}</option><option value="light" ${state.theme==="light"?"selected":""}>${T("Light","فاتح")}</option><option value="dark" ${state.theme==="dark"?"selected":""}>${T("Dark","داكن")}</option></select></div></section>
 <section class="panel"><h2>${T("Your data, your copy","بياناتك ونسختك")}</h2><p>${T("Browser data is not cloud-synced. Export a backup before switching devices or clearing browsing data. Import replaces this device's record after confirmation.","بيانات المتصفح غير متزامنة سحابيًا. صدّر نسخة قبل تغيير الأجهزة أو مسح بيانات المتصفح. يستبدل الاستيراد سجل هذا الجهاز بعد التأكيد.")}</p><div class="data-actions"><button class="btn btn-dark" data-action="export-data">${icon("download")}${T("Export backup (.json)","تصدير نسخة (.json)")}</button>${team.user?"":`<label class="btn btn-outline file-button">${icon("upload")}${T("Import backup","استيراد نسخة")}<input type="file" id="import-data" accept=".json,application/json" class="sr-only"></label>`}</div><div class="backup-meta"><span>${T("Last local save","آخر حفظ محلي")}</span><strong>${dateLabel(state.updatedAt,state.language)}</strong></div></section>
 <section class="panel"><h2>${T("Storage health","صحة التخزين")}</h2><p>${T("Progress is stored on this device and browser. It survives tab closing, browser closing, and normal device restart — not browser-data deletion, private browsing, device replacement, or domain change.","يُحفظ التقدم على هذا الجهاز والمتصفح. يبقى بعد إغلاق التبويب والمتصفح وإعادة تشغيل الجهاز — وليس بعد مسح بيانات المتصفح أو التصفح الخاص أو تغيير الجهاز أو الدومين.")}</p><div class="backup-meta"><span>${T("Recovery copy","نسخة الاسترجاع")}</span><strong id="storage-health-idb">…</strong></div><div class="backup-meta"><span>${T("Device storage","تخزين الجهاز")}</span><strong id="storage-health-persist">…</strong></div><div class="backup-meta"><span>${T("Stored data","البيانات المخزنة")}</span><strong id="storage-health-estimate">…</strong></div><div class="backup-meta"><span>${T("Last saved copy","آخر نسخة محفوظة")}</span><strong id="storage-health-save">…</strong></div></section>
 <section class="panel"><h2>${T("Account and content","الحساب والمحتوى")}</h2><p>${team.user?T("You are signed in to a team account. Progress is saved on the server.","أنت مسجل بحساب فريق. يُحفظ التقدم على الخادم."):T("You are in Personal mode. Progress is saved on this device.","أنت في الوضع الشخصي. يُحفظ التقدم على هذا الجهاز.")}</p><div class="settings-links">${routeLink("/team",T("Team","الفريق"),"text-link","users")}${routeLink("/admin",T("Video library register","سجل مكتبة الفيديو"),"text-link","settings")}</div></section>
 <section class="panel danger-panel"><h2>${T("Reset this device","إعادة ضبط هذا الجهاز")}</h2><p>${T("Delete this browser's learning record, notes, saved tools, and preferences. Export a backup first. This cannot delete copies you previously exported.","احذف سجل تعلم هذا المتصفح وملاحظاته وأدواته وتفضيلاته. صدّر نسخة أولًا. هذا لا يحذف النسخ التي صدّرتها سابقًا.")}</p><button class="btn btn-danger" data-action="reset-data">${icon("trash")}${T("Reset local data","إعادة ضبط البيانات المحلية")}</button></section></div>`;
}
export async function refreshStorageHealth(){
 const set=(id,text)=>{const el=document.getElementById(id);if(el)el.textContent=text;};
 const health=await storageHealth(recordKey);
 set("storage-health-idb",health.indexedDB?T("Working","تعمل"):T("Not available in this browser","غير متاحة في هذا المتصفح"));
 set("storage-health-persist",health.persisted?T("Protected by the browser","محمي من المتصفح"):T("Standard","عادي"));
 set("storage-health-estimate",health.usage===null?T("Not reported","غير معلن"):`${number(Math.max(1,Math.round(health.usage/1024)))} KB`);
 set("storage-health-save",dateLabel(health.lastSave||state.updatedAt,state.language));
}
export function exportBackup(){
 downloadFile("KAD-Growth-backup-"+new Date().toISOString().slice(0,10)+".json",JSON.stringify(backupPayload(state),null,2),"application/json");
 toast(T("Backup exported. Store it privately.","تم تصدير النسخة. احتفظ بها في مكان خاص."));
}
export function countCompleted(progress){
 return lessonList.filter(l=>lessonComplete((progress||{})[l.id])).length;
}
