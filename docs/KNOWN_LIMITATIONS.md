# الحدود المعروفة

[English below](#known-limitations)

## لم يُختبر هنا

| ما لم يُختبر | السبب | ما المطلوب |
|---|---|---|
| Safari وFirefox وهواتف حقيقية | بيئة العمل فيها Chromium فقط | تجربة نصف ساعة على iPhone وAndroid وFirefox |
| قارئ شاشة ومستخدمون ذوو إعاقة | القواعد الآلية تكشف جزءًا فقط من المشكلات | جلسة مع مستخدم فعلي |
| مشاهدة الفيديوهات كاملة، وتشغيلها من شبكة الشركة، وترجمتها | تم التحقق من العنوان والناشر والمدة وإتاحة العرض لكل الفيديوهات الـ136. لا يمكن تشغيلها هنا | مشاهدة كل فيديو قبل استخدامه رسميًا، والبدء بما يخص الدروس المكلف بها |
| جودة الأصوات العربية على أجهزة الموظفين | متصفح الاختبار ليس به أصوات. اختُبر الشرح المكتوب بإيقاع القراءة | تجربة درس واحد على Edge وهاتف iPhone وهاتف Android |
| Windows كخادم | بيئة العمل Linux. رُوجعت المسارات والإعدادات فقط | تجربة `deploy/windows/install.ps1` على جهاز تجربة |
| 24 من 28 رابط مصدر خارجي | لا وصول إلى هذه المواقع. عُثر عليها بالبحث | `npm run verify:sources` ثم قراءة الصفحات |
| Entra ID ومزود ذكاء اصطناعي وخادم بريد وقناة Teams حقيقية | لا توجد بيانات اعتماد. اختُبرت كلها ببدائل محلية | تجربة محدودة بعد موافقة الشركة |
| حمل كبير واختبار اختراق مستقل | خارج هذا العمل | قبل التشغيل الرسمي |

## حدود في التصميم

- قواعد KAD Mentor تبحث عن كلمات ولا تفهم المعنى. قد يفوتها رد جيد أو تمدح ردًا ضعيفًا، ومكتوب ذلك بجوار كل نتيجة.
- حجب المجموعات الصغيرة لا يمنع مقارنة فترتين زمنيتين متقاربتين. لذلك يبقى الدور محدودًا ويُسجل التصدير.
- إخفاء البيانات قبل خدمة الذكاء الاصطناعي لا يتعرف على أسماء الأشخاص أو العملاء.
- لا يثبت أي رقم في بطاقة الستة أشهر أن التدريب سبب التغير.
- خادم واحد وملف قاعدة بيانات واحد. يناسب شركة من مئات الأشخاص، وليس آلافًا يعملون في اللحظة نفسها.
- لا يوجد عامل تحقق ثانٍ لحسابات كلمة المرور. استخدم الدخول الموحد عند الحاجة.
- لا يكتب النظام في تقويم Outlook مباشرة. تُنزّل المواعيد كملف، أو يقرؤها Outlook من عنوان خاص إذا سمحت الشركة. والبريد وTeams جاهزان ومتوقفان حتى تربطهما الشركة.
- قاعدة البيانات غير مشفرة بذاتها. استخدم قرصًا مشفرًا.
- الوضع الشخصي سجل ذاتي: يستطيع المستخدم تعديله، وملفات الإجابات فيه عامة.
- في وضع الفريق تبقى الملاحظات والمسودات والتقييم الذاتي في المتصفح، فلا تنتقل بين جهازين إلا بنسخة احتياطية.
- الشهادات سجل إتمام داخلي وليست اعتمادًا. شهادات الوضع الشخصي لم يتحقق منها أحد ومكتوب عليها ذلك.
- الشرح الصوتي بصوت الجهاز أو المتصفح، وليس تسجيلًا بشريًا. بعض المتصفحات تنشئ الصوت على خوادم الشركة المنتجة لها، ودروس الشركة لا تستخدم إلا صوتًا يعمل على الجهاز.
- الألوان الجديدة والتخصصات السبعة مقترحة من الأكاديمية وليست معتمدة من كاد.
- البحث في الوثائق لا يقرأ الصور والملفات الممسوحة ضوئيًا.
- لا يوجد تكامل مع نظام موارد بشرية أو SCORM أو xAPI.

## المحتوى

- كُتبت الدروس بمساعدة الذكاء الاصطناعي وراجعتها قواعد آلية وقراءة، ولم يعتمدها متخصص من كاد. 13 درسًا هندسيًا عليها علامة مراجعة.
- الدروس التي تخص برنامجًا بعينه قد تتقادم مع تحديثه.
- لا توجد فيديوهات من إنتاج كاد. 110 دروس من 160 لها فيديو خارجي اختياري، و96 فيديو من 136 بالإنجليزية.
- اختيرت الفيديوهات حسب الموضوع والعنوان والناشر، ولم يراجع أحد من كاد محتواها الكامل.

---

# Known limitations

**Not tested here:** Safari, Firefox and real phones; screen readers; playback of YouTube videos (title, publisher and length of all 136 were looked up, nobody has watched them in full for KAD); the sound of Arabic voices on real devices (the test browser has none, so the captions were tested); 25 external source links; a real Entra ID tenant, AI provider, mail server or Teams channel (all were tested with local stand-ins); many users at once; an independent security test.

**By design:** one server process with one SQLite file; no second factor for password accounts; nothing is written into Outlook calendars: files can be downloaded, or Outlook reads a private address if the company allows it; the database is not encrypted by itself; the personal mode is a self-kept record and its answer files are public; notes, drafts and self-ratings stay in the browser; scanned documents cannot be read; no HR system, SCORM or xAPI. The spoken explanation uses the voice of the device or browser, not a recording. The colours and the seven specializations are proposals.

**Content:** written with AI tools, checked by rules and by reading, not approved by a KAD specialist. Thirteen engineering lessons are marked. Certificates are internal and no accreditation, and in personal mode nobody has verified them. 110 of 160 lessons have an optional external video, most of them in English.
