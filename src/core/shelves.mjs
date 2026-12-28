// The twelve shelves of the knowledge hub. Company articles, samples, templates, prompts and guides stand on the same ones.
export const SHELVES=[
  {id:"lessons",icon:"history",title:{en:"Lessons learned",ar:"الدروس المستفادة"},text:{en:"What projects taught us, without names",ar:"ما علمتنا إياه المشروعات دون أسماء"}},
  {id:"standards",icon:"scale",title:{en:"KAD standards",ar:"معايير كاد"},text:{en:"Agreed rules, and proposals that wait for a decision",ar:"قواعد متفق عليها ومقترحات تنتظر قرارًا"}},
  {id:"email",icon:"mail",title:{en:"Email library",ar:"مكتبة البريد"},text:{en:"Short emails for recurring situations",ar:"رسائل قصيرة لمواقف متكررة"}},
  {id:"templates",icon:"clipboard-list",title:{en:"Technical templates",ar:"النماذج الفنية"},text:{en:"Forms for engineering and site",ar:"نماذج للهندسة والموقع"}},
  {id:"rfi",icon:"circle-help",title:{en:"RFI library",ar:"مكتبة الاستفسارات"},text:{en:"Questions that can be answered, and complete answers",ar:"أسئلة يمكن الرد عليها وردود كاملة"}},
  {id:"coordination",icon:"layers",title:{en:"Coordination guidelines",ar:"إرشادات التنسيق"},text:{en:"Meetings, interfaces and inputs between disciplines",ar:"الاجتماعات والواجهات والمدخلات بين التخصصات"}},
  {id:"qaqc",icon:"list-checks",title:{en:"QA/QC checklists",ar:"قوائم ضبط الجودة"},text:{en:"Checks before something leaves the office",ar:"مراجعات قبل خروج أي شيء من المكتب"}},
  {id:"handover",icon:"package-check",title:{en:"Project handover",ar:"تسليم المشروعات"},text:{en:"Phases, absences and changes of the team",ar:"المراحل والغياب وتغيير الفريق"}},
  {id:"prompts",icon:"brain-circuit",title:{en:"AI prompt library",ar:"مكتبة أوامر الذكاء الاصطناعي"},text:{en:"Tested structures with a data class",ar:"صيغ مجربة مع تصنيف البيانات"}},
  {id:"management",icon:"briefcase",title:{en:"Management toolkit",ar:"أدوات الإدارة"},text:{en:"Workload, one-to-ones, risks and plans",ar:"حجم العمل واللقاءات الفردية والمخاطر والخطط"}},
  {id:"leadership",icon:"compass",title:{en:"Leadership resources",ar:"موارد القيادة"},text:{en:"Delegation, feedback and trust",ar:"التفويض والملاحظات والثقة"}},
  {id:"decisions",icon:"git-compare",title:{en:"Project decision templates",ar:"نماذج قرارات المشروع"},text:{en:"Options, changes and records of decisions",ar:"البدائل والتغييرات وسجلات القرارات"}}
];
export const SHELF_IDS=SHELVES.map(s=>s.id),shelf=id=>SHELVES.find(s=>s.id===id);
// Where things stand that existed before the shelves.
export const TEMPLATE_SHELF={rfi:"rfi","rfi-reply":"rfi","submittal-review":"templates","site-observation":"templates","handover-check":"handover","change-request":"decisions","decision-log":"decisions",decision:"decisions","business-case":"decisions","project-charter":"management","risk-register":"management","weekly-update":"management","meeting-minutes":"coordination",meeting:"coordination","lessons-learned":"lessons","process-map":"management","automation-check":"management","ai-use-record":"prompts","one-to-one":"management","onboarding-checkin":"management",manual:"leadership",reflection:"leadership",pause:"leadership","speak-up":"leadership",delegation:"leadership",feedback:"leadership",agreement:"leadership"};
export const GUIDE_SHELF={"guide-first-visit":"qaqc","guide-revision-day":"handover","guide-meeting-rules":"coordination","guide-ai-start":"prompts","guide-ai-limits":"prompts","guide-excel-check":"qaqc","guide-power-tools":"management","guide-model-exchange":"coordination","guide-common-errors":"qaqc","guide-lesson-example":"lessons","guide-standards":"standards","guide-client-words":"email"};
const CATEGORY_SHELF={lesson:"lessons",mistake:"lessons",project:"lessons",case:"lessons",workshop:"lessons",recording:"lessons",practice:"standards",procedure:"standards",reference:"standards",standard:"standards",faq:"standards",template:"templates",software:"coordination",ai:"prompts"};
export const shelfOf=article=>SHELF_IDS.includes(article.section)?article.section:CATEGORY_SHELF[article.category]||"lessons";
// "due" once the review date has passed. Such an article stays readable and says so.
export const freshness=(reviewAt,today)=>!reviewAt?"open":reviewAt<today?"due":"ok";
