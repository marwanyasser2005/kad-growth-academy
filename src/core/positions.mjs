// Job families are independent of access permissions and reporting lines.
// source: C chart, K supplied by KAD, W prior work, P proposed split.
const text = `
executive|C|Leadership & branches|القيادة والفروع|lead business data|lead-scale lead-succession dat-decide|Principal / Founder:المؤسس والمدير الرئيسي,Senior Partner:شريك أول,General Manager:مدير عام,VP & CTO:نائب الرئيس والمدير التقني,Director of Operations:مدير العمليات,Director:مدير قطاع
bd|C|Business Development|تطوير الأعمال|business pm|biz-needs biz-proposals biz-commercial|Business Development Lead:مسؤول تطوير الأعمال,BD Specialist:أخصائي تطوير الأعمال,BD Support:دعم تطوير الأعمال
marketing|C|Marketing & Commercial|التسويق والشؤون التجارية|business data|biz-network biz-commercial dat-story|Marketing Lead:مسؤول التسويق,Commercial Lead:مسؤول الشؤون التجارية,Marketing Specialist:أخصائي تسويق
architecture|C|Architecture|العمارة|practice digital aieng|craft-brief craft-coordination epp-design-review|Architect:معماري,Designer:مصمم
interior|C|Interior Design|التصميم الداخلي|practice digital aieng|craft-brief epp-submittals epp-change|Interior Architect:معماري داخلي,Interior Designer:مصمم داخلي
urban|C|Urban & Master Planning|التخطيط والتصميم العمراني|practice pm data|craft-stages craft-brief pm-risk|Urban Design Manager:مدير التصميم العمراني,Urban Designer:مصمم عمراني,Master Planner:مخطط عمراني
landscape|C|Landscape|اللاندسكيب|practice digital aieng|craft-sustainability craft-coordination epp-boq|Landscape Architect:معماري لاندسكيب,Landscape Engineer:مهندس لاندسكيب
electrical|C|Electrical & ELV · MEP|الكهرباء والتيار الخفيف|practice digital aieng|craft-coordination aie-requirements epp-submittals|Electrical Engineer:مهندس كهرباء,ELV Engineer:مهندس تيار خفيف
mechanical|C|Mechanical · MEP|الميكانيكا|practice digital aieng|craft-checking craft-coordination aie-rfi|Mechanical Engineer:مهندس ميكانيكا,HVAC Engineer:مهندس تكييف,Public Health Engineer:مهندس صحي
mep|C|MEP coordination|تنسيق الكهروميكانيكا|practice digital pm|craft-information dig-review pm-delay|MEP Coordinator:منسق كهروميكانيكا
structure|C|Structural Engineering|الهندسة الإنشائية|practice digital aieng|craft-checking epp-change aie-revisions|Structural Engineer:مهندس إنشائي,Structural Designer:مصمم إنشائي
supervision|C|Site Supervision & Construction|الإشراف والتنفيذ|practice pm|craft-site epp-ncr epp-handover|Site Manager:مدير موقع,Site Engineer:مهندس موقع,Supervisor:مشرف,Site Support:دعم الموقع
quality|C|Quality & Tendering · QA/QC|الجودة والمناقصات|practice data pm|craft-checking pm-quality dat-cause|Head of Quality & Tendering:رئيس الجودة والمناقصات,QA Engineer:مهندس ضمان الجودة,QC Engineer:مهندس ضبط الجودة
tendering|C|Tendering & Proposals|المناقصات والعروض|business practice aieng|craft-tender biz-proposals aie-requirements|Tender Engineer:مهندس مناقصات,Proposal Specialist:أخصائي عروض
cost|C|Estimation & Cost|التقدير والتكلفة|practice data digital|craft-cost epp-boq dig-excel|Estimator:مهندس تسعير,Quantity Surveyor:مهندس حصر
document-control|C|Document Control|ضبط المستندات|digital practice|dig-files craft-information epp-handover|Document Controller:مسؤول ضبط المستندات
finance|C|Finance & Accounting|المالية والحسابات|digital data business|dig-excel dat-quality dig-approval|Accountant:محاسب,Financial Analyst:محلل مالي,Finance Manager:مدير مالي
hr|C|Human Resources|الموارد البشرية|data onboarding lead|onb-mentor dat-kpi ldr-performance|HR Specialist:أخصائي موارد بشرية,Learning Coordinator:منسق تدريب,HR Manager:مدير الموارد البشرية
it|K|IT Department|تكنولوجيا المعلومات|digital security data|sec-incidents dig-cloud dig-monitoring|IT Support:دعم تقني,System Administrator:مسؤول أنظمة,Network Engineer:مهندس شبكات,IT Manager:مدير تكنولوجيا المعلومات
ai-digital|K|AI & Digital Transformation|الذكاء الاصطناعي والتحول الرقمي|ai aieng digital data innovation|ai-data-classes ai-feasibility dig-process-map adapt-experiments|AI Expert:خبير ذكاء اصطناعي,AI Engineer:مهندس ذكاء اصطناعي,Automation Specialist:أخصائي أتمتة,Digital Transformation Lead:قائد التحول الرقمي
communications|C|Communications|الاتصالات المؤسسية|business digital|soft-email biz-complaints dig-inbox|Communications Specialist:أخصائي اتصال مؤسسي
support|C|Administration & Support|الإدارة والدعم|digital onboarding business|dig-inbox dig-files deliver-internal-service|Administrator:مسؤول إداري,Support Officer:موظف دعم
legal|C|Legal Affairs|الشؤون القانونية|practice business|biz-commercial craft-ethics epp-change|Legal Officer:أخصائي قانوني
roads|W|Roads & Traffic|الطرق والمرور|practice digital data|craft-coordination dig-review dat-quality|Roads Engineer:مهندس طرق,Traffic Engineer:مهندس مرور
infrastructure|W|Infrastructure & Utilities|البنية التحتية والمرافق|practice digital aieng|craft-coordination craft-information aie-rfi|Infrastructure Engineer:مهندس بنية تحتية,Wet Utilities Engineer:مهندس شبكات رطبة,Dry Utilities Engineer:مهندس شبكات جافة
pm|W|Project Management|إدارة المشروعات|pm lead business|deliver-scope pm-delay lead-delegate|Project Manager:مدير مشروع,Project Coordinator:منسق مشروع
planning|P|Planning & Scheduling|التخطيط الزمني|pm data|pm-schedule pm-progress dat-charts|Planning Engineer:مهندس تخطيط زمني
contracts|W|Contracts|العقود|business pm practice|deliver-scope epp-change biz-commercial|Contracts Engineer:مهندس عقود,Contract Administrator:مسؤول عقود
bim|P|BIM coordination|تنسيق نمذجة المعلومات|digital practice aieng|dig-bim dig-exchange aie-bim|BIM Coordinator:منسق نمذجة المعلومات,BIM Modeler:أخصائي نمذجة
realestate|P|Real estate studies|الدراسات العقارية|data business|biz-needs dat-decide dat-story|Real Estate Analyst:محلل عقاري
`;
export const branches=['Cairo HQ','Creative Hub USA','Dubai','Madinah (proposed)'];
const pair=([en,ar])=>({en,ar});
export const groups=text.trim().split('\n').map(line=>{
 const [id,source,en,ar,courses,focus,titles]=line.split('|'),jobs=titles.split(',');
 const engineering='architecture interior urban landscape electrical mechanical mep structure supervision roads infrastructure bim'.split(' ').includes(id);
 if(engineering)jobs.push('Draftsperson:رسام هندسي','Team Leader:قائد فريق','Department Manager:مدير قسم','Project Manager:مدير مشروع');
 else if(id!=='executive')jobs.push('Section Head:رئيس وحدة','Department Head:رئيس قسم');
 return {id,source,en,ar,courses:courses.split(' '),focus:focus.split(' '),jobs:jobs.map(t=>({...pair(t.split(':')),id:id+'_'+t.split(':')[0].toLowerCase().replace(/[^a-z]+/g,'-')}))};
});
export const grades=['intern','junior','intermediate','senior','team-leader','section-head','department-manager','director'];
export function pathway(job,grade){
 const group=groups.find(g=>g.jobs.some(j=>j.id===job));
 if(!group||!grades.includes(grade))return null;
 const role=group.jobs.find(j=>j.id===job),title=role.en;
 const lead=title.startsWith('Principal')?'principal':title==='Project Manager'?'project-manager':/Head of|Department (Head|Manager)/.test(title)?'department-head':title==='Team Leader'?'team-leader':title==='Section Head'?'section-head':group.id==='executive'?'director':({'intern':'junior','department-manager':'department-head'}[grade]||grade);
 const management=['team-leader','department-head','section-head','director','principal','project-manager'].includes(lead);
 const unique=x=>[...new Set(x)];
 const courses=unique(['soft','security',...group.courses,...(management?['lead']:[]),...(title==='Draftsperson'?['digital']:[]),...(lead==='project-manager'?['pm']:[]),...(['intern','junior'].includes(grade)?['onboarding']:[])]);
 const focus=unique([...(management?['lead-delegate']:grade==='senior'?['connect-recommend']:['soft-email']),...(title==='Draftsperson'?['dig-files','dig-review']:title==='Project Manager'?['deliver-scope','pm-risk']:title==='AI Expert'?['ai-accountability','ai-rag']:[]),...group.focus,'sec-sharing']);
 return {job,grade,role,group,lead,courses,focus};
}
