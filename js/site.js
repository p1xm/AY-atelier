import * as store from "./store.js";
import { h, safeUrl, applyTheme } from "./ui.js";
import { installButton } from "./install.js";

const app = document.getElementById("app");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = () => innerWidth < 800;
let S, collections, dresses, failed = false;
const t = (k) => S.texts[k];

/* ---------- صور تُحمَّل عند الاقتراب ---------- */
const loader = new IntersectionObserver((entries) => entries.forEach(async (e) => {
  if (!e.isIntersecting) return;
  loader.unobserve(e.target);
  const img = e.target;
  const url = await store.resolve(img.dataset.ref, img.dataset.small === "1" || small()).catch(() => "");
  if (url) { img.onload = () => img.classList.add("loaded"); img.src = url; }
}), { rootMargin: "500px" });
function pic(ref, alt, attrs = {}) {
  const img = h("img", { alt, decoding: "async", "data-ref": ref || "", ...attrs });
  if (ref) loader.observe(img);
  return img;
}
const reveal = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("in"); reveal.unobserve(e.target); }
}), { threshold: 0.08 });

/* ---------- عناصر متكررة ---------- */
const visibleCols = () => collections.filter((c) => c.visible !== false);
const allDresses = () => dresses.filter((d) => d.visible !== false && visibleCols().some((c) => c.id === d.category));
const colName = (id) => collections.find((c) => c.id === id)?.name || "";
const price = (d) => (d.onRequest || !d.price ? t("priceOnRequest") : `${d.price} ${t("currency")}`);
const status = (d) => t(d.status || "available");
const wa = (msg) => `https://wa.me/${(S.contact.whatsapp || "").replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;
const ext = { target: "_blank", rel: "noopener noreferrer" };
const button = (label, href, cls = "", extra = {}) => h("a", { class: "btn " + cls, href: safeUrl(href), ...extra }, label);
const heading = (title, sub) => h("div", { class: "heading reveal" }, h("h2", {}, title), sub && h("p", {}, sub));

function look(d) {
  const href = "#/dress/" + encodeURIComponent(d.id);
  return h("article", { class: "look reveal" },
    h("a", { class: "frame", href, "aria-label": d.name }, pic(d.images?.[0], d.name),
      d.isNew && h("span", { class: "badge" }, t("newBadge"))),
    h("div", { class: "caption" },
      h("small", {}, colName(d.category)),
      h("h3", {}, h("a", { href }, d.name)),
      h("p", { class: "meta" }, price(d), h("i"), status(d)),
      h("a", { class: "link", href }, t("viewDress"))));
}
const editorial = (list) => list.length
  ? h("div", { class: "editorial" }, list.map(look))
  : h("p", { class: "empty" }, t("empty"));

/* ---------- أقسام الصفحة الرئيسية ---------- */
function hero() {
  const x = S.hero;
  const media = h("div", { class: "hero-media", "data-parallax": "0.25" }, pic(x.image, ""));
  if (x.video && !reduced) store.resolve(x.video).then((src) => {
    if (!src) return;
    const v = h("video", { src, muted: true, autoplay: true, loop: true, playsinline: true, preload: "metadata" });
    v.oncanplay = () => v.classList.add("loaded");
    media.append(v);
  });
  return h("section", { class: "hero" }, media,
    h("div", { class: "hero-copy" },
      S.logo ? pic(S.logo, S.name, { class: "hero-logo" }) : h("div", { class: "monogram", dir: "ltr" }, "AY"),
      h("p", { class: "eyebrow" }, x.eyebrow),
      h("p", { class: "brand" }, S.name),
      h("h1", {}, x.title),
      h("p", { class: "lead" }, x.subtitle),
      h("div", { class: "actions" },
        x.btn1.label && button(x.btn1.label, x.btn1.link, "solid"),
        x.btn2.label && button(x.btn2.label, x.btn2.link))));
}

const SECTION = {
  banner: (s) => h("section", { class: "banner reveal", id: s.id },
    s.image && pic(s.image, "", { class: "banner-bg" }),
    h("div", {}, h("h2", {}, s.title), h("p", {}, s.text)),
    s.btnLabel && button(s.btnLabel, s.link)),
  collection: (s) => {
    const c = visibleCols().find((c) => c.id === s.collectionId);
    if (!c) return null;
    const list = allDresses().filter((d) => d.category === c.id && d.showOnHome !== false);
    return h("section", { class: "block", id: "c-" + c.id },
      h("div", { class: "cover reveal" }, h("div", { class: "cover-img", "data-parallax": "0.12" }, pic(c.image, c.name)),
        h("div", { class: "cover-copy" }, h("h2", {}, c.name), h("p", {}, c.description))),
      editorial(list.slice(0, Number(s.limit) || 4)),
      h("div", { class: "center" }, button(t("viewAll"), "#/collection/" + c.id)));
  },
  featured: (s) => picks(s, (d) => d.featured),
  new: (s) => picks(s, (d) => d.isNew),
  custom: (s) => h("section", { class: "block story" + (s.image ? "" : " solo"), id: s.id },
    s.image && h("div", { class: "frame reveal" }, pic(s.image, s.title)),
    h("div", { class: "reveal" }, h("h2", {}, s.title), h("p", {}, s.text), s.btnLabel && button(s.btnLabel, s.link))),
  booking: (s) => booking(s)
};
function picks(s, test) {
  const list = allDresses().filter((d) => test(d) && d.showOnHome !== false);
  if (!list.length) return null;
  return h("section", { class: "block", id: s.id }, heading(s.title),
    h("div", { class: "runway" }, list.map(look)));
}

function booking(s = S.sections.find((x) => x.type === "booking") || { title: t("navBooking"), text: "" }) {
  const c = S.contact;
  const row = (label, value) => value && h("div", { class: "row" }, h("dt", {}, label), h("dd", {}, value));
  const social = [["Instagram", c.instagram], ["TikTok", c.tiktok], ["Facebook", c.facebook]]
    .filter(([, u]) => u && safeUrl(u) !== "#").map(([n, u]) => h("a", { href: safeUrl(u), ...ext }, n));
  const query = encodeURIComponent(c.address || S.name);
  const embed = /^https:\/\/www\.google\.com\/maps\/embed/.test(c.mapsUrl || "") ? c.mapsUrl
    : `https://www.google.com/maps?q=${query}&output=embed&hl=ar`;
  const open = c.mapsUrl && !/\/maps\/embed/.test(c.mapsUrl) ? safeUrl(c.mapsUrl)
    : `https://www.google.com/maps/search/?api=1&query=${query}`;
  return h("section", { class: "block booking", id: "booking" }, heading(s.title, s.text),
    h("div", { class: "booking-grid reveal" },
      h("div", {},
        h("div", { class: "actions" },
          c.whatsapp && button(t("whatsapp"), wa(t("waBooking")), "solid", ext),
          c.phone && button(t("call"), "tel:" + c.phone.replace(/[^\d+]/g, ""))),
        h("dl", {}, row(t("address"), c.address), row(t("hours"), c.hours),
          row(t("call"), c.phone && h("bdi", { dir: "ltr" }, c.phone))),
        h("div", { class: "social" }, social)),
      c.address && h("div", { class: "map" },
        h("iframe", { src: embed, loading: "lazy", title: "Google Maps", referrerpolicy: "no-referrer-when-downgrade" }),
        h("a", { class: "link", href: open, ...ext }, t("map")))));
}

/* ---------- الصفحات ---------- */
const views = {
  home: () => [hero(), ...S.sections.filter((s) => s.visible !== false).map((s) => SECTION[s.type]?.(s))],
  collection(id) {
    const c = visibleCols().find((c) => c.id === id);
    if (!c) return views.home();
    return [h("section", { class: "page-cover" }, h("div", { class: "cover-img", "data-parallax": "0.2" }, pic(c.image, c.name)),
      h("div", { class: "cover-copy" }, h("h1", {}, c.name), h("p", {}, c.description))),
      h("section", { class: "block" }, editorial(allDresses().filter((d) => d.category === id))), booking()];
  },
  dress(id) {
    const d = allDresses().find((d) => d.id === id);
    if (!d) return views.home();
    const related = allDresses().filter((x) => x.category === d.category && x.id !== d.id).slice(0, 3);
    return [h("section", { class: "detail" },
      h("div", { class: "gallery" }, (d.images || []).map((ref, i) => h("button", { type: "button", class: "frame", "aria-label": `${d.name} ${i + 1}`, onclick: () => zoom(ref, d.name) }, pic(ref, d.name)))),
      h("div", { class: "info" },
        h("a", { class: "link", href: "#/collection/" + d.category }, t("back")),
        h("small", {}, colName(d.category)), h("h1", {}, d.name),
        h("p", { class: "price" }, price(d)),
        h("p", { class: "meta" }, status(d), d.isNew && [h("i"), t("newBadge")]),
        h("p", { class: "desc" }, d.description),
        button(t("inquire"), wa(`${t("waMessage")}: ${d.name}\n${location.href}`), "solid", ext))),
      related.length > 0 && h("section", { class: "block" }, heading(t("related")), h("div", { class: "runway" }, related.map(look)))];
  }
};

function zoom(ref, alt) {
  const dlg = h("dialog", { class: "zoom", onclick: () => dlg.close(), onclose: () => dlg.remove() }, pic(ref, alt, { class: "loaded" }));
  document.body.append(dlg); dlg.showModal();
}

/* ---------- الإطار العام ---------- */
async function chrome() {
  applyTheme(S.colors);
  document.title = `${S.name} — ${t("pageTitle")}`;
  if (S.favicon) store.resolve(S.favicon, true).then((u) => u && (document.getElementById("favicon").href = u));
  const links = [h("a", { href: "#/" }, t("navHome")),
    ...visibleCols().map((c) => h("a", { href: "#/collection/" + c.id }, c.name)),
    h("a", { href: "#booking" }, t("navBooking"))];
  const nav = h("nav", { id: "nav", onclick: () => toggle(false) }, links);
  const burger = h("button", { class: "burger", type: "button", "aria-label": "القائمة", "aria-expanded": "false", "aria-controls": "nav", onclick: () => toggle() }, h("span"), h("span"));
  function toggle(force) {
    const open = document.body.classList.toggle("menu", force);
    burger.setAttribute("aria-expanded", open);
  }
  toggle(false);
  document.getElementById("header").replaceChildren(
    h("a", { class: "logo", href: "#/" }, S.logo ? pic(S.logo, S.name, { "data-small": "1" }) : h("b", { dir: "ltr" }, "AY"), h("span", {}, S.name)),
    nav, h("div", { class: "head-tools" }, installButton(S.texts), burger));
  document.getElementById("footer").replaceChildren(
    h("p", { class: "monogram", dir: "ltr" }, "AY"), h("p", {}, t("footer")), h("p", {}, `© ${new Date().getFullYear()} ${S.name}`),
    h("button", { type: "button", class: "link", onclick: () => { sessionStorage.removeItem("ay-intro"); location.hash = ""; location.reload(); } }, t("replay")));
  document.getElementById("float").replaceChildren(S.contact.whatsapp
    ? h("a", { class: "wa", href: wa(t("waBooking")), "aria-label": t("whatsapp"), ...ext }, t("whatsapp")) : "");
}

let last = null;
function render() {
  if (!S || !collections || !dresses) return;
  chrome();
  const hash = location.hash;
  const [, route, id] = hash.startsWith("#/") ? hash.split("/") : [];
  const key = route ? `${route}/${id}` : "home";
  const y = scrollY;
  const nodes = (views[route]?.(decodeURIComponent(id || "")) || views.home()).filter(Boolean);
  if (failed) nodes.unshift(h("p", { class: "empty error" }, "تعذر تحميل بعض البيانات. حاولي تحديث الصفحة."));
  app.replaceChildren(...nodes);
  app.querySelectorAll(".reveal").forEach((el) => reveal.observe(el));
  const anchor = !hash.startsWith("#/") && hash.slice(1);
  const target = anchor === "collections" ? app.querySelector("[id^='c-']") : anchor && document.getElementById(anchor);
  if (key === last && !anchor) scrollTo({ top: y, behavior: "instant" });
  else if (target) target.scrollIntoView();
  else scrollTo({ top: 0, behavior: "instant" });
  last = key;
  onScroll();
}

let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    document.body.classList.toggle("scrolled", scrollY > 40);
    if (reduced) return;
    app.querySelectorAll("[data-parallax]").forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) el.style.transform = `translate3d(0,${-r.top * el.dataset.parallax}px,0)`;
    });
  });
}
addEventListener("scroll", onScroll, { passive: true });
addEventListener("hashchange", render);
// رابط نفس القسم لا يطلق hashchange
addEventListener("click", (e) => {
  const a = e.target.closest?.('a[href^="#"]');
  if (a && a.getAttribute("href") === location.hash) { e.preventDefault(); render(); document.getElementById(location.hash.slice(1))?.scrollIntoView(); }
});

/* ---------- البدء ---------- */
async function intro(settingsReady) {
  const root = document.getElementById("intro");
  const end = () => { root.remove(); document.body.classList.remove("locked"); };
  const seen = () => { try { return sessionStorage.getItem("ay-intro"); } catch { return null; } };
  clearTimeout(window.introGuard);
  const skip = root.querySelector("button");
  let skipped = false;
  skip.onclick = () => { skipped = true; end(); };
  if (reduced || (location.hash && location.hash !== "#/")) return end();
  await Promise.race([settingsReady, new Promise((r) => setTimeout(r, 1800))]);
  if (skipped) return;
  const o = S?.intro || {};
  if (o.enabled === false || (o.oncePerSession !== false && seen())) return end();
  root.querySelector(".intro-tag").textContent = o.tagline ?? "حيث تُحاك الأحلام";
  skip.textContent = S?.texts.skip || skip.textContent;
  try {
    const { playIntro } = await import("./intro.js");
    const logoUrl = o.logo ? await store.resolve(o.logo).catch(() => "") : "";
    if (skipped) return;
    await playIntro(root, { logoUrl, speed: Number(o.speed) || 1, gold: S?.colors.gold });
    document.body.classList.remove("locked");
    sessionStorage.setItem("ay-intro", "1");
  } catch (e) { console.warn("intro", e); end(); }
}

let ready;
const settingsReady = new Promise((r) => (ready = r));
const fail = (e) => { console.error(e); failed = true; S ||= null; collections ||= []; dresses ||= []; render(); };
const booted = store.init();
intro(booted.then(() => settingsReady));
booted.then(async () => {
  const { DEFAULT_SETTINGS } = await import("./defaults.js");
  store.watchSettings((v) => { S = v; ready(); render(); }, (e) => { S = DEFAULT_SETTINGS; ready(); fail(e); });
  store.watch("collections", (v) => { collections = v; render(); }, { onError: fail });
  store.watch("dresses", (v) => { dresses = v; render(); }, { onError: fail });
}).catch((e) => { console.error(e); app.replaceChildren(h("p", { class: "empty error" }, "تعذر الاتصال بالخادم. تحققي من الإنترنت ثم حدّثي الصفحة.")); });
