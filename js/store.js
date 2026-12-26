// طبقة البيانات: Firebase عند توفر الإعدادات، وإلا وضع تجريبي محلي (IndexedDB).
import { firebaseConfig, IMAGE_STORE } from "./firebase-config.js";
import { DEFAULT_SETTINGS, DEFAULT_COLLECTIONS, DEFAULT_DRESSES } from "./defaults.js";
import { placeholder } from "./placeholders.js";

export const isDemo = !firebaseConfig.apiKey;
export const canUploadVideo = isDemo || IMAGE_STORE === "storage";
const V = "https://www.gstatic.com/firebasejs/10.14.1/";
let fb, idb, channel;
const cache = new Map();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function merge(base, over) {
  if (Array.isArray(base) || typeof base !== "object" || !base) return over === undefined ? base : over;
  const out = { ...base };
  for (const k in over || {}) out[k] = merge(base[k], over[k]);
  return out;
}

/* ---------- الوضع التجريبي ---------- */
const req = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const kv = async (mode, fn) => req(fn(idb.transaction("kv", mode).objectStore("kv")));
const dGet = (k) => kv("readonly", (s) => s.get(k));
const dSet = (k, v) => kv("readwrite", (s) => s.put(v, k));
const dDel = (k) => kv("readwrite", (s) => s.delete(k));
const listeners = new Set();
const ping = () => { listeners.forEach((f) => f()); channel?.postMessage(1); };
const demoList = async (name) =>
  (await dGet(name)) || structuredClone(name === "dresses" ? DEFAULT_DRESSES : DEFAULT_COLLECTIONS);

export async function init() {
  if (isDemo) {
    const open = indexedDB.open("ay-demo", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("kv");
    idb = await req(open);
    if (window.BroadcastChannel) {
      channel = new BroadcastChannel("ay-demo");
      channel.onmessage = () => listeners.forEach((f) => f());
    }
    return;
  }
  const [app, fs, auth] = await Promise.all(
    ["firebase-app.js", "firebase-firestore.js", "firebase-auth.js"].map((f) => import(V + f)));
  const a = app.initializeApp(firebaseConfig);
  let db;
  try { db = fs.initializeFirestore(a, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); }
  catch { db = fs.getFirestore(a); }
  fb = { fs, auth, db, au: auth.getAuth(a), app: a };
  if (IMAGE_STORE === "storage") {
    fb.st = await import(V + "firebase-storage.js");
    fb.bucket = fb.st.getStorage(a);
  }
}

/* ---------- الإعدادات ---------- */
export function watchSettings(cb, onError) {
  if (isDemo) {
    const run = async () => cb(merge(DEFAULT_SETTINGS, await dGet("settings")));
    listeners.add(run); run(); return;
  }
  const { fs, db } = fb;
  fs.onSnapshot(fs.doc(db, "site", "settings"), (s) => cb(merge(DEFAULT_SETTINGS, s.data())), onError);
}
export async function saveSettings(value) {
  if (isDemo) { await dSet("settings", value); return ping(); }
  await fb.fs.setDoc(fb.fs.doc(fb.db, "site", "settings"), value);
}

/* ---------- الفساتين والمجموعات ---------- */
export function watch(name, cb, { admin = false, onError } = {}) {
  const sort = (a) => a.sort((x, y) => (x.order ?? 0) - (y.order ?? 0));
  if (isDemo) {
    const run = async () => {
      const all = sort(await demoList(name));
      cb(admin ? all : all.filter((x) => x.visible !== false));
    };
    listeners.add(run); run(); return;
  }
  const { fs, db } = fb;
  const col = fs.collection(db, name);
  // الزائر يستعلم عن العناصر الظاهرة فقط، وقواعد الأمان تفرض ذلك.
  const q = admin ? col : fs.query(col, fs.where("visible", "==", true));
  fs.onSnapshot(q, (s) => cb(sort(s.docs.map((d) => ({ ...d.data(), id: d.id })))), onError);
}
export async function save(name, item) {
  const id = item.id || uid();
  const value = { ...item, id };
  if (isDemo) {
    const all = await demoList(name);
    const i = all.findIndex((x) => x.id === id);
    i < 0 ? all.push(value) : (all[i] = value);
    await dSet(name, all); ping();
  } else await fb.fs.setDoc(fb.fs.doc(fb.db, name, id), value);
  return id;
}
export async function remove(name, id) {
  if (isDemo) { await dSet(name, (await demoList(name)).filter((x) => x.id !== id)); return ping(); }
  await fb.fs.deleteDoc(fb.fs.doc(fb.db, name, id));
}

/* ---------- الصور والملفات ---------- */
async function compress(file, max, quality, limit) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const c = document.createElement("canvas");
  const png = file.type === "image/png" || file.type === "image/webp"; // للحفاظ على الشفافية
  for (;;) {
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    c.width = Math.max(1, Math.round(bmp.width * s));
    c.height = Math.max(1, Math.round(bmp.height * s));
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    let url = c.toDataURL("image/webp", quality);
    if (!url.startsWith("data:image/webp")) url = c.toDataURL(png ? "image/png" : "image/jpeg", quality);
    if (url.length <= limit) return url;
    if (quality > 0.55) quality -= 0.1; else max = Math.round(max * 0.8);
  }
}
const toBlob = async (url) => (await fetch(url)).blob();

async function putMedia(id, data) {
  if (isDemo) await dSet("media:" + id, data);
  else await fb.fs.setDoc(fb.fs.doc(fb.db, "media", id), { data });
}

export async function uploadImage(file) {
  if (!file.type.startsWith("image/")) throw new Error("الملف ليس صورة");
  if (file.type === "image/svg+xml") throw new Error("استخدمي صورة PNG أو JPG أو WebP");
  const id = uid();
  const big = await compress(file, 1800, 0.86, 950000);
  if (!isDemo && IMAGE_STORE === "storage") {
    const r = fb.st.ref(fb.bucket, `media/${id}.webp`);
    const b = await toBlob(big);
    await fb.st.uploadBytes(r, b, { contentType: b.type, cacheControl: "public,max-age=31536000" });
    return fb.st.getDownloadURL(r);
  }
  await putMedia(id, big);
  await putMedia(id + "_s", await compress(file, 900, 0.8, 250000));
  return "media:" + id;
}

export async function uploadVideo(file) {
  if (!canUploadVideo) throw new Error("رفع الفيديو يتطلب Firebase Storage. استخدمي رابط فيديو مباشر.");
  if (!file.type.startsWith("video/")) throw new Error("الملف ليس فيديو");
  if (file.size > 25e6) throw new Error("حجم الفيديو أكبر من 25 ميجا");
  const id = uid();
  if (isDemo) { await dSet("media:" + id, file); return "media:" + id; }
  const r = fb.st.ref(fb.bucket, `media/${id}`);
  await fb.st.uploadBytes(r, file, { contentType: file.type });
  return fb.st.getDownloadURL(r);
}

export async function resolve(ref, small = false) {
  if (!ref) return "";
  if (ref.startsWith("ph:")) return placeholder(ref);
  if (!ref.startsWith("media:")) return /^(https:|assets\/)/.test(ref) ? ref : "";
  const key = ref.slice(6) + (small ? "_s" : "");
  if (cache.has(key)) return cache.get(key);
  const p = (async () => {
    let v = isDemo ? await dGet("media:" + key)
      : (await fb.fs.getDoc(fb.fs.doc(fb.db, "media", key))).data()?.data;
    if (!v) return small ? resolve(ref) : "";
    if (v instanceof Blob) return URL.createObjectURL(v);
    return /^data:(image|video)\//.test(v) ? v : "";
  })();
  cache.set(key, p);
  p.catch(() => cache.delete(key));
  return p;
}

export async function deleteMedia(ref) {
  if (!ref) return;
  try {
    if (ref.startsWith("media:")) {
      for (const k of [ref.slice(6), ref.slice(6) + "_s"]) {
        cache.delete(k);
        isDemo ? await dDel("media:" + k) : await fb.fs.deleteDoc(fb.fs.doc(fb.db, "media", k));
      }
    } else if (fb?.st && ref.includes("firebasestorage")) await fb.st.deleteObject(fb.st.ref(fb.bucket, ref));
  } catch (e) { console.warn(e); }
}

/* ---------- الدخول ---------- */
export function onAuth(cb) {
  if (isDemo) return cb({ email: "وضع تجريبي" }, true);
  fb.auth.onAuthStateChanged(fb.au, async (user) => {
    if (!user) return cb(null, false);
    let ok = false;
    try { ok = (await fb.fs.getDoc(fb.fs.doc(fb.db, "admins", user.uid))).exists(); } catch { /* غير مصرح */ }
    cb(user, ok);
  });
}
export const login = (email, password) => fb.auth.signInWithEmailAndPassword(fb.au, email, password);
export const logout = () => fb.auth.signOut(fb.au);
export const resetPassword = (email) => fb.auth.sendPasswordResetEmail(fb.au, email);

/* ---------- تحميل المحتوى التجريبي والنسخ الاحتياطي ---------- */
export async function seed() {
  for (const c of DEFAULT_COLLECTIONS) await save("collections", c);
  for (const x of DEFAULT_DRESSES) await save("dresses", x);
}

export async function exportAll(settings, collections, dresses) {
  const data = { settings, collections, dresses, media: {} };
  for (const ref of new Set(JSON.stringify(data).match(/media:[a-z0-9]+/g) || [])) {
    for (const small of [false, true]) {
      const v = await resolve(ref, small);
      if (v.startsWith("data:")) data.media[ref.slice(6) + (small ? "_s" : "")] = v;
    }
  }
  return data;
}
export async function importAll(data) {
  if (!data?.settings || !Array.isArray(data.dresses) || !Array.isArray(data.collections)) throw new Error("ملف غير صالح");
  for (const [k, v] of Object.entries(data.media || {}))
    if (/^[a-z0-9_]+$/.test(k) && /^data:image\//.test(v)) await putMedia(k, v);
  for (const c of data.collections) await save("collections", c);
  for (const x of data.dresses) await save("dresses", x);
  await saveSettings(data.settings);
  cache.clear();
}
