// The onboarding taxonomy is deliberately stricter than the legacy learning-position directory.
// KAD HR must confirm these proposed job families and grades before institutional rollout.
import {groups,grades,pathway} from './positions.mjs';
const pair=(en,ar)=>({en,ar});
export const gradeNames=Object.fromEntries(grades.map((id,i)=>[id,pair(['Intern','Junior','Intermediate','Senior','Team leader','Section head','Department manager','Director'][i],['متدرب','مبتدئ','متوسط الخبرة','أول / خبير','قائد فريق','رئيس وحدة','مدير قسم','مدير قطاع'][i])]));
export const divisions=[
 {id:'design',...pair('Design & engineering','التصميم والهندسة'),departments:['architecture','interior','urban','landscape','electrical','mechanical','mep','structure','roads','infrastructure','bim']},
 {id:'delivery',...pair('Project delivery & controls','تنفيذ وإدارة المشروعات'),departments:['supervision','quality','tendering','cost','document-control','pm','planning','contracts']},
 {id:'business',...pair('Business & corporate services','الأعمال والخدمات المؤسسية'),departments:['bd','marketing','finance','hr','communications','support','legal','realestate']},
 {id:'technology',...pair('Information systems & innovation','نظم المعلومات والابتكار'),departments:['it','ai-digital']},
 {id:'leadership',...pair('Executive leadership','القيادة التنفيذية'),departments:['executive']}
];
// Leadership titles are not trainee options, and grades for those titles are fixed.
const leadershipGrades={
 'Principal / Founder':'director','Senior Partner':'director','General Manager':'director','VP & CTO':'director','Director of Operations':'director','Director':'director',
 'Business Development Lead':'team-leader','Marketing Lead':'team-leader','Commercial Lead':'team-leader','Urban Design Manager':'department-manager','Site Manager':'section-head','Supervisor':'team-leader','Head of Quality & Tendering':'department-manager','Finance Manager':'department-manager','HR Manager':'department-manager','IT Manager':'department-manager','Digital Transformation Lead':'team-leader','Project Manager':'department-manager',
 'Team Leader':'team-leader','Department Manager':'department-manager','Section Head':'section-head','Department Head':'department-manager'
};
const technicalGrades=['junior','intermediate','senior'];
// These labels describe a practice area, not an appointment or job offer.
const specializations={
 'BD Specialist':pair('Business development & opportunity research','تطوير الأعمال ودراسة الفرص'), 'BD Support':pair('Business development support','دعم تطوير الأعمال'),
 'Marketing Specialist':pair('Marketing & market research','التسويق وأبحاث السوق'), 'Architect':pair('Architectural design','التصميم المعماري'), 'Designer':pair('Architectural design & documentation','التصميم المعماري والتوثيق'), 'Draftsperson':pair('Technical drawings & documentation','الرسم الهندسي والتوثيق'),
 'Interior Architect':pair('Interior architecture','العمارة الداخلية'), 'Interior Designer':pair('Interior design','التصميم الداخلي'), 'Urban Designer':pair('Urban design','التصميم العمراني'), 'Master Planner':pair('Master planning','التخطيط العام'),
 'Landscape Architect':pair('Landscape design','تصميم اللاندسكيب'), 'Landscape Engineer':pair('Landscape engineering','هندسة اللاندسكيب'), 'Electrical Engineer':pair('Electrical systems','الأنظمة الكهربائية'), 'ELV Engineer':pair('Low-current systems','أنظمة التيار الخفيف'), 'Mechanical Engineer':pair('Mechanical systems','الأنظمة الميكانيكية'), 'HVAC Engineer':pair('HVAC systems','أنظمة التكييف والتهوية'), 'Public Health Engineer':pair('Plumbing & public health systems','الأنظمة الصحية وشبكات المياه'), 'MEP Coordinator':pair('MEP coordination practice','أساسيات تنسيق الكهروميكانيكا'),
 'Structural Engineer':pair('Structural engineering','الهندسة الإنشائية'), 'Structural Designer':pair('Structural design','التصميم الإنشائي'), 'Site Engineer':pair('Site engineering','هندسة الموقع'), 'Site Support':pair('Site documentation & support','دعم وتوثيق أعمال الموقع'), 'QA Engineer':pair('Quality assurance','ضمان الجودة'), 'QC Engineer':pair('Quality control','ضبط الجودة'), 'Tender Engineer':pair('Tender preparation','إعداد المناقصات'), 'Proposal Specialist':pair('Proposal development','إعداد العروض'), 'Estimator':pair('Cost estimation','تقدير التكلفة'), 'Quantity Surveyor':pair('Quantity surveying','حصر الكميات'), 'Document Controller':pair('Document control','ضبط المستندات'),
 'Accountant':pair('Accounting practice','المحاسبة العملية'), 'Financial Analyst':pair('Financial analysis','التحليل المالي'), 'HR Specialist':pair('Human resources operations','عمليات الموارد البشرية'), 'Learning Coordinator':pair('Learning & development','التعلم والتطوير'), 'IT Support':pair('IT support','الدعم التقني'), 'System Administrator':pair('Systems administration','إدارة الأنظمة'), 'Network Engineer':pair('Network engineering','هندسة الشبكات'), 'AI Expert':pair('Applied AI & evaluation','تطبيقات الذكاء الاصطناعي وتقييمها'), 'AI Engineer':pair('AI engineering & implementation','هندسة وتنفيذ حلول الذكاء الاصطناعي'), 'Automation Specialist':pair('Workflow automation','أتمتة سير العمل'),
 'Communications Specialist':pair('Corporate communication','الاتصال المؤسسي'), 'Administrator':pair('Administrative operations','العمليات الإدارية'), 'Support Officer':pair('Administrative support','الدعم الإداري'), 'Legal Officer':pair('Legal documentation & practice','الممارسة القانونية والتوثيق'), 'Roads Engineer':pair('Road design','تصميم الطرق'), 'Traffic Engineer':pair('Traffic engineering','هندسة المرور'), 'Infrastructure Engineer':pair('Infrastructure systems','أنظمة البنية التحتية'), 'Wet Utilities Engineer':pair('Wet utility networks','شبكات المرافق الرطبة'), 'Dry Utilities Engineer':pair('Dry utility networks','شبكات المرافق الجافة'), 'Project Coordinator':pair('Project coordination','تنسيق المشروعات'), 'Planning Engineer':pair('Planning & scheduling','التخطيط والجدولة'), 'Contracts Engineer':pair('Engineering contracts','العقود الهندسية'), 'Contract Administrator':pair('Contract administration','إدارة العقود'), 'BIM Coordinator':pair('BIM coordination','تنسيق نمذجة المعلومات'), 'BIM Modeler':pair('BIM modeling','نمذجة معلومات المباني'), 'Real Estate Analyst':pair('Real estate research','الدراسات العقارية')
};
export const findRole=job=>{const g=groups.find(g=>g.jobs.some(j=>j.id===job));const role=g?.jobs.find(j=>j.id===job);return role?{group:g,role}:null;};
const leader=role=>Object.hasOwn(leadershipGrades,role.en);
export function allowedGrades(path,job){
 const found=findRole(job);if(!found)return [];
 const {group,role}=found;
 // Project management is a dedicated family for new profiles, not a generic option in every section.
 if(role.en==='Project Manager'&&group.id!=='pm')return [];
 if(path==='student'||path==='graduate') return group.id!=='executive'&&!leader(role)&&specializations[role.en]?[path==='student'?'intern':'junior']:[];
 if(path!=='employee')return [];
 return leader(role)?[leadershipGrades[role.en]]:technicalGrades;
}
export function availableDivisions(path){return divisions.filter(d=>availableDepartments(path,d.id).length);}
export function availableDepartments(path,division){const d=divisions.find(x=>x.id===division);return (d?.departments||[]).map(id=>groups.find(g=>g.id===id)).filter(g=>g&&availableJobs(path,g.id).length);}
export function availableJobs(path,group){return (groups.find(g=>g.id===group)?.jobs||[]).filter(j=>allowedGrades(path,j.id).length);}
export function roleLabel(path,role){return path==='employee'?role:(specializations[role.en]||role);}
export function priorityOptions(path,job,grade){
 const p=pathway(job,grade);if(!p||!allowedGrades(path,job).includes(grade))return {};
 if(path==='student')return {communication:pair('Workplace communication & employability','التواصل المهني والجاهزية لسوق العمل'),digital:pair('Digital work fundamentals','أساسيات العمل الرقمي'),ai:pair('Safe AI fundamentals','أساسيات الاستخدام الآمن للذكاء الاصطناعي')};
 if(path==='graduate')return {communication:pair('Professional delivery & handover','التسليم المهني وعرض الأعمال'),digital:pair('Digital workflow in your discipline','سير العمل الرقمي في تخصصك'),ai:pair('Applied AI with professional verification','تطبيق الذكاء الاصطناعي والتحقق من النتائج')};
 if(leader(p.role))return {communication:pair('Team leadership & feedback','قيادة الفريق والتغذية الراجعة'),digital:pair('Process measurement & transformation','قياس العمليات والتحول الرقمي'),ai:pair('Responsible AI adoption & governance','تبنّي الذكاء الاصطناعي والحوكمة')};
 const business=divisions.find(d=>d.id==='business').departments.includes(p.group.id);
 const technology=divisions.find(d=>d.id==='technology').departments.includes(p.group.id);
 return {communication:business?pair('Client & stakeholder communication','التواصل مع العملاء وأصحاب المصلحة'):pair('Coordination & technical communication','التنسيق والتواصل المهني'),digital:technology?pair('Automation, systems & measurable delivery','الأتمتة والأنظمة وقياس التسليم'):pair('Digital productivity & workflow quality','الإنتاجية الرقمية وجودة سير العمل'),ai:technology?pair('AI implementation, evaluation & safety','تنفيذ وتقييم وأمان الذكاء الاصطناعي'):pair('AI-assisted work with human review','تطبيق الذكاء الاصطناعي مع المراجعة البشرية')};
}
export function validProfile(j){return !!j&&allowedGrades(j.path,j.job).includes(j.grade)&&Object.hasOwn(priorityOptions(j.path,j.job,j.grade),j.goal)&&(j.path==='student'?[30,45,60].includes(j.days):j.days==null);}
export function validIntake(j){const d=divisions.find(d=>d.id===j.division),found=findRole(j.job);return validProfile(j)&&!!d&&d.departments.includes(j.department)&&found?.group.id===j.department;}
