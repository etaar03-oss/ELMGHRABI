# ELMGHRABI Admin Auth Worker (مجاني 100% ومؤمّن بالكامل)

يعمل هذا الخادم المصغّر على **Cloudflare Workers** (الباقة المجانية: 100,000 طلب يومياً مجاناً وبدون بطاقة بنكية) لتغيير كلمة مرور أي مشترك مباشرة من لوحة المدير العام بأعلى درجات الأمان:

- لا يُحفظ أي مفتاح سري في الكود أو GitHub أو المتصفح.
- يتحقق الخادم تشفيرياً (`RS256` عبر مفاتيح Google JWKS الرسمية) من أن صاحب الطلب مسجّل الدخول فعلاً بأحد إيميلات المدير العام المعتمدة.
- يحظر الطلبات من أي نطاق خارج `elmghrabi-cloud.web.app` و`elmghrabi-fb8fa.web.app` و`etaar03-oss.github.io`.
- يمنع استهداف أو تعديل حسابات المدير العام أنفسهم عبر هذه الواجهة.

## خطوات التشغيل والنشر (مرة واحدة فقط)

1. افتح **Firebase Console** ← إعدادات المشروع (`Project Settings`) ← **Service accounts** ← اضغط **Generate new private key** واحفظ ملف الـ JSON على جهازك (لا ترفعه لأي موقع أو Git).
2. من مجلد `server/admin-auth-worker` نفّذ:
   ```powershell
   npx wrangler login
   Get-Content -Raw "C:\path\to\your-service-account.json" | npx wrangler secret put FIREBASE_SERVICE_ACCOUNT_JSON
   npx wrangler deploy
   ```
3. انسخ رابط الـ Worker الذي سيظهر لك بعد النشر (مثلاً `https://elmghrabi-admin-auth.xxxx.workers.dev`) وألصقه مرة واحدة في لوحة المدير العام ← نافذة تغيير كلمة مرور أي مشترك ← «ربط خادم الأمان المجاني».
