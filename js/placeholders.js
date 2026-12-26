// صور مؤقتة مرسومة بالكود، تُستبدل بصور الفساتين الحقيقية من لوحة التحكم.
const tones = [["#f3eee6", "#9d968c"], ["#e9dcc3", "#8d7650"], ["#cfd1d6", "#6e7178"], ["#7a2f45", "#2c0f1a"]];
const dresses = {
  wedding: [
    "M370 420 Q400 440 430 420 L445 560 C520 700 640 930 690 1080 Q400 1150 110 1080 C160 930 280 700 355 560Z",
    "M365 420 Q400 445 435 420 L440 560 C460 640 455 760 440 850 C500 960 620 1060 700 1100 Q400 1140 230 1090 C330 1010 360 940 360 850 C345 760 340 640 360 560Z",
    "M372 415 L400 450 L428 415 L440 560 C480 740 520 940 560 1100 Q400 1125 250 1100 C290 940 320 740 360 560Z"
  ],
  evening: [
    "M368 418 Q405 445 432 405 L440 560 C475 700 470 900 490 1100 L320 1100 C335 900 325 700 360 560Z",
    "M372 415 L400 480 L428 415 L438 555 C500 730 560 930 620 1085 Q420 1140 260 1095 C330 900 300 720 362 555Z",
    "M365 425 Q400 405 435 425 L445 560 C530 690 560 860 600 1070 Q500 1040 430 1110 Q330 1060 215 1095 C260 900 290 700 355 560Z"
  ]
};
export function placeholder(ref) {
  const [, kind, raw] = ref.split(":");
  const n = Number(raw) || 1;
  const evening = kind === "evening";
  let [a, b] = tones[evening ? [2, 1, 3][(n - 1) % 3] : (n - 1) % 2];
  if (evening && n % 3 === 1) [a, b] = ["#4a4b52", "#121216"];
  const list = dresses[evening ? "evening" : "wedding"];
  const path = list[(n - 1) % 3];
  const folds = [0, 1, 2, 3, 4, 5, 6].map((i) =>
    `<path d="M${385 + i * 5} 565 Q${300 + i * 35} 820 ${170 + i * 80} 1140" stroke="${i % 2 ? "#fff" : "#000"}" stroke-opacity=".16" stroke-width="${7 + (i % 3) * 5}" fill="none"/>`).join("");
  const body = `<ellipse cx="400" cy="1110" rx="330" ry="38" fill="#000" opacity=".55"/>
<path d="M388 300h24v55q45 12 62 50l-30 25q-44 22-88 0l-30-25q17-38 62-50z" fill="#3a332e"/><ellipse cx="400" cy="268" rx="34" ry="42" fill="#3a332e"/>
<g clip-path="url(#c)"><rect width="800" height="1200" fill="url(#g)"/>${folds}</g>`;
  const view = kind === "detail" ? "210 420 380 570" : "0 0 800 1200";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="800" height="1200" preserveAspectRatio="xMidYMid slice">
<defs><radialGradient id="bg" cx="50%" cy="32%" r="75%"><stop stop-color="#3b3835"/><stop offset=".55" stop-color="#1b1a1b"/><stop offset="1" stop-color="#09090a"/></radialGradient>
<linearGradient id="g" x1="0" x2="1" y1="0" y2="0.4"><stop offset=".15" stop-color="${b}"/><stop offset=".48" stop-color="${a}"/><stop offset=".85" stop-color="${b}"/></linearGradient>
<clipPath id="c"><path d="${path}"/></clipPath></defs>
<rect x="-200" y="-200" width="1200" height="1600" fill="url(#bg)"/>
<path d="M150 1200V420a250 250 0 01500 0v780" fill="none" stroke="#cdb488" stroke-opacity=".22" stroke-width="2"/>
${body}</svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
