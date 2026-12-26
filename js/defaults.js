// المحتوى الافتراضي. كل ما هنا يمكن تغييره من لوحة التحكم.
export const DEFAULT_SETTINGS = {
  name: "أتيليه AY",
  logo: "",
  favicon: "",
  colors: { bg: "#0a0a0b", panel: "#141416", text: "#f4efe7", silver: "#b9bcc2", gold: "#cdb488" },
  intro: { enabled: true, oncePerSession: true, tagline: "حيث تُحاك الأحلام", logo: "", speed: 1 },
  hero: {
    eyebrow: "أتيليه الأزياء الراقية",
    title: "فستانٌ يشبهكِ وحدكِ",
    subtitle: "تصاميم زفاف وسهرة تُنفَّذ يدويًا، بقصّاتٍ تُفصَّل على مقاسك وتفاصيل لا تتكرر.",
    image: "ph:hero:1",
    video: "",
    btn1: { label: "اكتشفي المجموعة", link: "#collections" },
    btn2: { label: "احجزي موعدك", link: "#booking" }
  },
  sections: [
    { id: "banner", type: "banner", visible: true, title: "موسم الزفاف الجديد", text: "المواعيد متاحة الآن لتفصيل فساتين الموسم.", image: "", btnLabel: "احجزي موعدك", link: "#booking" },
    { id: "wedding", type: "collection", visible: true, collectionId: "wedding", limit: 4 },
    { id: "atelier", type: "custom", visible: true, title: "من الرسمة إلى الإطلالة", text: "نبدأ بجلسة نستمع فيها إليكِ، ثم نرسم التصميم ونختار الأقمشة، وبعدها البروفات حتى يصبح الفستان كأنه خُلق لكِ.", image: "ph:detail:2", btnLabel: "", link: "" },
    { id: "evening", type: "collection", visible: true, collectionId: "evening", limit: 4 },
    { id: "featured", type: "featured", visible: true, title: "المجموعة المميزة" },
    { id: "new", type: "new", visible: true, title: "أحدث التصاميم" },
    { id: "booking", type: "booking", visible: true, title: "احجزي موعدك", text: "زيارتك للأتيليه بموعد مسبق، لنمنحكِ وقتًا يخصك وحدك." }
  ],
  contact: {
    phone: "+20 100 000 0000",
    whatsapp: "201000000000",
    instagram: "https://instagram.com/",
    tiktok: "https://tiktok.com/",
    facebook: "https://facebook.com/",
    address: "شبين الكوم، المنوفية",
    hours: "السبت – الخميس: 12 ظهرًا – 9 مساءً",
    mapsUrl: ""
  },
  texts: {
    navHome: "الرئيسية",
    navBooking: "احجزي موعدك",
    skip: "تخطي المقدمة",
    priceOnRequest: "السعر عند الطلب",
    currency: "ج.م",
    available: "متاح",
    reserved: "محجوز",
    unavailable: "غير متاح",
    newBadge: "جديد",
    viewDress: "تفاصيل الفستان",
    viewAll: "شاهدي المجموعة كاملة",
    inquire: "استفسري عبر واتساب",
    waMessage: "مرحبًا، أود الاستفسار عن فستان",
    waBooking: "مرحبًا، أود حجز موعد في الأتيليه",
    whatsapp: "واتساب",
    call: "اتصال هاتفي",
    address: "العنوان",
    hours: "مواعيد العمل",
    map: "افتحي في خرائط Google",
    empty: "قريبًا… تصاميم جديدة في الطريق.",
    related: "قد يعجبكِ أيضًا",
    back: "رجوع",
    footer: "كل فستان قصة، ونحن نحب أن نرويها.",
    replay: "إعادة المقدمة",
    pageTitle: "فساتين الزفاف والسهرة",
    install: "تنزيل التطبيق",
    installIos: "افتحي الموقع في Safari، واضغطي زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية».",
    installOther: "افتحي قائمة المتصفح (⋮) واختاري «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». استخدمي Chrome أو Edge.",
    close: "إغلاق"
  }
};

export const TEXT_LABELS = {
  navHome: "رابط الرئيسية", navBooking: "رابط الحجز", skip: "زر تخطي المقدمة", priceOnRequest: "عبارة السعر عند الطلب",
  currency: "العملة", available: "حالة: متاح", reserved: "حالة: محجوز", unavailable: "حالة: غير متاح", newBadge: "شارة جديد",
  viewDress: "زر التفاصيل", viewAll: "زر المجموعة كاملة", inquire: "زر الاستفسار", waMessage: "رسالة واتساب عن فستان",
  waBooking: "رسالة واتساب للحجز", whatsapp: "زر واتساب", call: "زر الاتصال", address: "عنوان خانة العنوان",
  hours: "عنوان خانة المواعيد", map: "زر الخريطة", empty: "رسالة المجموعة الفارغة", related: "عنوان فساتين مشابهة",
  back: "زر الرجوع", footer: "جملة أسفل الموقع", replay: "زر إعادة المقدمة", pageTitle: "وصف عنوان المتصفح",
  install: "زر تنزيل التطبيق", installIos: "خطوات التثبيت على آيفون", installOther: "خطوات التثبيت على الأجهزة الأخرى", close: "زر الإغلاق"
};

export const DEFAULT_COLLECTIONS = [
  { id: "wedding", name: "فساتين الزفاف", description: "دانتيل وحرير وذيول تنساب بهدوء، لليلة لا تُنسى.", image: "ph:wedding:1", visible: true, order: 1 },
  { id: "evening", name: "فساتين السهرة", description: "خطوط جريئة وأقمشة تلتقط الضوء أينما وقفتِ.", image: "ph:evening:2", visible: true, order: 2 }
];

const d = (id, category, name, description, extra, n) => ({
  id, category, name, description, price: "", onRequest: true, status: "available",
  featured: false, isNew: false, visible: true, showOnHome: true, order: n,
  images: [`ph:${category}:${n}`, `ph:detail:${n}`], ...extra
});

export const DEFAULT_DRESSES = [
  d("d1", "wedding", "لؤلؤة", "فستان منفوش من التل الناعم بصدرية مطرزة يدويًا.", { featured: true }, 1),
  d("d2", "wedding", "ياسمين", "قصة حورية من الدانتيل الفرنسي مع ذيل طويل.", { isNew: true }, 2),
  d("d3", "wedding", "نور", "ساتان حريري بخطوط بسيطة وظهر مفتوح برقي.", {}, 3),
  d("d4", "evening", "ليلى", "مخمل أسود بقصة مستقيمة وتفاصيل فضية.", { featured: true, price: "6500", onRequest: false }, 1),
  d("d5", "evening", "شامبانيا", "كريب لامع بلون الشامبانيا وقصة تنساب مع الحركة.", { isNew: true }, 2),
  d("d6", "evening", "غسق", "شيفون متعدد الطبقات بلون نبيذي عميق.", { status: "reserved" }, 3)
];
