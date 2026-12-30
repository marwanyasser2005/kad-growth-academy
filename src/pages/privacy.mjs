import {esc} from "../core/dom.mjs";
import {T,tr} from "../core/store.mjs";
import {team} from "../core/team.mjs";
import {icon} from "../ui/icons.mjs";
import {alert,pageHead,section,table} from "../ui/components.mjs";
const DATA=()=>[
  [T("Progress, scores, applications","التقدم والدرجات والتطبيقات"),T("In this browser","في هذا المتصفح"),T("Also on the company server","أيضًا على خادم الشركة"),T("You. In Team mode your manager and HR see completed lessons, best scores and dates. They see an application text only if you share it as evidence.","أنت. وفي وضع الفريق يرى مديرك والموارد البشرية الدروس المكتملة وأفضل الدرجات والتواريخ. ولا يرون نص التطبيق إلا إذا شاركته كدليل.")],
  [T("Notes, drafts, reflections, self-ratings, prompts, filled templates","الملاحظات والمسودات والتأملات والتقييم الذاتي والأوامر والنماذج المعبأة"),T("In this browser","في هذا المتصفح"),T("Never sent","لا تُرسل أبدًا"),T("Only you","أنت فقط")],
  [T("Goals and development plan","الأهداف وخطة التطوير"),T("In this browser","في هذا المتصفح"),T("Only after you press Share","فقط بعد الضغط على «مشاركة»"),T("You, and your manager while you share it","أنت، ومديرك طوال مدة المشاركة")],
  [T("Evidence, ideas, articles, mentoring notes","الأدلة والأفكار والمقالات وملاحظات الإرشاد"),"—",T("On the company server","على خادم الشركة"),T("The people that the page names before you send","الأشخاص الذين تذكرهم الصفحة قبل الإرسال")],
  [T("Messages to an AI service","الرسائل إلى خدمة الذكاء الاصطناعي"),"—",T("Sent to the provider your company approved. The academy stores time, tool and size, not the text. If you report an answer, your administrators receive the question and the answer.","تُرسل إلى المزود الذي اعتمدته شركتك. وتحفظ الأكاديمية الوقت والأداة والحجم وليس النص. وإذا أبلغت عن إجابة فسيصل السؤال والإجابة إلى مسؤولي النظام."),T("The provider, under your company’s contract","المزود وفق عقد شركتك")],
  [T("Certificates as PDF or picture","الشهادات كملف PDF أو صورة"),T("Made on this device","تُنشأ على هذا الجهاز"),T("The server stores the code, the course and the date","يحفظ الخادم الرمز والكورس والتاريخ"),T("Whoever you send them to. The verification page shows no name.","من ترسلها إليه. وصفحة التحقق لا تعرض أي اسم.")]
];
export const page={
  title:()=>T("Privacy","الخصوصية"),
  view(){
    const contact=tr(team.company?.privacy?.contact),own=tr(team.company?.privacy?.text);
    return `<div class="page read">${pageHead(T("Privacy","الخصوصية"),T("What is saved, where, and who can see it.","ما الذي يُحفظ وأين ومن يستطيع رؤيته."))}
    ${alert("warn",T("Proposed text","نص مقترح"),T("This notice describes how the software works. The company and its legal adviser must review and complete it before it is used as an official notice. It is not a statement of legal compliance.","يصف هذا الإشعار طريقة عمل البرنامج. وعلى الشركة ومستشارها القانوني مراجعته واستكماله قبل استخدامه كإشعار رسمي. وهو ليس إقرارًا بالامتثال القانوني."))}
    ${own?section(T("From your company","من شركتك"),`<p class="prose pre">${esc(own)}</p>`):""}
    ${section(T("Your data at a glance","بياناتك في لمحة"),table({caption:T("Data and who can see it","البيانات ومن يراها"),items:DATA(),columns:[[T("Data","البيانات"),r=>r[0]],[T("Personal mode","الوضع الشخصي"),r=>r[1]],[T("Team mode","وضع الفريق"),r=>r[2]],[T("Who sees it","من يراها"),r=>r[3]]]}))}
    ${section(T("What never happens","ما لا يحدث أبدًا"),`<ul class="ticks">${[T("No advertising, no tracking and no analytics service.","لا إعلانات ولا تتبع ولا خدمة تحليلات خارجية."),T("No automatic decision about pay, promotion, discipline or dismissal.","لا قرار آلي بشأن الأجر أو الترقية أو الجزاء أو إنهاء العمل."),T("No public ranking of employees.","لا ترتيب علني للموظفين."),T("No contact with YouTube before you press Play on a video.","لا اتصال بيوتيوب قبل الضغط على «تشغيل».")].map(t=>`<li>${icon("shield-check")}<span>${t}</span></li>`).join("")}</ul>`)}
    ${section(T("Your choices","اختياراتك"),`<div class="prose"><p>${T("In Settings you can export a complete copy of your data and delete the record in this browser. In Team mode Settings also gives you a copy of everything the company server holds about you. Ask your administrator for a correction or to have your personal data removed. If an administrator downloads your data for a formal request, you receive a notification.","من الإعدادات يمكنك تصدير نسخة كاملة من بياناتك وحذف السجل من هذا المتصفح. وفي وضع الفريق تمنحك الإعدادات أيضًا نسخة من كل ما يحفظه خادم الشركة عنك. واطلب من مسؤول النظام تصحيح بياناتك أو إزالتها. وإذا نزّل مسؤول النظام بياناتك لطلب رسمي فسيصلك إشعار.")}</p><p>${T("On a shared computer, sign out and choose to remove the local copy.","على جهاز مشترك سجّل الخروج واختر إزالة النسخة المحلية.")}</p></div>`)}
    ${section(T("Contact","التواصل"),contact?`<p class="pre">${esc(contact)}</p>`:`<p class="soft">${T("Your company has not added a contact for privacy questions yet.","لم تضف شركتك جهة اتصال لأسئلة الخصوصية بعد.")}</p>`)}</div>`;
  }
};
