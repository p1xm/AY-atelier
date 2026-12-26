// زر تثبيت الموقع كتطبيق (PWA).
let prompt = null;
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); prompt = e; });
addEventListener("appinstalled", () => { prompt = null; document.querySelectorAll(".install").forEach((b) => (b.hidden = true)); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch((e) => console.warn(e));

function help(texts) {
  const dlg = document.createElement("dialog");
  dlg.className = "install-help";
  const title = document.createElement("h3"), body = document.createElement("p"), close = document.createElement("button");
  title.textContent = texts.install;
  body.textContent = ios ? texts.installIos : texts.installOther;
  close.className = "btn"; close.type = "button"; close.textContent = texts.close;
  close.onclick = () => dlg.close();
  dlg.onclose = () => dlg.remove();
  dlg.append(title, body, close);
  document.body.append(dlg);
  dlg.showModal();
}

export function installButton(texts) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "install";
  b.textContent = texts.install;
  b.hidden = standalone();
  b.onclick = async () => {
    if (!prompt) return help(texts);
    const p = prompt; prompt = null; // يُستخدم مرة واحدة
    await p.prompt();
  };
  return b;
}
