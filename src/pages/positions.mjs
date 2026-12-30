import {esc} from '../core/dom.mjs';
import {groups,branches,pathway} from '../core/positions.mjs';
import {allowedGrades,availableJobs} from '../core/intake.mjs';
import {readDraft,writeDraft} from '../core/drafts.mjs';
import {staffOnly} from '../core/guard.mjs';
import {T,tr,isDone,number} from '../core/store.mjs';
import {request,team,can,refreshTeam} from '../core/team.mjs';
import {on,refresh} from '../core/kit.mjs';
import {catalog,lessonCard,academy} from '../core/content.mjs';
import {toast} from '../ui/components.mjs';
const manage=()=>staffOnly()&&(can('people')||can('admin'));
let roster=[],selected='',group='',job='',grade='',branch='',custom=null;
const options=(list,own)=>list.map(([id,label])=>`<option value="${esc(id)}" ${id===own?'selected':''}>${esc(label)}</option>`).join('');
const pick=(label,id,items,value,change='')=>`<label class="stack s"><b>${label}</b><select class="select" id="${id}" data-change="${change}">${options(items,value)}</select></label>`;
const gradeLabel=id=>tr(catalog.stages.find(s=>s.id===id)?.title)||id;
const branchLabel=id=>T(id,({'Cairo HQ':'القاهرة · المقر الرئيسي','Creative Hub USA':'الولايات المتحدة · المركز الإبداعي','Dubai':'دبي','Madinah (proposed)':'المدينة المنورة · مقترح'}[id])||id);
const baseline=['soft','security'];
const get=id=>document.getElementById(id)?.value;
const firstJob=g=>availableJobs('employee',g)[0]?.id||'';
const normalizeGrade=()=>{const choices=allowedGrades('employee',job);if(!choices.includes(grade))grade=choices[0]||'';};
const readFields=()=>{job=get('job')||job;grade=get('job-grade')||grade;branch=get('job-branch')||branch;};
function choose(r,c=null){job=r?.position_id||r?.job||'';group=groups.find(g=>g.jobs.some(j=>j.id===job))?.id||groups[0].id;job=job||firstJob(group);grade=r?.grade||'junior';normalizeGrade();branch=r?.branch||branches[0];custom=Array.isArray(c)?[...c]:null;}
const own=()=>staffOnly()?team.user?.pathway:readDraft('kad-position');
function scope(p){return p?(custom===null?p.courses:[...new Set([...baseline,...custom])]):[];}
function renderPath(p,ids,preview=false){
 if(!p)return `<p class="card">${staffOnly()?T('Ask HR to assign your position before opening courses.','يرجى تعيين وظيفتك من الموارد البشرية لفتح الدورات.'):T('Choose a position above.','اختر وظيفتك بالأعلى.')}</p>`;
 const open=p.focus.filter(id=>ids.includes(lessonCard(id)?.academy)),lessons=catalog.lessons.filter(l=>ids.includes(l.academy)),mins=lessons.reduce((n,l)=>n+l.minutes,0);
 const next=[...new Set([p.focus[1],...open])].find(id=>open.includes(id)&&!isDone(id))||lessons.find(l=>!isDone(l.id))?.id;
 const done=preview?0:lessons.filter(l=>isDone(l.id)).length;
 return `<section class="card stack l"><div class="role-head"><div><span class="tag">${esc(tr(p.group))}</span><h2>${esc(tr(p.role))}</h2><p class="soft">${esc(gradeLabel(p.grade))} · ${esc(branchLabel(preview?branch:(own()?.branch||branch)))}</p></div><span class="tag">${preview?T('Assignment preview','معاينة التعيين'):T('My learning path','مساري التعليمي')}</span></div>
 <div class="role-stats"><div><b>${number(ids.length)}</b><span>${T('Open courses','دورات متاحة')}</span></div><div><b>${number(lessons.length)}</b><span>${T('Lessons','الدروس')}</span></div><div><b>${number(Math.round(mins/60*10)/10)}</b><span>${T('Estimated hours','ساعات تقديرية')}</span></div>${preview?'':`<div><b>${number(done)}/${number(lessons.length)}</b><span>${T('Completed','مكتمل')}</span></div>`}</div>
 ${!preview&&next?`<a class="kad-path" href="#/lesson/${next}"><b>${T('One next step','خطوتك التالية')}</b><span>${esc(tr(lessonCard(next).title))}</span></a>`:''}
 <details ${preview?'open':''}><summary>${T('Full roadmap','خطة التطوير كاملة')}</summary><p>${T('Apply each lesson to a real workplace example.','طبّق كل درس على موقف عملي حقيقي.')}</p>
 ${open.map((id,i)=>{const content=`<b>${i+1} · ${esc(tr(lessonCard(id)?.title))}</b><span>${!preview&&isDone(id)?'✓':lessonCard(id)?.minutes+' '+T('min','دقيقة')}</span>`;return preview?`<div class="role-lesson">${content}</div>`:`<a class="kad-path" href="#/lesson/${id}">${content}</a>`;}).join('')||`<p class="soft">${T('Begin with the foundation courses.', 'ابدأ بالدورات الأساسية.')}</p>`}
 ${!preview&&ids.includes('lead')&&catalog.lead.some(x=>x.id===p.lead)?`<a class="btn" href="#/lead/${p.lead}">KAD LEAD · ${T('Role application','تطبيق قيادي')}</a>`:''}
 <h3>${T('Course access','الدورات المتاحة')}</h3><div class="actions">${ids.map(id=>{const a=academy(id);if(!a)return '';return preview?`<span class="tag">${esc(tr(a.title))}</span>`:`<a class="btn" href="#/academies/${id}">${esc(tr(a.title))}</a>`;}).join('')}</div></details></section>`;
}
export const page={
 title:()=>T('Position pathways','مسارات الوظائف'),
 async load(){roster=manage()?(await request('GET','/staff-paths')).people:[];selected='';choose(own(),own()?.custom);},
 view(){
 if(document.querySelector('meta[name="kad-mode"]')?.content==='personal')return `<div class="page read stack"><h1>${T('Your career roadmap','مسارك المهني')}</h1><section class="card stack"><p>${T('Your career profile is now managed in the roadmap, not this local position picker.','ملفك المهني أصبح يُدار من صفحة المسار، وليس من الاختيارات المحلية.')}</p><a class="btn primary" href="#/journey">${T('Open my roadmap','افتح مساري المهني')}</a></section></div>`;
 const g=groups.find(x=>x.id===group)||groups[0],p=pathway(own()?.job,own()?.grade),draft=pathway(job,grade),isManage=manage(),preview=isManage&&selected;
 const active=preview?scope(draft):staffOnly()?(own()?.courses||[]):p?.courses||[];
 return `<div class="page stack l"><header><span class="tag">KAD · ELEVATE</span><h1>${T('Your role at KAD','دورك في كاد')}</h1><p>${staffOnly()?T('HR controls courses. A title does not grant administrative privileges.','تحدد الموارد البشرية الدورات. المسمى لا يمنح صلاحيات إدارية.'):T('Personal preview. All courses remain available.','معاينة شخصية. تظل كل الدورات متاحة.')}</p></header>
 ${isManage||!staffOnly()?`<section class="card stack"><h2>${isManage?T('Assign a pathway','تعيين مسار لموظف'):T('Choose your position','اختر وظيفتك')}</h2>
 ${isManage?pick(T('Employee','الموظف'),'job-person',[['',T('Select employee','اختر الموظف')],...roster.map(r=>[r.id,r.name+' · '+(r.path?.position_id||r.department||'—')])],selected,'job-person'):''}
 <div class="job-grid">${pick(T('Branch','الفرع'),'job-branch',branches.map(x=>[x,branchLabel(x)]),branch,'job-branch')}
 ${pick(T('Department or discipline','القسم أو التخصص'),'job-group',groups.map(x=>[x.id,tr(x)]),group,'job-group')}
 ${pick(T('Position','الوظيفة'),'job',availableJobs('employee',g.id).map(j=>[j.id,tr(j)]),job,'job-position')}
 ${pick(T('Career grade','الدرجة المهنية'),'job-grade',allowedGrades('employee',job).map(id=>[id,gradeLabel(id)]),grade,'job-grade')}</div>
 ${preview?`<fieldset class="role-scope"><legend>${T('Course access policy','سياسة إتاحة الدورات')}</legend><label class="check"><input type="checkbox" data-change="job-custom" ${custom!==null?'checked':''}><span>${T('Customize courses for this employee','تخصيص الدورات لهذا الموظف')}</span></label><p class="small soft">${T('Soft skills and security stay enabled for every employee.','تظل المهارات الشخصية وأمن المعلومات متاحة لجميع الموظفين.')}</p>${custom===null?'':`<div class="role-checks">${catalog.academies.filter(a=>!a.team).map(a=>`<label class="check"><input type="checkbox" data-change="job-course" value="${esc(a.id)}" ${active.includes(a.id)?'checked':''} ${baseline.includes(a.id)?'disabled':''}><span>${esc(tr(a.title))}</span></label>`).join('')}</div>`}</fieldset>`:''}
 <div class="actions"><button class="btn primary" data-action="view-job" ${isManage&&!selected?'disabled':''}>${isManage?T('Save assignment','حفظ التعيين'):T('Show my pathway','اعرض مساري')}</button>
 ${isManage&&team.user.pathway?.mode==='cloud'?`<button class="btn" data-action="staff-sync">${T('Sync completion dates only','مزامنة تواريخ الإتمام فقط')}</button>`:''}</div><p role="status" id="job-status"></p></section>`:''}
 ${renderPath(preview?draft:p,active,Boolean(preview))}</div>`;
 }};
const rerender=()=>refresh({local:true,fields:false});
on({
 'change job-person':el=>{selected=el.value;const r=roster.find(r=>r.id===selected);choose(r?.path,r?.custom);return rerender();},
 'change job-group':el=>{grade=get('job-grade');branch=get('job-branch');group=el.value;job=firstJob(group);normalizeGrade();return rerender();},
 'change job-position':el=>{job=el.value;normalizeGrade();return rerender();},
 'change job-grade':el=>{grade=el.value;return rerender();},
 'change job-branch':el=>{branch=el.value;return rerender();},
 'change job-custom':el=>{custom=el.checked?[...scope(pathway(job,grade))]:null;return rerender();},
 'change job-course':el=>{if(custom!==null){custom=el.checked?[...new Set([...custom,el.value])]:custom.filter(id=>id!==el.value);}return rerender();},
 'click view-job':async(el)=>{
 readFields();const data={job,grade,branch};
 if(manage()){
 if(!selected)return toast(T('Choose an employee','اختر موظفًا'));
 el.disabled=true;try{await request('PUT','/staff-paths/'+encodeURIComponent(selected),{...data,custom});await refreshTeam();roster=(await request('GET','/staff-paths')).people;}catch(error){toast(error.message);el.disabled=false;return;}
 }else if(!staffOnly()){writeDraft('kad-position',data);}
 await rerender();toast(T('Pathway saved','تم حفظ المسار'));
 },
 'click staff-sync':async()=>{try{const result=await request('POST','/staff-sync',{});document.getElementById('job-status').textContent=T('Synced records','سجلات تمت مزامنتها')+' · '+result.count;}catch(error){toast(error.message);}}
});
