# دليل مسؤول النظام والموارد البشرية

[English version below](#administrator-guide)

## الأدوار

كل شخص «موظف» تلقائيًا، ويمكن إضافة أكثر من دور له. امنح أقل دور يكفي للعمل.

| الدور | ماذا يضيف؟ |
|---|---|
| مرشد | يظهر كمرشد ويسجل جلسات الإرشاد |
| مدير | يرى تعلم من يتبعونه مباشرة، ويكلّف ويراجع الأدلة ويتحقق من المهارات |
| رئيس قسم | مثل المدير لكل القسم، مع التحليلات وقرارات الأفكار |
| كاتب محتوى | يكتب الدروس في استوديو المحتوى |
| مراجع محتوى | يراجع الدروس والمقالات ويعتمدها |
| الموارد البشرية والتعلم | كل الأشخاص والتقارير والنشر والورش والوثائق وبيانات الشركة |
| مسؤول النظام | الحسابات والإعدادات الفنية وسجل التدقيق، ولا يرى نصوص التعلم |

راجع أيضًا [OPERATIONS.md](OPERATIONS.md) للتشغيل، و[HR_GUIDE.md](HR_GUIDE.md) للموارد البشرية، و[INTEGRATIONS.md](INTEGRATIONS.md) للربط. ودور **الإدارة التنفيذية** يرى «الصورة العامة» بأرقام دون أسماء فقط.

## أول يوم

1. أنشئ الحساب الأول بالأمر `npm run team:bootstrap`، ثم غيّر كلمة المرور المؤقتة.
2. **إدارة النظام ← الشركة**: الترحيب وجهات الاتصال والمواعيد والسياسات (بروابط `https`) ونص الخصوصية بعد اعتماده.
3. **إدارة النظام ← الأقسام**: عدّل الأسماء، وأخفِ ما لا يوجد لديكم، وأضف الناقص، وأكد ما راجعته الإدارة. يظهر أي قسم غير مؤكد كاقتراح.
4. **إدارة النظام ← مستهدفات المهارات**: اعتمد مستوى كل مهارة لكل مرحلة، أو اترك الاقتراح.
5. **إدارة النظام ← القواعد والبيانات**: درجة النجاح ومتى تظهر الإجابات ومدة حفظ البيانات القديمة.
6. **إدارة النظام ← الأشخاص والأدوار**: أضف الأشخاص أو استورد ملف CSV.
7. **إدارة النظام ← الميزات والذكاء الاصطناعي**: أوقف ما لا تريدونه الآن، مثل الإرشاد أو الأفكار.

## استيراد الأشخاص

ملف CSV بترميز UTF-8، السطر الأول فيه أسماء الأعمدة، وبحد أقصى 300 شخص في المرة:

```csv
name,email,title,department,stage,manager,roles
Example Person,person@example.com,Architect,architecture,senior,lead@example.com,
Example Lead,lead@example.com,Head of Architecture,architecture,department-manager,,manager head
```

`department` و`stage` هما الرمز المختصر الظاهر في الصفحة. بعد الاستيراد تظهر كلمات المرور المؤقتة **مرة واحدة**، فانسخ القائمة وسلّم كل كلمة لصاحبها بطريقة آمنة ولا تحتفظ بها. لا ترسل المنصة أي بريد.

## أعمال متكررة

| المطلوب | المكان |
|---|---|
| نسي شخص كلمة المرور | الأشخاص والأدوار ← المزيد ← إعادة كلمة المرور |
| جهاز مفقود | الأشخاص والأدوار ← المزيد ← تسجيل الخروج من كل الأجهزة |
| ترك شخص العمل | المزيد ← إيقاف الحساب. تبقى سجلاته ولا يستطيع الدخول |
| طلب نسخة من البيانات أو محوها | المزيد ← تنزيل البيانات الشخصية أو محوها. يصل الشخص إشعار بالتنزيل. المحو نهائي ويتطلب إيقاف الحساب أولًا |
| من فعل ماذا | سجل التدقيق، ويمكن تصديره |

راجع قائمة المسؤولين كل ثلاثة أشهر، وأبقِ مسؤولَين اثنين على الأقل.

## استوديو المحتوى

كل درس يمر بخمس حالات: مسودة ← قيد المراجعة ← معتمد ← منشور ← مؤرشف.

- افتح أي درس لتعديله، أو أنشئ درسًا جديدًا. الأصل محفوظ دائمًا ويمكن الرجوع إليه.
- لا يستطيع الكاتب اعتماد عمله، والنشر للموارد البشرية.
- قبل الإرسال تظهر قائمة بما ينقص: لغة، أو سؤال، أو شرح.
- يبقى سجل من أكملوا الدرس عند تعديله أو أرشفته.
- بلاغات الموظفين تظهر في الاستوديو، ويصل ردك إلى صاحب البلاغ.
- يمكنك اختيار رمز للدرس يظهر على غلافه. ودروس الشركة تعمل في العرض التفاعلي مثل غيرها، ويقرؤها فقط صوت مثبت على الجهاز حتى لا يخرج نصها منه.

## الشهادات

يصدر الخادم شهادة المسار أو الكورس أو التخصص عندما يطلبها الموظف بعد إكمال المتطلبات، ويسجل رقمها وتاريخها. يفتح رمز QR صفحة التحقق التي تعرض نوع الشهادة وتاريخها دون اسم صاحبها، حفاظًا على الخصوصية. لا تصدر شهادة ناقصة المتطلبات، ولا يستطيع أحد إصدارها لغيره. التخصصات السبعة مقترحة، وتُعدّل في `content/specializations.txt`.

## التقارير

في **التحليلات** اختر الفترة والقسم والمرحلة والكورس، ثم نزّل CSV أو Excel أو اطبع. تعريف كل رقم مكتوب أسفل الصفحة. تُجمع الأقسام الأقل من 5 أشخاص معًا. لا يوجد ترتيب للموظفين، ولا تستخدم الأرقام لقرارات الأجر أو الترقية أو الجزاء.

## البريد وTeams

متوقفان افتراضيًا. يضبط مسؤول الخادم العنوان أولًا ([DEPLOYMENT.md](DEPLOYMENT.md))، ثم تُشغّلهما من **الميزات والذكاء الاصطناعي**. ابدأ بوضع الاختبار الذي يكتب الرسائل في مجلد ولا يرسلها. تصل بالبريد المواعيد والملاحظات والورش والإرشاد فقط، دون نص التعليق نفسه، ويستطيع كل شخص إيقافها من **الإشعارات ← الإعدادات**. ومع تشغيل البريد يظهر في صفحة الدخول رابط «نسيت كلمة المرور؟».

**عناوين التقويم الخاصة** متوقفة أيضًا. إذا سمحت بها ينشئ كل موظف عنوانًا يقرأ منه Outlook مواعيده. ومن لديه العنوان يرى العناوين والتواريخ، لذلك نبّه الموظفين ألا يشاركوه.

## الوثائق والذكاء الاصطناعي

الاثنان اختياريان ويحتاجان موافقة الشركة أولًا. اقرأ [AI_INTEGRATION.md](AI_INTEGRATION.md) قبل رفع أي وثيقة حقيقية.

---

# Administrator guide

**Roles.** Everybody is an employee. Add mentor, manager, head of department, author, reviewer, HR and learning, or administrator as needed, and give the smallest role that is enough.

**First day.** Create the first account with `npm run team:bootstrap`. In Administration fill in the company text, check departments and skill targets, add or import people, and switch off features that you do not need yet.

**Import.** A UTF-8 CSV file with the columns shown above, 300 people at most each time. Temporary passwords appear once. Copy the list, hand each one over safely and do not keep it. The academy sends no email.

**People.** *More* next to a name gives a temporary password, ends all sessions, downloads the data of a person (who is told about it) or erases a deactivated account for good. Deactivating keeps the records.

**Content studio.** Draft → review → approved → published → archived. The author cannot approve their own work, and HR publishes. Problems are listed before sending. Versions can be restored, and completion records stay.

**Certificates.** The server issues a certificate for a track, a course or a specialization when the employee asks for it and every requirement is met. The QR code opens a page that confirms the certificate and its date. It shows no name, to protect privacy. The seven specializations are proposals and are defined in `content/specializations.txt`.

**Rules and data.** Set the pass mark, when right answers appear, a waiting time after a failed final test, and how long old notifications, audit entries and AI usage are kept. Raising the pass mark takes no finished lesson away.

**Private calendar addresses.** Off by default. If you allow them, everybody can create an address that Outlook reads. Tell people not to pass it on.

**Email and Teams.** Off by default. With email, the sign-in page offers a link for a forgotten password. The server needs an address first ([DEPLOYMENT.md](DEPLOYMENT.md)); then switch them on under *Features and AI*. Begin with the test mode, which writes messages to a folder.

**Reports.** Filter, then download CSV or Excel, or print. Definitions stand below the figures. Departments with fewer than five people are combined. There is no ranking of people.

**Every three months.** Review who is administrator, restore a backup as a test, and look at failed sign-ins in the audit log.

**Technical work.** [DEPLOYMENT.md](DEPLOYMENT.md), [BACKUP_AND_RESTORE.md](BACKUP_AND_RESTORE.md), [SECURITY.md](SECURITY.md).
