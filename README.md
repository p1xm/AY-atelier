# موقع أتيليه AY

الموقع العام `index.html` ولوحة التحكم `admin.html`. لا يحتاج إلى خطوة بناء.

## المعاينة على جهازك
لا يعمل بفتح الملف مباشرة. من داخل المجلد شغّل:

    python3 -m http.server 8000

ثم افتح http://localhost:8000 ولوحة التحكم http://localhost:8000/admin.html

## الوضع التجريبي
ما دامت `js/firebase-config.js` فارغة، تعمل لوحة التحكم بدون تسجيل دخول،
وتُحفظ التعديلات في متصفحك أنت فقط. لن يراها الزوار.

## ربط Firebase (مطلوب قبل الإطلاق)
1. من https://console.firebase.google.com أنشئ مشروعًا.
2. Build ← Authentication ← Sign-in method: فعّل Email/Password.
3. Authentication ← Users ← Add user، ثم انسخ الـ UID.
4. Build ← Firestore Database ← Create database (Production mode).
5. في Firestore أنشئ مجموعة `admins`، ومعرّف المستند هو الـ UID، وأضف أي حقل (مثل role = admin).
6. في Firestore ← Rules الصق محتوى `firestore.rules` ثم Publish.
7. Project settings ← Your apps ← Web: انسخ القيم إلى `js/firebase-config.js`.
8. Authentication ← Settings ← Authorized domains: أضف `اسمك.github.io`.
9. ادخل `admin.html`، واضغط «تحميل محتوى تجريبي للبدء»، أو استرجع نسخة احتياطية من الوضع التجريبي.

مفاتيح الويب في firebase-config ليست سرية. الحماية في قواعد الأمان، فلا تتخطَّ الخطوة 6.

## النشر على GitHub Pages
1. أنشئ مستودعًا وارفع **محتويات** هذا المجلد كما هي.
2. Settings ← Pages ← Deploy from a branch ← main / root.

## الصور والفيديو
- الصور تُضغط تلقائيًا وتُحفظ في Firestore، وهذا يعمل على الخطة المجانية (Spark).
  المساحة والقراءات المجانية محدودة، فراقب الاستخدام في Console.
- الفيديو: ضع رابط MP4 مباشرًا، أو ضع ملفًا صغيرًا في `assets/` واكتب `assets/hero.mp4`.
- للانتقال إلى Firebase Storage (يتطلب خطة Blaze): فعّل Storage، والصق `storage.rules`،
  وغيّر `IMAGE_STORE` إلى `"storage"`. عندها يمكنك رفع الفيديو من اللوحة.

## ما لا يتغير من اللوحة
شكل حروف AY المجسمة (يمكنك استبدالها برفع شعار PNG شفاف للمقدمة)، والخطوط، وتخطيط الصفحات.
عنوان الصفحة ووصفها اللذان تقرؤهما محركات البحث قبل تشغيل JavaScript موجودان في `index.html`.
