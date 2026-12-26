// أدوات مشتركة بين الموقع ولوحة التحكم.
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k.startsWith("on")) el[k] = v;
    else if (k === "class") el.className = v;
    else if (["value", "checked", "selected", "muted"].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat(9).filter((c) => c != null && c !== false));
  return el;
}
export const safeUrl = (u) => (/^(#|https?:\/\/|tel:|mailto:|assets\/)/i.test(u || "") ? u : "#");
export function applyTheme(colors) {
  for (const [k, v] of Object.entries(colors || {}))
    if (/^#[0-9a-f]{6}$/i.test(v)) document.documentElement.style.setProperty("--" + k, v);
}
