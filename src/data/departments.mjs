import {pair} from "./depth/format.mjs";
// Disciplines follow the services KADesigns lists publicly (kadesigns-eg.com). They are learning areas,
// not an official organization chart. Lenses connect each track to daily work in the discipline.
const departmentData=[
 {id:"architecture",icon:"grid",title:["Architecture","العمارة"],
  focus:["Lead the design idea from brief to site, and hold the disciplines together.","قيادة فكرة التصميم من الموجز إلى الموقع وربط التخصصات معًا."],
  interfaces:["Structure, MEP, Interiors, Landscape, Site Supervision","الإنشائي، MEP، الديكور، اللاندسكيب، الإشراف"],
  skills:[
   ["I turn client wishes into written, testable criteria.","أحوّل رغبات العميل إلى معايير مكتوبة قابلة للاختبار."],
   ["I agree structural and service zones before detailing.","أتفق على مناطق الإنشائي والخدمات قبل التفصيل."],
   ["I check area, levels, escape and access before every issue.","أراجع المساحات والمناسيب والهروب والوصول قبل كل إصدار."],
   ["I present options with honest trade-offs.","أعرض البدائل بمفاضلات صادقة."],
   ["I explain why a critical detail matters to the site team.","أشرح لفريق الموقع أهمية التفصيلة الحرجة."]],
  path:["craft-brief","craft-stages","craft-coordination","connect-recommend","craft-checking","deliver-scope","craft-sustainability","craft-cost","deliver-handover","solve-options"],
  lens:{lead:["Use your next design review to practice this.","طبّق هذا في مراجعة التصميم القادمة."],connect:["Try it in the next client presentation or comment meeting.","جرّبه في عرض العميل أو اجتماع الملاحظات القادم."],solve:["Apply it to one plan or façade issue that keeps returning.","طبّقه على مشكلة متكررة في مخطط أو واجهة."],deliver:["Apply it to the sheets other disciplines wait for.","طبّقه على اللوحات التي تنتظرها التخصصات الأخرى."],adapt:["Link it to one tool or detail type you use every week.","اربطه بأداة أو تفصيلة تستخدمها أسبوعيًا."],craft:["Use the architectural package you are working on now.","استخدم الحزمة المعمارية التي تعمل عليها الآن."]}},
 {id:"interior",icon:"star",title:["Interior Design","التصميم الداخلي"],
  focus:["Shape how people experience the space, with finishes and furniture that can be bought, built and maintained.","تشكيل تجربة الناس للمكان بتشطيبات وأثاث يمكن شراؤها وتنفيذها وصيانتها."],
  interfaces:["Architecture, MEP, suppliers, client brand team","العمارة، MEP، الموردون، فريق العلامة لدى العميل"],
  skills:[
   ["I connect every material choice to use, cleaning and budget.","أربط كل اختيار مادة بالاستخدام والتنظيف والميزانية."],
   ["I coordinate ceilings with lighting, air and sprinklers.","أنسّق الأسقف مع الإنارة والهواء والرشاشات."],
   ["I keep the finishes schedule equal to the drawings.","أحافظ على تطابق جدول التشطيبات مع الرسومات."],
   ["I show samples and mood images for what they are.","أعرض العينات وصور الإلهام على حقيقتها."],
   ["I record client selections with dates and names.","أسجل اختيارات العميل بالتاريخ والاسم."]],
  path:["craft-brief","connect-listen","connect-recommend","craft-coordination","craft-tender","craft-cost","deliver-scope","deliver-close-loop","craft-ethics"],
  lens:{lead:["Practice it when you guide a finishes or furniture package.","طبّقه عند قيادة حزمة تشطيبات أو أثاث."],connect:["Try it when a client changes a material or a mood.","جرّبه عندما يغيّر العميل مادة أو طابعًا."],solve:["Apply it to one ceiling, joinery or sample problem.","طبّقه على مشكلة سقف أو نجارة أو عينة."],deliver:["Apply it to the finishes schedule and sample approvals.","طبّقه على جدول التشطيبات واعتماد العينات."],adapt:["Link it to a new material, supplier or visualization tool.","اربطه بمادة أو مورد أو أداة إظهار جديدة."],craft:["Use one room and follow it through every document.","اختر غرفة واحدة وتتبعها في كل المستندات."]}},
 {id:"urban",icon:"compass",title:["Urban & Master Planning","التخطيط العمراني والمخطط العام"],
  focus:["Balance land use, movement, phasing and value across whole communities, with care for views, tourism and heritage.","موازنة استخدامات الأراضي والحركة والمراحل والقيمة في مجتمعات كاملة، مع مراعاة الإطلالات والسياحة والتراث."],
  interfaces:["Infrastructure, Landscape, Real Estate, authorities, developers","البنية التحتية، اللاندسكيب، التطوير العقاري، الجهات، المطورون"],
  skills:[
   ["I keep one controlled land-use and area table.","أحافظ على جدول واحد معتمد للاستخدامات والمساحات."],
   ["I test roads, walking and services with Infrastructure early.","أختبر الطرق والمشي والمرافق مع البنية التحتية مبكرًا."],
   ["I test visual and heritage impact before the layout is fixed.","أختبر الأثر البصري والتراثي قبل تثبيت المخطط."],
   ["I plan phases that work on their own.","أخطط مراحل يمكن أن تعمل كل منها بمفردها."],
   ["I record assumptions behind density and parking numbers.","أسجل الافتراضات وراء أرقام الكثافة ومواقف السيارات."]],
  path:["craft-brief","solve-frame","solve-options","craft-sustainability","connect-negotiate","craft-stages","craft-information","lead-strategy","connect-recommend"],
  lens:{lead:["Practice it when several teams depend on one master plan.","طبّقه عندما تعتمد فرق عدة على مخطط عام واحد."],connect:["Try it when you explain density, roads or phasing to a client.","جرّبه عند شرح الكثافة أو الطرق أو المراحل للعميل."],solve:["Apply it to one conflict between area, movement and open space.","طبّقه على تعارض بين المساحة والحركة والفراغ المفتوح."],deliver:["Apply it to the area table and the phase boundaries.","طبّقه على جدول المساحات وحدود المراحل."],adapt:["Link it to a GIS, data or public-space skill.","اربطه بمهارة GIS أو بيانات أو فراغ عام."],craft:["Use one zone of the master plan as your example.","استخدم منطقة واحدة من المخطط العام كمثال."]}},
 {id:"landscape",icon:"sun",title:["Landscape","تنسيق الحدائق (اللاندسكيب)"],
  focus:["Create outdoor places people use, with planting and water choices that suit the climate.","ابتكار أماكن خارجية يستخدمها الناس باختيارات زراعة ومياه تناسب المناخ."],
  interfaces:["Architecture, Infrastructure, MEP, Structure over podiums","العمارة، البنية التحتية، MEP، الإنشائي فوق الأسقف"],
  skills:[
   ["I coordinate finished levels and drainage before planting.","أنسّق المناسيب والصرف قبل الزراعة."],
   ["I choose planting by water, shade and maintenance.","أختار النباتات حسب المياه والظل والصيانة."],
   ["I share soil depth and loads with Structure.","أشارك عمق التربة والأحمال مع الإنشائي."],
   ["I design for shade and night use, not only for photos.","أصمم للظل والاستخدام الليلي وليس للصور فقط."],
   ["I give the maintenance team clear information.","أقدم لفريق الصيانة معلومات واضحة."]],
  path:["craft-sustainability","craft-coordination","solve-root-cause","deliver-handover","craft-cost","connect-updates","craft-site","adapt-experiments"],
  lens:{lead:["Practice it on one shared outdoor zone.","طبّقه على منطقة خارجية مشتركة."],connect:["Try it when you explain planting or water choices.","جرّبه عند شرح اختيارات الزراعة أو المياه."],solve:["Apply it to a drainage, shade or plant-loss problem.","طبّقه على مشكلة صرف أو ظل أو فقد نباتات."],deliver:["Apply it to levels, irrigation and soil information.","طبّقه على المناسيب والري وبيانات التربة."],adapt:["Link it to native planting or an irrigation trial.","اربطه بالنباتات المحلية أو تجربة ري."],craft:["Use one garden, from idea to maintenance.","استخدم حديقة واحدة من الفكرة إلى الصيانة."]}},
 {id:"structure",icon:"layers",title:["Structural Engineering","الهندسة الإنشائية"],
  focus:["Protect safety while supporting the architectural idea and an efficient build.","حماية السلامة مع دعم الفكرة المعمارية وكفاءة التنفيذ."],
  interfaces:["Architecture, MEP, Infrastructure, Site Supervision, contractor","العمارة، MEP، البنية التحتية، الإشراف، المقاول"],
  skills:[
   ["I state assumptions for soil, loads and codes in writing.","أكتب افتراضات التربة والأحمال والأكواد بوضوح."],
   ["I explain limits early and offer alternatives.","أوضح الحدود مبكرًا وأقدم بدائل."],
   ["I have critical calculations independently checked.","أطلب مراجعة مستقلة للحسابات الحرجة."],
   ["I coordinate openings with MEP before issue.","أنسّق الفتحات مع الـMEP قبل الإصدار."],
   ["I answer site questions with a reference and a sketch.","أجيب أسئلة الموقع بمرجع ورسم توضيحي."]],
  path:["solve-judgment","craft-checking","craft-coordination","craft-ethics","lead-conflict","craft-information","craft-site","craft-cost","deliver-handover"],
  lens:{lead:["Practice it when you review a junior engineer’s model.","طبّقه عند مراجعة نموذج مهندس مبتدئ."],connect:["Try it when you explain a structural limit to an architect.","جرّبه عند شرح حد إنشائي لمعماري."],solve:["Apply it to one span, opening or load assumption.","طبّقه على بحر أو فتحة أو افتراض حمل."],deliver:["Apply it to the information Architecture and MEP need from you.","طبّقه على ما تحتاجه العمارة والـMEP منك."],adapt:["Link it to a software check or a new system.","اربطه بمراجعة برنامج أو نظام جديد."],craft:["Use one critical element and its check record.","استخدم عنصرًا حرجًا وسجل مراجعته."]}},
 {id:"mep",icon:"settings",title:["MEP Engineering","الهندسة الكهروميكانيكية MEP"],
  focus:["Deliver comfort, safety and efficiency inside spaces that others also need.","توفير الراحة والسلامة والكفاءة داخل مساحات يحتاجها الآخرون أيضًا."],
  interfaces:["Architecture, Structure, Interiors, Infrastructure, authorities","العمارة، الإنشائي، الديكور، البنية التحتية، الجهات"],
  skills:[
   ["I give early space needs for plant rooms, shafts and ceilings.","أحدد مبكرًا احتياجات غرف المعدات والمناور والأسقف."],
   ["I keep access for operation and maintenance.","أحافظ على مساحة التشغيل والصيانة."],
   ["I show how design choices change loads and running cost.","أوضح أثر قرارات التصميم على الأحمال وتكلفة التشغيل."],
   ["I coordinate mechanical, electrical, plumbing and fire together.","أنسّق الميكانيكا والكهرباء والسباكة والحريق معًا."],
   ["I review equipment submittals against performance.","أراجع اعتمادات المعدات مقابل الأداء المطلوب."]],
  path:["craft-coordination","lead-conflict","craft-sustainability","craft-checking","craft-site","connect-updates","craft-cost","craft-information","solve-root-cause"],
  lens:{lead:["Practice it when mechanical, electrical and plumbing must agree.","طبّقه عندما يجب أن تتفق الميكانيكا والكهرباء والسباكة."],connect:["Try it when you ask for ceiling height or shaft space.","جرّبه عند طلب ارتفاع سقف أو مساحة منور."],solve:["Apply it to one noise, comfort or clash problem.","طبّقه على مشكلة ضوضاء أو راحة أو تعارض."],deliver:["Apply it to load data and builders’ work openings.","طبّقه على بيانات الأحمال وفتحات الأعمال المدنية."],adapt:["Link it to an energy model or a new equipment type.","اربطه بنموذج طاقة أو نوع معدات جديد."],craft:["Use one congested ceiling or plant room.","استخدم سقفًا مزدحمًا أو غرفة معدات."]}},
 {id:"infrastructure",icon:"arrows",title:["Infrastructure","البنية التحتية"],
  focus:["Connect sites to roads, water, drainage, power and telecom in the right order.","ربط المواقع بالطرق والمياه والصرف والكهرباء والاتصالات بالترتيب الصحيح."],
  interfaces:["Urban Planning, Landscape, MEP, utility authorities","التخطيط العمراني، اللاندسكيب، MEP، جهات المرافق"],
  skills:[
   ["I confirm utility connection data with its source.","أتأكد من بيانات توصيل المرافق من مصدرها."],
   ["I coordinate corridors and levels before detailing.","أنسّق مسارات الخدمات والمناسيب قبل التفصيل."],
   ["I plan networks that match the project phases.","أخطط شبكات تناسب مراحل المشروع."],
   ["I track authority comments until they close.","أتابع ملاحظات الجهات حتى تُغلق."],
   ["I show the effect of changes on networks quickly.","أوضح بسرعة أثر التغييرات على الشبكات."]],
  path:["craft-information","craft-coordination","solve-frame","deliver-close-loop","connect-updates","craft-tender","craft-site","deliver-priorities"],
  lens:{lead:["Practice it when one network affects several plots.","طبّقه عندما تؤثر شبكة واحدة على عدة قطع."],connect:["Try it in your next message to a utility authority.","جرّبه في رسالتك القادمة إلى جهة مرافق."],solve:["Apply it to one level, capacity or corridor conflict.","طبّقه على تعارض منسوب أو سعة أو مسار."],deliver:["Apply it to connection points and phase dates.","طبّقه على نقاط التوصيل ومواعيد المراحل."],adapt:["Link it to a modelling or surveying skill.","اربطه بمهارة نمذجة أو مساحة."],craft:["Use one road section with all of its services.","استخدم قطاع طريق واحد بكل خدماته."]}},
 {id:"supervision",icon:"shield",title:["Site Supervision","الإشراف على التنفيذ"],
  focus:["Protect design intent, quality and safety where the building is actually made.","حماية هدف التصميم والجودة والسلامة حيث يُبنى المشروع فعلًا."],
  interfaces:["Contractor, design disciplines, client, Project Management","المقاول، تخصصات التصميم، العميل، إدارة المشروعات"],
  skills:[
   ["I confirm site instructions in writing the same day.","أؤكد تعليمات الموقع كتابةً في اليوم نفسه."],
   ["I inspect against current drawings and specifications.","أفحص وفق الرسومات والمواصفات الحالية."],
   ["I stop unsafe or non-conforming work through the right route.","أوقف العمل غير الآمن أو غير المطابق عبر المسار الصحيح."],
   ["I report facts with dates, places and photos.","أوثق الوقائع بالتاريخ والمكان والصور."],
   ["I return site lessons to the design team.","أنقل دروس الموقع إلى فريق التصميم."]],
  path:["craft-site","craft-ethics","craft-information","lead-feedback","solve-root-cause","connect-negotiate","deliver-close-loop","adapt-pressure","deliver-handover"],
  lens:{lead:["Practice it in your next site walk with the contractor.","طبّقه في جولتك القادمة مع المقاول."],connect:["Try it in the next site meeting or inspection comment.","جرّبه في اجتماع الموقع أو ملاحظة الفحص القادمة."],solve:["Apply it to one repeated defect.","طبّقه على عيب متكرر واحد."],deliver:["Apply it to open RFIs, submittals and snags.","طبّقه على الاستفسارات والاعتمادات والملاحظات المفتوحة."],adapt:["Link it to a safer or simpler site routine.","اربطه بإجراء موقع أكثر أمانًا أو بساطة."],craft:["Use one real inspection from this week.","استخدم فحصًا حقيقيًا من هذا الأسبوع."]}},
 {id:"pm",icon:"flag",title:["Project Management","إدارة المشروعات"],
  focus:["Keep scope, time, cost, quality and people moving toward the same result.","توجيه النطاق والوقت والتكلفة والجودة والأشخاص نحو نتيجة واحدة."],
  interfaces:["Client, all disciplines, finance, contractor","العميل، كل التخصصات، المالية، المقاول"],
  skills:[
   ["I keep one visible plan with owners and dates.","أحافظ على خطة واحدة واضحة بمسؤولين ومواعيد."],
   ["I show the effect of a change before it is accepted.","أوضح أثر التغيير قبل قبوله."],
   ["I raise risks early with options.","أرفع المخاطر مبكرًا مع بدائل."],
   ["I run meetings that end in decisions.","أدير اجتماعات تنتهي بقرارات."],
   ["I close comments, approvals and lessons.","أغلق الملاحظات والاعتمادات والدروس."]],
  path:["deliver-scope","deliver-priorities","connect-updates","connect-meetings","craft-stages","connect-negotiate","lead-delegate","solve-review","lead-conflict","craft-cost"],
  lens:{lead:["Practice it with one discipline lead this week.","طبّقه مع قائد تخصص واحد هذا الأسبوع."],connect:["Try it in the next client update.","جرّبه في تحديث العميل القادم."],solve:["Apply it to your top open risk.","طبّقه على أكبر خطر مفتوح لديك."],deliver:["Apply it to the next milestone in your programme.","طبّقه على المحطة القادمة في برنامجك الزمني."],adapt:["Link it to one planning or reporting habit.","اربطه بعادة تخطيط أو تقارير واحدة."],craft:["Use the current stage gate of your project.","استخدم نقطة اعتماد المرحلة الحالية في مشروعك."]}},
 {id:"realestate",icon:"chart",title:["Real Estate & Urban Economics","الاستشارات العقارية والاقتصاد الحضري"],
  focus:["Connect design decisions with demand, value and long-term feasibility.","ربط قرارات التصميم بالطلب والقيمة والجدوى طويلة المدى."],
  interfaces:["Urban Planning, Architecture, Project Management, investors","التخطيط العمراني، العمارة، إدارة المشروعات، المستثمرون"],
  skills:[
   ["I separate data, assumptions and opinion.","أفصل بين البيانات والافتراضات والرأي."],
   ["I show results as ranges, not one certain number.","أعرض النتائج كنطاقات وليس رقمًا واحدًا مؤكدًا."],
   ["I explain what market data means for the design.","أشرح ما تعنيه بيانات السوق للتصميم."],
   ["I name the source and date of each figure.","أذكر مصدر كل رقم وتاريخه."],
   ["I protect confidential client information.","أحمي معلومات العميل السرية."]],
  path:["solve-frame","solve-judgment","connect-recommend","craft-ethics","craft-cost","lead-strategy","adapt-responsible-ai","solve-options"],
  lens:{lead:["Practice it when your study shapes someone else’s decision.","طبّقه عندما تؤثر دراستك في قرار شخص آخر."],connect:["Try it when you explain a forecast to a non-specialist.","جرّبه عند شرح توقع لشخص غير متخصص."],solve:["Apply it to the assumption that changes the result most.","طبّقه على الافتراض الأكثر تأثيرًا في النتيجة."],deliver:["Apply it to the inputs planners wait for.","طبّقه على المدخلات التي ينتظرها المخططون."],adapt:["Link it to one data or modelling skill.","اربطه بمهارة بيانات أو نمذجة."],craft:["Use one unit mix or land-use decision.","استخدم قرارًا واحدًا عن مزيج الوحدات أو الاستخدامات."]}},
 {id:"support",icon:"briefcase",title:["Business Support","الخدمات المساندة"],
  focus:["Help project teams succeed through people, finance, IT, administration and business development.","مساعدة فرق المشروعات على النجاح من خلال الموارد البشرية والمالية والتقنية والإدارة وتطوير الأعمال."],
  interfaces:["Every department, suppliers, candidates, clients","كل الأقسام، الموردون، المرشحون، العملاء"],
  skills:[
   ["I ask internal customers what “ready” means.","أسأل العملاء الداخليين عن معنى «جاهز»."],
   ["I give a clear reply time and keep it.","أحدد وقت رد واضحًا وألتزم به."],
   ["I protect personal and financial data.","أحمي البيانات الشخصية والمالية."],
   ["I remove repeated causes of delay.","أزيل الأسباب المتكررة للتأخير."],
   ["I explain rules simply and respectfully.","أشرح القواعد ببساطة واحترام."]],
  path:["deliver-internal-service","connect-listen","deliver-priorities","lead-trust","connect-updates","solve-root-cause","adapt-responsible-ai","craft-ethics","adapt-adoption"],
  lens:{lead:["Practice it with one department that depends on you.","طبّقه مع قسم يعتمد عليك."],connect:["Try it in your next reply to an internal request.","جرّبه في ردك القادم على طلب داخلي."],solve:["Apply it to the request that is returned most often.","طبّقه على الطلب الأكثر إعادة."],deliver:["Apply it to one service promise.","طبّقه على وعد خدمة واحد."],adapt:["Link it to one form, tool or routine.","اربطه بنموذج أو أداة أو إجراء."],craft:["See how your work helps a project team issue on time.","لاحظ كيف يساعد عملك فريق المشروع على الإصدار في موعده."]}}
];
export const departments=departmentData.map(d=>({...d,title:pair(d.title),focus:pair(d.focus),interfaces:pair(d.interfaces),
 skills:d.skills.map((s,i)=>({id:`${d.id}-s${i+1}`,text:pair(s)})),lens:Object.fromEntries(Object.entries(d.lens).map(([k,v])=>[k,pair(v)]))}));
export const getDepartment=id=>departments.find(d=>d.id===id);
// Values saved by release 2.1 profiles.
const legacyNames={"Architecture":"architecture","Interior Design":"interior","Landscape":"landscape","Urban Planning":"urban","MEP":"mep","Infrastructure":"infrastructure","Project Management":"pm","Site Supervision":"supervision","Business Support":"support"};
export const normalizeDepartment=value=>getDepartment(value)?value:legacyNames[value]||"";

export const careerStages=[
 {id:"emerging",levels:["L1","L2"],title:pair(["Early career","بداية المسار المهني"])},
 {id:"experienced",levels:["L2","L3"],title:pair(["Experienced professional","مهني ذو خبرة"])},
 {id:"leader",levels:["L3","L4"],title:pair(["Team or project leader","قائد فريق أو مشروع"])},
 {id:"manager",levels:["L4","L5"],title:pair(["Head of department or director","رئيس قسم أو مدير"])}
];

// Ordered plan: priorities from the self-check, then the discipline path, then units for the career stage.
export function buildPlan(units,{department="",stage="",ratings={},interests=[]}={}){
 const dept=getDepartment(department),career=careerStages.find(s=>s.id===stage),known=new Set(units.map(u=>u.id)),ordered=[],reasons={};
 const add=(id,reason)=>{if(known.has(id)&&!reasons[id]){ordered.push(id);reasons[id]=reason;}};
 for(const id of interests)add(id,"sector");
 if(dept){
  const low=dept.skills.map((s,i)=>({i,r:ratings[s.id]})).filter(x=>x.r>=1&&x.r<=2).sort((a,b)=>a.r-b.r);
  for(const {i} of low)if(dept.path[i])add(dept.path[i],"skill");
  for(const id of dept.path)add(id,"department");
 }
 if(career)for(const unit of units)if(career.levels.includes(unit.level))add(unit.id,"stage");
 return {ids:ordered,reasons};
}
