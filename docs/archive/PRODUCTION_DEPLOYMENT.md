# النشر

## الوضع الشخصي

انشر مجلد `dist/` على أي استضافة ثابتة عبر HTTPS. إعداد Vercel موجود في `vercel.json`، ويبني المشروع بالأمر `npm run build`.

تظهر صفحة «الفريق» في هذا الوضع برسالة أن الحسابات غير متصلة. هذا مقصود.

## وضع الفريق

يحتاج خادمًا واحدًا بقرص دائم وHTTPS. لا تشغّله على Vercel أو أي بيئة serverless، لأن قاعدة البيانات ستُفقد. ولا تشغّل أكثر من نسخة من الخدمة على القاعدة نفسها.

### باستخدام Docker

وجّه نطاقًا إلى الخادم، ثم من مجلد المشروع:

```bash
export ACADEMY_HOST=academy.company.example
```

```bash
docker compose -f deploy/docker-compose.yml up -d --build
```

```bash
docker compose -f deploy/docker-compose.yml exec academy node backend/bootstrap.mjs --email you@company.example --name "Your Name"
```

يصدر Caddy شهادة HTTPS تلقائيًا. لم تُشغَّل ملفات Docker في بيئة التطوير، فجرّبها على خادم تجريبي أولًا.

### بدون Docker

1. ثبّت Node.js 22.16 أو أحدث.
2. انسخ `.env.example` إلى `.env` واضبط `KAD_DATA_DIR` و`KAD_ORIGIN` و`KAD_COOKIE_SECURE=true` و`KAD_TRUST_PROXY=true`.
3. شغّل `npm run team:bootstrap` ثم `npm run team` كخدمة تعمل تلقائيًا.
4. ضع أمامها reverse proxy يوفر HTTPS ويضبط `X-Forwarded-For` بنفسه.

### النسخ الاحتياطي

```bash
npm run team:backup -- /path/to/backups
```

شغّله يوميًا، وانقل الملف إلى تخزين مشفر خارج الخادم. للاستعادة: أوقف الخدمة، واحذف ملفات `kad-elevate.sqlite-wal` و`kad-elevate.sqlite-shm`، وضع النسخة باسم `kad-elevate.sqlite` في `KAD_DATA_DIR`، ثم شغّل الخدمة. جرّب الاستعادة قبل الإطلاق.

### الترقية من 2.1

خذ نسخة احتياطية، ثم شغّل الإصدار الجديد. تُحدَّث قاعدة البيانات تلقائيًا وتبقى السجلات. تحتفظ سجلات المتصفح الشخصية بتقدمها أيضًا.

## قبل فتحه للموظفين

- [ ] راجع خبراء الأقسام المحتوى والأقسام والقطاعات.
- [ ] اعتمدت الشركة نص الخصوصية ومدة الاحتفاظ بالبيانات.
- [ ] راجعت الشركة حقوق استخدام فيديوهات يوتيوب، وجُرّب تشغيلها على شبكة الشركة.
- [ ] راجع مختص أمان الخادم والإعدادات.
- [ ] نجحت تجربة استعادة نسخة احتياطية.
- [ ] جُرّب الموقع على هواتف حقيقية، ومنها Safari.
- [ ] بدأت تجربة محدودة بفريق واحد.

## فحص بعد النشر

`GET /api/health` يعيد `"status":"ok"`. سجّل الدخول، وأكمل وحدة، وتأكد أنها ظهرت في صفحة «الأشخاص».
