import * as store from "./store.js";
import { h, applyTheme } from "./ui.js";
import { TEXT_LABELS } from "./defaults.js";

const root = document.getElementById("root");
const clone = (v) => structuredClone(v);
let S, collections = [], dresses = [], tab = "dresses";
let draft = null;   // نسخة الإعدادات أثناء التعديل
let editor = null;  // فستان أو مجموعة قيد التعديل
let dirty = false;
let added = [], removed = []; // ملفات تُنظَّف عند الحفظ أو الإلغاء

function toast(msg, bad = false) {
  const el = document.getElementById("toast");
  el.textContent = msg; el.className = bad ? "show bad" : "show";
  clearTimeout(el.timer); el.timer = setTimeout(() => (el.className = ""), bad ? 6000 : 2500);
}
const explain = (e) => e?.code === "permission-denied" ? "ليست لديك صلاحية. تأكدي من إضافة حسابك في admins ونشر القواعد."
  : e?.message || "حدث خطأ";
async function run(fn, ok) {
  document.body.classList.add("busy");
  try { await fn(); ok && toast(ok); return true; }
  catch (e) { console.error(e); toast(explain(e), true); return false; }
  finally { document.body.classList.remove("busy"); }
}
const touch = () => { dirty = true; document.querySelector(".savebar")?.classList.add("dirty"); };
addEventListener("beforeunload", (e) => { if (dirty) e.preventDefault(); });

/* ---------- الحقول ---------- */
function field(obj, key, label, type = "text", opts = {}) {
  const set = (v) => { obj[key] = v; touch(); opts.after?.(); };
  if (type === "check") return h("label", { class: "check" },
    h("input", { type: "checkbox", checked: !!obj[key], onchange: (e) => set(e.target.checked) }), label);
  let input;
  if (type === "area") input = h("textarea", { rows: 3, oninput: (e) => set(e.target.value) }, obj[key] ?? "");
  else if (type === "select") input = h("select", { onchange: (e) => set(e.target.value) },
    opts.options.map(([v, t]) => h("option", { value: v, selected: String(obj[key]) === v }, t)));
  else input = h("input", { type, value: obj[key] ?? "", dir: ["url", "tel"].includes(type) ? "ltr" : "auto", placeholder: opts.hint || "", oninput: (e) => set(e.target.value) });
  return h("label", { class: "field" }, h("span", {}, label), input);
}

function thumb(ref) {
  const img = h("img", { alt: "", loading: "lazy" });
  store.resolve(ref, true).then((u) => u && (img.src = u));
  return img;
}
const picker = (label, accept, multiple, onFiles) => h("label", { class: "btn" }, label,
  h("input", { type: "file", accept, multiple, onchange: async (e) => {
    const files = [...e.target.files]; e.target.value = "";
    await onFiles(files);
  } }));

function imageField(obj, key, label) {
  const box = h("div", { class: "field" });
  const change = (v) => { if (obj[key]) removed.push(obj[key]); obj[key] = v; touch(); draw(); };
  const draw = () => box.replaceChildren(h("span", {}, label),
    h("div", { class: "media" }, obj[key] ? thumb(obj[key]) : h("em", {}, "لا توجد صورة"),
      picker("رفع صورة", "image/png,image/jpeg,image/webp", false, ([f]) => f && run(async () => {
        const ref = await store.uploadImage(f); added.push(ref); change(ref);
      }, "رُفعت الصورة، اضغطي حفظ")),
      obj[key] && h("button", { type: "button", class: "btn ghost", onclick: () => change("") }, "إزالة")));
  draw();
  return box;
}

function videoField(obj, key) {
  const box = h("div", { class: "group" });
  const draw = () => box.replaceChildren(
    field(obj, key, "رابط الفيديو (MP4 مباشر يبدأ بـ https)، ويظهر فوق صورة الواجهة", "url"),
    h("div", { class: "media" },
      store.canUploadVideo && picker("رفع فيديو", "video/mp4,video/webm", false, ([f]) => f && run(async () => {
        const ref = await store.uploadVideo(f); added.push(ref); if (obj[key]) removed.push(obj[key]); obj[key] = ref; touch(); draw();
      }, "رُفع الفيديو، اضغطي حفظ")),
      obj[key] && h("button", { type: "button", class: "btn ghost", onclick: () => { removed.push(obj[key]); obj[key] = ""; touch(); draw(); } }, "إزالة الفيديو")),
    !store.canUploadVideo && h("p", { class: "hint" }, "رفع ملف الفيديو يتطلب Firebase Storage. يمكنك وضع رابط، أو نسخ الملف داخل assets وكتابة مساره."));
  draw();
  return box;
}

function galleryField(obj) {
  const box = h("div", { class: "field" });
  const move = (i, to) => { const a = obj.images; const [x] = a.splice(i, 1); a.splice(to, 0, x); touch(); draw(); };
  const draw = () => box.replaceChildren(h("span", {}, "صور الفستان (الأولى هي الغلاف)"),
    h("div", { class: "shots" }, obj.images.map((ref, i) => h("figure", {}, thumb(ref),
      h("div", {},
        i > 0 && h("button", { type: "button", onclick: () => move(i, 0) }, "غلاف"),
        i > 0 && h("button", { type: "button", "aria-label": "تقديم", onclick: () => move(i, i - 1) }, "→"),
        h("button", { type: "button", onclick: () => { removed.push(ref); obj.images.splice(i, 1); touch(); draw(); } }, "حذف"))))),
    picker("إضافة صور", "image/png,image/jpeg,image/webp", true, async (files) => {
      for (const f of files) await run(async () => {
        const ref = await store.uploadImage(f); added.push(ref); obj.images.push(ref); touch(); draw();
      });
    }));
  draw();
  return box;
}

async function cleanup(list, keepData) {
  const used = JSON.stringify(keepData);
  for (const ref of list) if (!used.includes(ref)) await store.deleteMedia(ref);
}
const resetFiles = () => { added = []; removed = []; dirty = false; };
async function discard() {
  if (dirty && !confirm("هناك تعديلات لم تُحفظ. تجاهلها؟")) return false;
  const orphans = added; resetFiles(); draft = null; editor = null;
  await cleanup(orphans, [S, collections, dresses]);
  return true;
}

/* ---------- الفساتين والمجموعات ---------- */
const emptyDress = () => ({ name: "", category: collections[0]?.id || "wedding", description: "", price: "", onRequest: true, status: "available", featured: false, isNew: true, visible: true, showOnHome: true, images: [], order: dresses.length + 1 });

function open(kind, item) { editor = { kind, item: clone(item) }; resetFiles(); render(); scrollTo(0, 0); }

async function reorder(name, list, i, step) {
  const a = [...list];
  if (!a[i + step]) return;
  [a[i], a[i + step]] = [a[i + step], a[i]];
  await run(async () => { for (let k = 0; k < a.length; k++) if (a[k].order !== k + 1) await store.save(name, { ...a[k], order: k + 1 }); });
}

function itemList(name, list, title, sub, cover) {
  return h("ul", { class: "list" }, list.map((x, i) => h("li", { class: x.visible === false ? "off" : "" },
    thumb(cover(x)),
    h("div", { class: "who" }, h("b", {}, title(x)), h("small", {}, sub(x))),
    h("div", { class: "tools" },
      h("button", { "aria-label": "أعلى", onclick: () => reorder(name, list, i, -1) }, "↑"),
      h("button", { "aria-label": "أسفل", onclick: () => reorder(name, list, i, 1) }, "↓"),
      h("button", { onclick: () => run(() => store.save(name, { ...x, visible: x.visible === false }), "تم") }, x.visible === false ? "إظهار" : "إخفاء"),
      h("button", { onclick: () => open(name, x) }, "تعديل"),
      h("button", { class: "danger", onclick: () => del(name, x) }, "حذف")))));
}

async function del(name, x) {
  if (name === "collections" && dresses.some((d) => d.category === x.id))
    return toast("المجموعة تحتوي فساتين. انقليها أو احذفيها أولًا، أو أخفي المجموعة.", true);
  if (!confirm(`حذف «${x.name}» نهائيًا؟`)) return;
  await run(async () => {
    await store.remove(name, x.id);
    if (name === "collections") {
      S.sections = S.sections.filter((s) => s.collectionId !== x.id);
      await store.saveSettings(S);
    }
    const refs = x.images || [x.image];
    await cleanup(refs.filter(Boolean), [S, collections.filter((c) => c.id !== x.id), dresses.filter((d) => d.id !== x.id)]);
  }, "تم الحذف");
}

function editorView() {
  const { kind, item } = editor, isDress = kind === "dresses";
  const submit = async (e) => {
    e.preventDefault();
    if (!item.name.trim()) return toast("اكتبي الاسم أولًا", true);
    const isNew = !item.id;
    const ok = await run(async () => {
      item.id = await store.save(kind, item);
      if (isNew && !isDress && !S.sections.some((s) => s.collectionId === item.id)) {
        const at = S.sections.findIndex((s) => s.type === "booking");
        S.sections.splice(at < 0 ? S.sections.length : at, 0, { id: "s-" + item.id, type: "collection", visible: true, collectionId: item.id, limit: 4 });
        await store.saveSettings(S);
      }
      const others = (isDress ? dresses : collections).filter((x) => x.id !== item.id);
      await cleanup([...removed, ...added], [S, item, others, isDress ? collections : dresses]);
    }, "تم الحفظ");
    if (ok) { resetFiles(); editor = null; render(); }
  };
  return h("form", { onsubmit: submit, class: "card" },
    h("h2", {}, (item.id ? "تعديل " : "إضافة ") + (isDress ? "فستان" : "مجموعة")),
    field(item, "name", "الاسم"),
    isDress && field(item, "category", "المجموعة (زفاف / سهرة / غيرها)", "select", { options: collections.map((c) => [c.id, c.name]) }),
    field(item, "description", "الوصف", "area"),
    isDress ? [
      field(item, "onRequest", "السعر عند الطلب", "check"),
      field(item, "price", "السعر (يظهر عند إلغاء «السعر عند الطلب»)"),
      field(item, "status", "حالة التوفر", "select", { options: [["available", S.texts.available], ["reserved", S.texts.reserved], ["unavailable", S.texts.unavailable]] }),
      field(item, "featured", "مميز", "check"),
      field(item, "isNew", "جديد (أحدث المجموعة)", "check"),
      field(item, "showOnHome", "يظهر في الصفحة الرئيسية", "check"),
      field(item, "visible", "ظاهر للزوار", "check"),
      galleryField(item)
    ] : [imageField(item, "image", "صورة المجموعة"), field(item, "visible", "ظاهرة للزوار", "check")],
    savebar(async () => { if (await discard()) render(); }));
}

const savebar = (cancel) => h("div", { class: "savebar" + (dirty ? " dirty" : "") },
  h("button", { type: "submit", class: "btn solid" }, "حفظ"),
  h("button", { type: "button", class: "btn ghost", onclick: cancel }, cancel.label || "إلغاء"));

/* ---------- صفحات الإعدادات ---------- */
function settingsForm(build) {
  draft ||= clone(S);
  const undo = async () => { if (await discard()) render(); };
  undo.label = "تراجع";
  return h("form", { onsubmit: async (e) => {
    e.preventDefault();
    if (await run(() => store.saveSettings(draft), "تم الحفظ، والموقع محدَّث")) {
      const gone = [...removed, ...added];
      S = clone(draft); resetFiles();
      await cleanup(gone, [S, collections, dresses]);
      render();
    }
  } }, build(draft), savebar(undo));
}
const card = (title, ...kids) => h("section", { class: "card" }, h("h2", {}, title), kids);

const TYPES = { banner: "بنر / إعلان", collection: "مجموعة", featured: "الفساتين المميزة", new: "أحدث التصاميم", custom: "قسم حر (نص وصورة)", booking: "الحجز والتواصل" };
function sectionsEditor(d) {
  const box = h("div");
  let adding = "custom";
  const draw = () => box.replaceChildren(
    ...d.sections.map((s, i) => {
      const move = (step) => { if (!d.sections[i + step]) return; [d.sections[i], d.sections[i + step]] = [d.sections[i + step], d.sections[i]]; touch(); draw(); };
      const col = collections.find((c) => c.id === s.collectionId);
      const linkFields = () => [field(s, "btnLabel", "نص الزر (اتركيه فارغًا لإخفائه)"), field(s, "link", "رابط الزر (#booking أو https://…)")];
      return h("details", { class: "section", open: s._open, ontoggle: (e) => Object.defineProperty(s, "_open", { value: e.target.open, writable: true, configurable: true, enumerable: false }) },
        h("summary", {}, `${TYPES[s.type]}: ${col?.name || s.title || ""}`, s.visible === false && h("em", {}, " (مخفي)")),
        h("div", { class: "tools" },
          h("button", { type: "button", onclick: () => move(-1) }, "↑ لأعلى"),
          h("button", { type: "button", onclick: () => move(1) }, "↓ لأسفل"),
          h("button", { type: "button", class: "danger", onclick: () => { if (confirm("حذف القسم؟")) { if (s.image) removed.push(s.image); d.sections.splice(i, 1); touch(); draw(); } } }, "حذف")),
        field(s, "visible", "ظاهر", "check"),
        s.type === "collection" ? [
          field(s, "collectionId", "المجموعة", "select", { options: collections.map((c) => [c.id, c.name]) }),
          field(s, "limit", "عدد الفساتين المعروضة", "number")
        ] : field(s, "title", "العنوان"),
        ["banner", "custom", "booking"].includes(s.type) && field(s, "text", "النص", "area"),
        ["banner", "custom"].includes(s.type) && [imageField(s, "image", "الصورة"), linkFields()]);
    }),
    h("div", { class: "add" },
      h("select", { onchange: (e) => (adding = e.target.value) }, ["custom", "banner", "collection", "featured", "new", "booking"].map((k) => h("option", { value: k, selected: k === adding }, TYPES[k]))),
      h("button", { type: "button", class: "btn", onclick: () => {
        if (adding === "booking" && d.sections.some((s) => s.type === "booking")) return toast("قسم الحجز موجود بالفعل", true);
        d.sections.push({ id: adding === "booking" ? "booking" : "s-" + Date.now().toString(36), type: adding, visible: true, title: "قسم جديد", text: "", image: "", btnLabel: "", link: "", collectionId: collections[0]?.id, limit: 4 });
        touch(); draw();
      } }, "إضافة قسم")));
  draw();
  return box;
}

const PAGES = {
  dresses: ["الفساتين", () => h("div", {},
    h("button", { class: "btn solid wide", onclick: () => collections.length ? open("dresses", emptyDress()) : toast("أضيفي مجموعة أولًا", true) }, "إضافة فستان جديد"),
    dresses.length ? itemList("dresses", dresses, (d) => d.name,
      (d) => [collections.find((c) => c.id === d.category)?.name, d.featured && "مميز", d.isNew && "جديد", d.visible === false && "مخفي"].filter(Boolean).join("، "),
      (d) => d.images?.[0])
    : h("div", { class: "center" }, h("p", {}, "لا توجد فساتين بعد."),
      !collections.length && h("button", { class: "btn", onclick: () => run(store.seed, "تم تحميل المحتوى التجريبي") }, "تحميل محتوى تجريبي للبدء")))],
  collections: ["المجموعات", () => h("div", {},
    h("button", { class: "btn solid wide", onclick: () => open("collections", { name: "", description: "", image: "", visible: true, order: collections.length + 1 }) }, "إضافة مجموعة"),
    itemList("collections", collections, (c) => c.name, (c) => `${dresses.filter((d) => d.category === c.id).length} فستان`, (c) => c.image))],
  home: ["الرئيسية", () => settingsForm((d) => [
    card("واجهة الصفحة (Hero)",
      imageField(d.hero, "image", "صورة الواجهة"), videoField(d.hero, "video"),
      field(d.hero, "eyebrow", "السطر الصغير"), field(d.hero, "title", "العنوان الرئيسي"), field(d.hero, "subtitle", "الوصف", "area"),
      field(d.hero.btn1, "label", "الزر الأول"), field(d.hero.btn1, "link", "رابط الزر الأول"),
      field(d.hero.btn2, "label", "الزر الثاني"), field(d.hero.btn2, "link", "رابط الزر الثاني")),
    card("أقسام الصفحة وترتيبها والبنرات", sectionsEditor(d))])],
  contact: ["التواصل", () => settingsForm((d) => card("بيانات التواصل",
    field(d.contact, "phone", "رقم الهاتف", "tel"),
    field(d.contact, "whatsapp", "رقم واتساب بكود الدولة (مثال: 201012345678)", "tel"),
    field(d.contact, "instagram", "Instagram", "url"), field(d.contact, "tiktok", "TikTok", "url"), field(d.contact, "facebook", "Facebook", "url"),
    field(d.contact, "address", "العنوان", "area"), field(d.contact, "hours", "مواعيد العمل", "area"),
    field(d.contact, "mapsUrl", "رابط الموقع على Google Maps", "url")))],
  settings: ["الإعدادات", () => settingsForm((d) => [
    card("الهوية", field(d, "name", "اسم الأتيليه"), imageField(d, "logo", "الشعار (PNG شفاف)"), imageField(d, "favicon", "Favicon")),
    card("الألوان", h("div", { class: "colors" },
      [["bg", "الخلفية"], ["panel", "الفحمي"], ["text", "النص"], ["silver", "الفضي"], ["gold", "الشامبانيا"]].map(([k, l]) => field(d.colors, k, l, "color")))),
    card("المقدمة ثلاثية الأبعاد",
      field(d.intro, "enabled", "تشغيل المقدمة", "check"),
      field(d.intro, "oncePerSession", "مرة واحدة في كل زيارة", "check"),
      field(d.intro, "tagline", "الجملة أسفل الشعار"),
      field(d.intro, "speed", "السرعة", "select", { options: [[0.8, "هادئة"], [1, "عادية"], [1.35, "سريعة"]].map(([v, l]) => [String(v), l]) }),
      imageField(d.intro, "logo", "شعار بديل للمقدمة (PNG شفاف). فارغ = شعار AY المجسم"))])],
  texts: ["النصوص", () => settingsForm((d) => card("كل نصوص الموقع", Object.entries(TEXT_LABELS).map(([k, l]) => field(d.texts, k, l))))],
  backup: ["نسخ احتياطي", () => card("نسخ احتياطي ونقل المحتوى",
    h("p", { class: "hint" }, "نزّلي نسخة من المحتوى والصور، أو استرجعيها (مفيد لنقل ما أدخلتِه في الوضع التجريبي إلى Firebase). ملفات الفيديو المرفوعة لا تدخل في النسخة."),
    h("div", { class: "media" },
      h("button", { class: "btn solid", onclick: () => run(async () => {
        const blob = new Blob([JSON.stringify(await store.exportAll(S, collections, dresses))], { type: "application/json" });
        const a = h("a", { href: URL.createObjectURL(blob), download: "ay-backup.json" });
        document.body.append(a); a.click(); a.remove();
      }) }, "تنزيل نسخة"),
      picker("استرجاع نسخة", "application/json", false, ([f]) => f && confirm("سيُكتب محتوى الملف فوق الحالي. متابعة؟") &&
        run(async () => store.importAll(JSON.parse(await f.text())), "تم الاسترجاع"))))]
};

/* ---------- الإطار ---------- */
function render() {
  if (!S) return;
  applyTheme(S.colors);
  const tabs = Object.entries(PAGES).map(([k, [label]]) => h("button", {
    class: k === tab ? "on" : "", onclick: async () => { if (await discard()) { tab = k; render(); scrollTo(0, 0); } }
  }, label));
  root.replaceChildren(
    h("header", {},
      h("b", {}, S.name),
      h("a", { href: "index.html", target: "_blank" }, "عرض الموقع"),
      !store.isDemo && h("button", { onclick: () => store.logout() }, "خروج")),
    store.isDemo && h("p", { class: "demo" }, "وضع تجريبي: التعديلات تُحفظ في هذا المتصفح فقط. اربطي Firebase لتظهر لكل الزوار (انظري README)."),
    h("nav", {}, tabs),
    h("main", {}, editor ? editorView() : PAGES[tab][1]()));
}

/* تحديثات قاعدة البيانات لا تعيد رسم نموذج قيد التعديل */
const refresh = () => { if (!editor && !draft) render(); };

function start() {
  let pending = 3;
  const got = () => { if (--pending <= 0) refresh(); };
  const onError = (e) => toast(explain(e), true);
  store.watchSettings((v) => { S = v; got(); }, onError);
  store.watch("collections", (v) => { collections = v; got(); }, { admin: true, onError });
  store.watch("dresses", (v) => { dresses = v; got(); }, { admin: true, onError });
}

function loginView(message = "") {
  const f = { email: "", password: "" };
  root.replaceChildren(h("form", { class: "card login", onsubmit: async (e) => {
    e.preventDefault();
    try { await store.login(f.email, f.password); }
    catch { toast("البريد أو كلمة المرور غير صحيحة", true); }
  } },
    h("h1", {}, "لوحة التحكم"), message && h("p", { class: "demo" }, message),
    field(f, "email", "البريد الإلكتروني", "email"), field(f, "password", "كلمة المرور", "password"),
    h("button", { class: "btn solid wide" }, "دخول"),
    h("button", { type: "button", class: "btn ghost wide", onclick: () => f.email
      ? run(() => store.resetPassword(f.email), "إن كان البريد مسجلًا ستصلك رسالة") : toast("اكتبي البريد أولًا", true) }, "نسيت كلمة المرور")));
  dirty = false;
}

store.init().then(() => {
  let started = false;
  store.onAuth((user, ok) => {
    if (user && ok) { if (!started) { started = true; start(); } else render(); return; }
    if (started) return location.reload();
    if (user) store.logout().then(() => loginView("هذا الحساب غير مصرح له بالإدارة."));
    else if (!root.querySelector(".login")) loginView();
  });
}).catch((e) => { console.error(e); root.textContent = "تعذر الاتصال بـ Firebase. تحققي من الإعدادات والإنترنت."; });
