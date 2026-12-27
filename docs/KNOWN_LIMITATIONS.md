# الحدود المعروفة

[English below](#known-limitations)

## لم يُختبر هنا

| ما لم يُختبر | السبب | ما المطلوب |
|---|---|---|
| Safari وFirefox وهواتف حقيقية | بيئة العمل فيها Chromium فقط | تجربة نصف ساعة على iPhone وAndroid وFirefox |
| قارئ شاشة ومستخدمون ذوو إعاقة | القواعد الآلية تكشف جزءًا فقط من المشكلات | جلسة مع مستخدم فعلي |
| تشغيل فيديوهات YouTube وترجمتها ومدتها | لا وصول إلى YouTube | فتح 20 فيديو من شبكة الشركة |
| 25 رابط مصدر خارجي | لا وصول إلى هذه المواقع. عُثر عليها بالبحث | `npm run verify:sources` ثم قراءة الصفحات |
| Entra ID ومزود ذكاء اصطناعي وخادم بريد وقناة Teams حقيقية | لا توجد بيانات اعتماد. اختُبرت كلها ببدائل محلية | تجربة محدودة بعد موافقة الشركة |
| حمل كبير واختبار اختراق مستقل | خارج هذا العمل | قبل التشغيل الرسمي |

## حدود في التصميم

- خادم واحد وملف قاعدة بيانات واحد. يناسب شركة من مئات الأشخاص، وليس آلافًا يعملون في اللحظة نفسها.
- لا يوجد عامل تحقق ثانٍ لحسابات كلمة المرور. استخدم الدخول الموحد عند الحاجة.
- لا يكتب النظام في تقويم Outlook مباشرة. تُنزّل المواعيد كملف، أو يقرؤها Outlook من عنوان خاص إذا سمحت الشركة. والبريد وTeams جاهزان ومتوقفان حتى تربطهما الشركة.
- قاعدة البيانات غير مشفرة بذاتها. استخدم قرصًا مشفرًا.
- الوضع الشخصي سجل ذاتي: يستطيع المستخدم تعديله، وملفات الإجابات فيه عامة.
- في وضع الفريق تبقى الملاحظات والمسودات والتقييم الذاتي في المتصفح، فلا تنتقل بين جهازين إلا بنسخة احتياطية.
- الشهادات سجل إتمام داخلي وليست اعتمادًا.
- البحث في الوثائق لا يقرأ الصور والملفات الممسوحة ضوئيًا.
- لا يوجد تكامل مع نظام موارد بشرية أو SCORM أو xAPI.

## المحتوى

- كُتبت الدروس بمساعدة الذكاء الاصطناعي وراجعتها قواعد آلية وقراءة، ولم يعتمدها متخصص من كاد. 13 درسًا هندسيًا عليها علامة مراجعة.
- الدروس التي تخص برنامجًا بعينه قد تتقادم مع تحديثه.
- لا توجد فيديوهات من إنتاج كاد. الأكاديمية تعتمد على النص والتطبيق، وفي 8 دروس فقط فيديو خارجي مرتبط.

---

# Known limitations

**Not tested here:** Safari, Firefox and real phones; screen readers; playback of YouTube videos; 25 external source links; a real Entra ID tenant, AI provider, mail server or Teams channel (all were tested with local stand-ins); many users at once; an independent security test.

**By design:** one server process with one SQLite file; no second factor for password accounts; nothing is written into Outlook calendars: files can be downloaded, or Outlook reads a private address if the company allows it; the database is not encrypted by itself; the personal mode is a self-kept record and its answer files are public; notes, drafts and self-ratings stay in the browser; scanned documents cannot be read; no HR system, SCORM or xAPI.

**Content:** written with AI tools, checked by rules and by reading, not approved by a KAD specialist. Thirteen engineering lessons are marked. Completion records are internal and no accreditation.
