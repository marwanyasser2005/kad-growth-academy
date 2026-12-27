import {T} from "../core/store.mjs";
import {alert,pageHead,ticks} from "../ui/components.mjs";
export const page={
  title:()=>T("Terms of use","شروط الاستخدام"),
  view:()=>`<div class="page read">${pageHead(T("Terms of use","شروط الاستخدام"),T("Simple rules that keep the academy useful and safe.","قواعد بسيطة تبقي الأكاديمية مفيدة وآمنة."))}
  ${alert("warn",T("Proposed text","نص مقترح"),T("The company must review and approve these terms before they apply to employees.","على الشركة مراجعة هذه الشروط واعتمادها قبل تطبيقها على الموظفين."))}
  ${ticks([
    {en:"Use the academy for learning and for your work in the company.",ar:"استخدم الأكاديمية للتعلم ولعملك في الشركة."},
    {en:"Do not enter client names, prices, contracts, passwords or personal data of others in answers, prompts, ideas or articles.",ar:"لا تكتب أسماء عملاء أو أسعارًا أو عقودًا أو كلمات مرور أو بيانات شخصية لغيرك في الإجابات أو الأوامر أو الأفكار أو المقالات."},
    {en:"Do the tests yourself. A record is only useful if it is honest.",ar:"أجب عن الاختبارات بنفسك. لا قيمة للسجل إلا إذا كان صادقًا."},
    {en:"Treat lessons as general guidance. Codes, contracts, company procedures and responsible engineers decide in real projects.",ar:"تعامل مع الدروس كإرشاد عام. في المشروعات الفعلية تقرر الأكواد والعقود وإجراءات الشركة والمهندسون المسؤولون."},
    {en:"Check every AI answer before you use it. You remain responsible for your work.",ar:"راجع كل إجابة ذكاء اصطناعي قبل استخدامها. تبقى مسؤولًا عن عملك."},
    {en:"Be respectful in comments, reviews and mentoring notes.",ar:"كن محترمًا في التعليقات والمراجعات وملاحظات الإرشاد."},
    {en:"Videos and linked pages belong to their owners and follow their own terms.",ar:"الفيديوهات والصفحات المرتبطة ملك لأصحابها وتخضع لشروطها."}
  ])}</div>`
};
