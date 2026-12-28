# تشغيل خادم الأكاديمية

[English version below](#running-the-service)

هذا الدليل لوضع الفريق. الوضع الشخصي لا يحتاج خادمًا.

## قبل أن تبدأ

- جهاز يعمل طوال الوقت. **جهاز مكتبي ينام أو يُطفأ يعني توقف الأكاديمية للجميع.** إذا اضطررت لاستخدامه فأوقف وضع السكون، ومع ذلك استخدم خادمًا أو جهازًا افتراضيًا عند بدء التشغيل الفعلي.
- Node.js إصدار 22.16 أو أحدث، وقرص دائم، واسم نطاق داخلي أو عام، وHTTPS.
- **لا تعرض `npm start` أو `npm run dev` أو `npm run team:demo` على الإنترنت أبدًا.** ولا تفتح المنفذ 3000 في الجدار الناري. من يصل من الخارج يصل عبر HTTPS فقط، أو عبر VPN الشركة.

## ثلاث نسخ منفصلة

| | تطوير | تجربة | إنتاج |
|---|---|---|---|
| الإعداد | `deploy/env/development.env.example` | `deploy/env/staging.env.example` | `deploy/env/production.env.example` |
| الأشخاص | مؤلفون | مؤلفون | حقيقيون |
| من يصل | هذا الجهاز فقط | عبر HTTPS | عبر HTTPS |
| البريد | يُكتب في مجلد | يُكتب في مجلد، ولا يمكن تشغيل الإرسال | حسب قرار الشركة |

يرفض الخادم أن يعمل في التجربة أو الإنتاج دون HTTPS أو ملفات ارتباط آمنة أو إذا كانت البيانات داخل مجلد البرنامج. وتظهر في نسخة التجربة لافتة على كل صفحة.

## Windows

> هذه الملفات كُتبت وراجعتها الاختبارات من ناحية المسارات والإعدادات، لكنها **لم تُجرَّب بعد على جهاز Windows حقيقي**. جرّبها أولًا على جهاز تجربة.

1. ثبّت Node.js، وانسخ المشروع إلى `C:\KadElevate`، وافتح PowerShell كمسؤول داخله.

```powershell
npm ci
```

```powershell
npm run build
```

2. أنشئ مجلد الإعدادات وانسخ إليه ملف الإنتاج، ثم عدّل العنوان والمجلدات:

```powershell
mkdir C:\ProgramData\KadElevate; copy deploy\env\production.env.example C:\ProgramData\KadElevate\production.env; notepad C:\ProgramData\KadElevate\production.env
```

اضبط `KAD_DATA_DIR=C:\ProgramData\KadElevate\data` و`KAD_BACKUP_DIR` على قرص آخر، وفعّل `KAD_LOG_DIR`.

3. أنشئ أول مسؤول (تظهر كلمة المرور المؤقتة مرة واحدة):

```powershell
node --env-file=C:\ProgramData\KadElevate\production.env backend\bootstrap.mjs name@company.com "Full Name"
```

4. ثبّت الخدمة والنسخ الليلي:

```powershell
powershell -ExecutionPolicy Bypass -File deploy\windows\install.ps1
```

تعمل الأكاديمية بعدها مع بدء Windows، وتعيد المحاولة إذا توقفت، وتُنسخ كل ليلة الساعة 02:17. ثم ضع أمامها Caddy (`deploy/Caddyfile`) أو IIS مع HTTPS. لإزالة المهمتين دون حذف البيانات شغّل `deploy\windows\uninstall.ps1`.

## Linux

```bash
sudo useradd --system --home /var/lib/kad-elevate --shell /usr/sbin/nologin kad-elevate
```

```bash
sudo mkdir -p /opt/kad-elevate /etc/kad-elevate && sudo cp -r . /opt/kad-elevate && cd /opt/kad-elevate && sudo npm ci && sudo npm run build
```

```bash
sudo install -m 640 -g kad-elevate deploy/env/production.env.example /etc/kad-elevate/production.env && sudo nano /etc/kad-elevate/production.env
```

```bash
sudo cp deploy/linux/* /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable --now kad-elevate kad-elevate-backup.timer
```

أول مسؤول:

```bash
sudo -u kad-elevate node --disable-warning=ExperimentalWarning --env-file=/etc/kad-elevate/production.env backend/bootstrap.mjs name@company.com "Full Name"
```

ثم HTTPS: `deploy/Caddyfile` أو `deploy/nginx.conf`. إذا اخترت مجلد نسخ خارج `/var/lib/kad-elevate` فأضف سطر `ReadWritePaths=` في ملف النسخ.

## الوصول من المكتب أو من الخارج

| الحالة | ما تفعله |
|---|---|
| من الشبكة الداخلية فقط | اسم داخلي مثل `academy.kad.internal` وشهادة داخلية (المقطع الثاني في Caddyfile). افتح المنفذ 443 للشبكة الداخلية فقط |
| من البيت | عبر VPN الشركة، بنفس الاسم الداخلي |
| من الإنترنت مباشرة | قرار من الشركة، بعد فحص أمني مستقل، وباسم عام وشهادة عامة |

## كل يوم وكل شهر

| المطلوب | الأمر |
|---|---|
| هل كل شيء سليم؟ يفحص الخدمة وعمر آخر نسخة | `npm run team:status` |
| نسخة الآن مع الاحتفاظ بآخر 30 | `npm run team:backup -- --keep 30` |
| تدريب على الاستعادة. يقرأ البيانات الحقيقية فقط ويستعيد نسخة في مجلد مؤقت ويقارنها ثم يحذفها | `npm run team:drill` |
| فحص ملف نسخة قديم | `npm run team:drill -- path/to/file.sqlite` |
| استعادة حقيقية بعد إيقاف الخدمة | `npm run team:restore -- path/to/file.sqlite --yes` |

تظهر النتيجة نفسها في **إدارة النظام**: آخر نسخة، وآخر تدريب، وتنبيه إذا فشل أحدهما. على Linux يظهر الفشل أيضًا في `systemctl --failed`.

**السجلات.** سطر لكل طلب دون أسماء أو نصوص. على Linux: `journalctl -u kad-elevate`. وعلى Windows ملف لكل يوم في `KAD_LOG_DIR` وتُحذف الملفات الأقدم من `KAD_LOG_DAYS`.

**الحسابات.** إعادة كلمة المرور، وتسجيل الخروج من كل الأجهزة، وإيقاف الحساب: **إدارة النظام ← الأشخاص والأدوار ← المزيد**. إيقاف الحساب ينهي جلساته فورًا.

## التحديث والرجوع

1. `npm run team:backup`، ثم `npm run team:drill`.
2. أوقف الخدمة، وضع الإصدار الجديد مكان القديم، ثم `npm ci` و`npm run build`، ثم شغّلها.
3. عند أول تشغيل تُحفظ نسخة كاملة باسم `kad-elevate.before-v10.sqlite` ثم تُرقّى قاعدة البيانات.
4. للرجوع: أوقف الخدمة، وأعد الإصدار القديم، واستعد تلك النسخة. ما سُجل بعد التحديث لا يكون فيها.

---

# Running the service

For Team mode only. Personal mode needs no server.

**A computer that sleeps takes the academy down for everybody.** Use a server or a virtual machine for real operation. **Never put `npm start`, `npm run dev` or `npm run team:demo` on the internet**, and never open port 3000 in a firewall. People reach the service through HTTPS or the company VPN.

**Three installations.** `deploy/env` has one file each for development, staging and production. Staging and production refuse to start without HTTPS, with insecure cookies, or with data inside the program folder. Staging cannot send real email and shows a banner on every page.

**Windows.** `deploy/windows/install.ps1` registers one scheduled task that starts with Windows and one for the nightly backup, both as LocalService. It was checked for paths and settings but **has not yet run on a real Windows computer**.

**Linux.** `deploy/linux` holds hardened systemd units and a timer. `systemd-analyze verify` accepts them.

**HTTPS.** `deploy/Caddyfile` for a public or an internal name, or `deploy/nginx.conf`.

**Every day.** `npm run team:status` ends with 1 when the service does not answer, the last backup failed or is older than 26 hours, or the last drill failed. Use it for monitoring. **Every month** run `npm run team:drill`: it copies the live database (read only), restores the copy into a temporary folder, starts and restarts the service on it, compares schema, row counts and links, and deletes it.

**Updating and going back.** Back up, drill, stop, replace the program, `npm ci && npm run build`, start. The first start keeps `kad-elevate.before-v10.sqlite` and upgrades the database. To go back, install the earlier release and restore that file.
