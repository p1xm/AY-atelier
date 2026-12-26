// ضع هنا بيانات مشروع Firebase (Project settings ← Your apps ← Web app).
// طالما apiKey فارغ يعمل الموقع في "الوضع التجريبي": التعديلات تُحفظ في متصفحك فقط.
export const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

// "firestore": الصور مضغوطة داخل قاعدة البيانات (تعمل على خطة Spark المجانية).
// "storage":   Firebase Storage (يتطلب خطة Blaze).
export const IMAGE_STORE = "firestore";
