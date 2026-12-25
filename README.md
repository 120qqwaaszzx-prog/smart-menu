# SMART MENU: التشغيل والنشر
1. افتح console.firebase.google.com وأنشئ مشروعاً.
2. أنشئ Firestore Database بوضع Production.
3. من Authentication فعّل Email/Password، ثم أضف مستخدماً (أنت المدير) وانسخ الـUID.
4. في Firestore أنشئ مجموعة admins، ومعرّف المستند فيها هو الـUID (أضف أي حقل).
5. من Project settings أضف Web app، وانسخ القيم إلى public/firebase-config.js. هذه القيم ليست سرية، والحماية من ملف القواعد.
6. ثبّت Node.js، وافتح الطرفية داخل مجلد المشروع:
   npm install -g firebase-tools
   firebase login
   firebase use --add
   firebase deploy
7. يظهر الرابط بعد Hosting URL، ولوحة المدير على: الرابط/admin.html

للتجربة على جهازك قبل النشر: firebase serve

ملاحظات:
- الصور تُصغّر وتُحفظ داخل Firestore، لأن Firebase Storage يتطلب خطة Blaze المدفوعة.
- مجموع الطلب يُحسب في جهاز الزبون، فراجع الأسعار قبل التحضير.
