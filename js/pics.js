// 상품 그림 36개. 모두 같은 배경, 같은 크기, 같은 그림체로 그려서 그림 때문에 특정 상품이 더 끌리지 않게 함
{
const C = { rice: "#fbf8f0", grain: "#e4dcc8", green: "#5f9e4f", dark: "#2f6b45", orange: "#ee8b3a", red: "#cf4632", egg: "#f6c945", beef: "#8a5238", chick: "#e9c08c", pork: "#c98a5e", white: "#fffdf6", mush: "#b08d6a", line: "#c9c2b4", brown: "#7a4a2b" };
const n = v => +v.toFixed(1);
const at = (x, y, a, s) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${Math.round(a)})">${s}</g>`;
const el = (rx, ry, f, extra = "") => `<ellipse rx="${rx}" ry="${ry}" fill="${f}" ${extra}/>`;
const bx = (w, h, r, f, extra = "") => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${extra}/>`;
const circ = (x, y, r, f, extra = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${f}" ${extra}/>`;

// 재료 조각
const P = {
  leaf: at(0, 0, 0, el(5, 2.6, C.green) + `<path d="M-4 0H4" stroke="#fff6" stroke-width=".8"/>`),
  scallion: `<circle r="2.4" fill="none" stroke="${C.green}" stroke-width="1.8"/>`,
  carrot: bx(4.6, 4.6, 1.2, C.orange),
  chicken: bx(13, 5, 2.4, C.chick) + `<path d="M-4 -1.8L-2 1.8M1 -1.8L3 1.8" stroke="#c08d52" stroke-width="1"/>`,
  shred: bx(11, 2.8, 1.4, "#f3d9b0", `stroke="#d9b27c" stroke-width=".6"`),
  beef: `<path d="M-6 -2Q-2 -5 4 -3T6 2Q1 5 -4 3Z" fill="${C.beef}"/><path d="M-3 0Q0 -2 3 0" stroke="#b9805f" stroke-width="1" fill="none"/>`,
  mince: el(2.6, 2, C.beef),
  tofu: bx(9, 9, 1.6, "#fffef9", `stroke="#ddd3bd" stroke-width="1"`),
  mushroom: `<path d="M-6 0A6 5 0 0 1 6 0Z" fill="${C.mush}"/>` + `<rect x="-1.8" y="0" width="3.6" height="5" rx="1.4" fill="#ecdcc4"/>`,
  seaweed: `<path d="M-9 0Q-5 -5 0 0T9 0" fill="none" stroke="${C.dark}" stroke-width="4.4" stroke-linecap="round"/>`,
  abalone: el(8, 5, "#ead9b4", `stroke="#a98a5a" stroke-width="1.6"`) + el(4, 2, "#d2b680"),
  seed: el(3.2, 1.9, "#8fae5d"),
  bean: el(2.8, 2, "#6b3b4a"),
  chili: el(3.4, 1.6, C.red),
  pea: circ(0, 0, 2.2, "#79b356"),
  ham: bx(4.4, 4.4, 1, "#ee9a94"),
  eggbit: bx(5, 4, 1.4, C.egg),
  cake: bx(17, 6.4, 3.2, "#f3a184", `stroke="#c43d28" stroke-width="1.2"`),
  fishcake: `<path d="M-6 4L0 -5L6 4Z" fill="#dba56a"/>`,
  dumpling: `<path d="M-12 4Q-10 -8 0 -8T12 4Q0 9 -12 4Z" fill="#fbefd9" stroke="#d8c19a" stroke-width="1"/><path d="M-8 -3L-6 0M-3 -6L-2 -2M3 -6L2 -2M8 -3L6 0" stroke="#d1b78a" stroke-width="1"/>`,
  meatball: circ(0, 0, 8, "#9a5f3d") + `<path d="M-4 -3Q0 -7 4 -3" stroke="#c98f6a" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
  nugget: `<path d="M-10 0Q-10 -8 -1 -7T10 -1Q9 8 0 7T-10 0Z" fill="#dd9d49" stroke="#bd7c2d" stroke-width="1"/><circle cx="-3" cy="-1" r="1" fill="#f3c67f"/><circle cx="3" cy="2" r="1" fill="#f3c67f"/><circle cx="2" cy="-3" r="1" fill="#f3c67f"/>`,
  gimbap: circ(0, 0, 11, "#26382f") + circ(0, 0, 9, C.rice) + bx(4.4, 4.4, 1, C.egg, `transform="translate(-2.4 -2)"`) + bx(4.4, 4.4, 1, C.orange, `transform="translate(2.6 -1.6)"`) + bx(7, 3.4, 1, C.green, `transform="translate(0 3)"`),
  hotdog: bx(5, 62, 2, "#e2c89a", `transform="translate(0 14)"`) + bx(18, 54, 9, "#d99442", `stroke="#b97526" stroke-width="1"`) + `<path d="M-4 -20Q5 -15 -3 -9T-3 3T-3 15" stroke="${C.egg}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  fish: `<path d="M-14 0Q-6 -8 8 -5Q14 -2 14 0Q14 3 8 6Q-6 8 -14 0Z" fill="#b9c3c9"/><path d="M-10 0Q0 -4 12 0" stroke="#7f8f99" stroke-width="1.6" fill="none"/><path d="M-4 -4L-2 4M2 -5L4 5" stroke="#8b9aa3" stroke-width="1"/>`,
  roll: bx(9, 11, 3, C.egg) + `<path d="M-2 -2Q2 -3 2 1T-2 2" stroke="#e09f28" stroke-width="1.2" fill="none"/>`,
  patty: el(8, 6, C.pork, `stroke="#a86a42" stroke-width="1"`)
};
// 원 안에 고르게 흩어 놓기
const spread = (cx, cy, r, list, off = 0) => list.map((k, i) => {
  const t = (i + .6) / list.length, a = i * 2.4 + off, d = r * Math.sqrt(t);
  return at(cx + d * Math.cos(a), cy + d * Math.sin(a), (i * 67 + off * 40) % 180, P[k]);
}).join("");
const rep = (...a) => { const o = []; let go = true; for (let i = 0; go; i++) { go = false; for (const [k, m] of a) if (i < m) { o.push(k); go = true; } } return o; };
const grains = (cx, cy, r, m, c) => Array.from({ length: m }, (_, i) => { const a = i * 2.4 + 1, d = r * Math.sqrt((i + .5) / m); return at(cx + d * Math.cos(a), cy + d * Math.sin(a), i * 53, el(2.3, 1.1, c)); }).join("");
const shade = (cx, cy, r) => `<ellipse cx="${cx}" cy="${cy + 4}" rx="${r}" ry="${r}" fill="#0f1a2e" opacity=".12"/>`;

// 그릇
const bowl = (soup, tops, { cx = 60, cy = 59, r = 46, rim = "#ffffff", spreadR = .72 } = {}) =>
  shade(cx, cy, r) + circ(cx, cy, r, rim, `stroke="${C.line}" stroke-width="1"`) + circ(cx, cy, n(r * .84), soup) + `<circle cx="${cx}" cy="${cy}" r="${n(r * .84)}" fill="none" stroke="#0002" stroke-width="1.6"/>` + (typeof tops === "string" ? tops : spread(cx, cy, r * .84 * spreadR, tops));
const riceBowl = (cx, cy, r, c = C.rice, g = C.grain, more = "") => bowl(c, grains(cx, cy, r * .74, Math.round(r * 1.1), g) + more, { cx, cy, r });
const plate = tops => shade(60, 59, 49) + circ(60, 59, 49, "#fff", `stroke="${C.line}" stroke-width="1"`) + `<circle cx="60" cy="59" r="38" fill="#f7f4ec" stroke="#e6dfd0" stroke-width="1"/>` + tops;
const put = (k, pts) => pts.map(([x, y, a = 0]) => at(x, y, a, P[k])).join("");
// 도시락: 밥칸 하나와 반찬칸 셋
const cell = (x, y, w, h, f = "#fff") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${f}"/>`;
const box = inner => `<rect x="7" y="20" width="106" height="86" rx="12" fill="#0f1a2e" opacity=".12"/><rect x="7" y="16" width="106" height="86" rx="12" fill="#e9e3d6" stroke="${C.line}" stroke-width="1"/>` + inner;
const lunch = (rice, grain, main, s1, s2) => box(cell(13, 22, 44, 74, rice) + grains(35, 59, 17, 16, grain) + grains(35, 38, 13, 9, grain) + grains(35, 81, 13, 9, grain)
  + cell(62, 22, 45, 40) + main + cell(62, 67, 20, 29) + s1 + cell(87, 67, 20, 29) + s2);
const g6 = [[27, 38], [60, 38], [93, 38], [27, 80], [60, 80], [93, 80]];
const six = list => box(g6.map(([x, y]) => cell(x - 14, y - 16, 28, 33)).join("") + list.map((k, i) => { const [x, y] = g6[i], [p, m] = k;
  return m === 1 ? at(x, y, 0, P[p]) : m === 2 ? at(x - 1, y - 7, 8, P[p]) + at(x + 1, y + 7, -8, P[p]) : spread(x, y, 9, Array(m).fill(p), i); }).join(""));
const five = list => { const c = [[35, 38, 44], [85, 38, 44], [27, 80, 28], [60, 80, 28], [93, 80, 28]];
  return box(c.map(([x, y, w]) => cell(x - w / 2, y - 16, w, 33)).join("") + list.map(([p, m], i) => { const [x, y] = c[i];
    return m === 1 ? at(x, y, 0, `<g transform="scale(1.25)">${P[p]}</g>`) : m === 2 ? at(x, y - 7, 6, P[p]) + at(x, y + 7, -6, P[p]) : spread(x, y, 9, Array(m).fill(p), i); }).join("")); };
// 국 정식: 국그릇과 밥그릇
const set = (soup, tops) => riceBowl(89, 82, 25) + bowl(soup, tops, { cx: 48, cy: 50, r: 41 });
// 영양 음료 세 팩
const drink = (main, dark, mark) => `<ellipse cx="60" cy="103" rx="48" ry="6" fill="#0f1a2e" opacity=".12"/>` + [[14, 36], [74, 36], [44, 26]].map(([x, y]) =>
  `<path d="M${x} ${y + 12}L${x + 6} ${y}H${x + 26}L${x + 32} ${y + 12}Z" fill="${dark}"/><rect x="${x}" y="${y + 12}" width="32" height="${90 - y}" rx="2" fill="#fffdf8" stroke="${C.line}" stroke-width="1"/><rect x="${x}" y="${y + 50}" width="32" height="${52 - y}" fill="${main}"/><g transform="translate(${x + 16} ${y + 32})">${mark}</g>`).join("");
// 바 세 개
const bars = (body, bits, coat) => [[60, 34], [60, 60], [60, 86]].map(([x, y], j) => at(x, y, -8, `<rect x="-41" y="-7" width="82" height="20" rx="5" fill="#0f1a2e" opacity=".12"/>` + bx(82, 20, 5, body) + Array.from({ length: 13 }, (_, i) =>
  at(-35 + i * 5.8, ((i * 7 + j * 3) % 11) - 5, i * 47, el(2.9, 1.9, bits[(i + j) % bits.length]))).join("") + (coat ? `<path d="M-41 5V8Q-41 10 -36 10H36Q41 10 41 8V5Q20 1 0 5T-41 5Z" fill="${coat}"/>` : ""))).join("");

const chickenMain = put("chicken", [[76, 33, 12], [93, 33, 12], [76, 42, 12], [93, 42, 12], [76, 51, 12], [93, 51, 12]]);
const side = (k, x) => put(k, [[x, 74, 20], [x - 4, 82, 80], [x + 4, 84, 140], [x, 90, 10]]);
const bibim = [["leaf", 0], ["carrot", 60], ["mushroom", 120], ["mince", 180], ["pea", 240], ["chili", 300]];

const PICS = {
  "1a": lunch(C.rice, C.grain, chickenMain, side("leaf", 72), side("carrot", 97)),
  "1b": bowl("#f7ecd2", rep(["shred", 9], ["scallion", 6])),
  "1c": set("#a9a873", rep(["seaweed", 6], ["beef", 4])),
  "1d": six([["patty", 1], ["roll", 2], ["leaf", 5], ["carrot", 5], ["mushroom", 2], ["tofu", 2]]),
  "1e": bowl("#efe0bd", rep(["mince", 9], ["carrot", 6], ["scallion", 5])),
  "1f": drink("#e8c98f", "#c99f55", circ(0, 0, 7, "#e8c98f")),
  "1g": riceBowl(60, 59, 46),
  "1h": bowl("#d9482f", rep(["cake", 8], ["fishcake", 4], ["scallion", 5])),
  "1i": plate(put("dumpling", [[45, 38], [76, 40], [34, 61], [62, 62], [88, 62], [47, 83], [76, 84]]) ),
  "1m": riceBowl(60, 59, 46, "#d9c3bd", "#a98a8c", spread(60, 59, 27, rep(["bean", 7], ["pea", 4]))),
  "1k": bars("#a56a3e", ["#e8c795", "#c89058", "#f3dfb8"], "#5b331e"),
  "1n": bowl("#f3efdc", rep(["tofu", 6], ["leaf", 6], ["carrot", 4])),
  "2a": bowl(C.rice, bibim.map(([k, a]) => [-14, 0, 14].flatMap(o => [21, 30].map(d => at(60 + d * Math.cos((a + o) / 57.3), 59 + d * Math.sin((a + o) / 57.3), a + o, P[k]))).join("")).join("") + circ(60, 59, 12, "#fffdf6") + circ(60, 59, 7, C.egg)),
  "2b": bowl("#e6e3bf", rep(["abalone", 6], ["scallion", 6])),
  "2c": set("#d9b98a", rep(["beef", 6], ["scallion", 5], ["carrot", 2])),
  "2d": five([["fish", 1], ["fish", 1], ["leaf", 5], ["carrot", 5], ["roll", 2]]),
  "2e": bowl("#f0a63c", rep(["seed", 8], ["bean", 3])),
  "2f": drink("#d9cf9f", "#a99b5c", el(4.2, 6.4, "#c9bb78") ),
  "2g": plate(circ(60, 59, 33, "#f6dfa0") + grains(60, 59, 30, 40, "#e2bd66") + spread(60, 59, 27, rep(["ham", 7], ["pea", 7], ["carrot", 5], ["eggbit", 4]))),
  "2h": plate(at(38, 58, -10, P.hotdog) + at(60, 56, 0, P.hotdog) + at(82, 58, 10, P.hotdog)),
  "2i": plate(put("meatball", [[44, 40], [62, 36], [79, 45], [36, 59], [55, 56], [73, 64], [88, 62], [45, 77], [63, 79], [79, 80]])),
  "2m": bowl("#f0e2c4", rep(["tofu", 4], ["mince", 6], ["chili", 4], ["scallion", 5]), { rim: "#5a4a42" }),
  "2k": bars("#d8a765", ["#8a5631", "#f2dcae", "#b57a45", "#eac88f"]),
  "2n": bowl("#efe6cf", rep(["mushroom", 7], ["leaf", 5], ["carrot", 4])),
  "3a": lunch("#d9c3bd", "#a98a8c", chickenMain, side("pea", 72), side("eggbit", 97)),
  "3b": bowl("#b9804c", rep(["beef", 6], ["carrot", 5], ["pea", 5])),
  "3c": set("#f4eedf", rep(["beef", 5], ["scallion", 8])),
  "3d": six([["patty", 1], ["chicken", 2], ["beef", 3], ["leaf", 5], ["carrot", 5], ["roll", 2]]),
  "3e": bowl("#cdbb9c", rep(["mushroom", 7], ["mince", 0], ["scallion", 6])),
  "3f": drink("#b9cfe0", "#6f93b0", bx(9, 9, 3, "#9dbbd1")),
  "3g": plate(put("gimbap", [[37, 45], [60, 36], [83, 45], [48, 62, 40], [73, 62, 80], [37, 80, 20], [60, 85], [84, 80, 60]])),
  "3h": plate(put("nugget", [[43, 40, 10], [67, 36, 60], [86, 52, 20], [36, 62, 80], [59, 58, 0], [80, 74, 130], [48, 82, 30], [66, 82, 100]])),
  "3i": bowl("#eef0e6", put("dumpling", [[46, 40, -12], [74, 41, 14], [37, 61, 8], [63, 61, -6], [84, 63, 16], [50, 81, 6], [75, 82, -10]]) + put("scallion", [[60, 48], [49, 70], [76, 72], [33, 74]])),
  "3m": riceBowl(60, 59, 46, "#eadbb8", "#bfa06a", spread(60, 59, 27, rep(["pea", 5], ["carrot", 4], ["bean", 3]))),
  "3k": bars("#e0b878", ["#b9803f", "#f5e3bd", "#8e3b46", "#d49b55"]),
  "3n": bowl("#f5eed6", rep(["shred", 7], ["leaf", 6], ["carrot", 5]))
};
// 장식용 그림이라 화면 읽기 프로그램에는 알리지 않음 (상품 이름이 바로 옆에 있음)
window.pic = id => `<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">${PICS[id] || ""}</svg>`;
}
