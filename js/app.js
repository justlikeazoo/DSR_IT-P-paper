// Study 2 실험 웹 앱
// 흐름: 동의 → 자격 확인 3 → 유형 9 → 순서 배정 → (과제 안내 → 쇼핑 → 앱별 설문) × 3 → 마무리 설문 → 끝
{
const C = window.CONFIG, $ = s => document.querySelector(s);
const TEST = /[?&]test=1/.test(location.search);
const KEY = "dsr_study2_state";
const won = n => n.toLocaleString("ko-KR") + "원";
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ORDERS = [["base","fit","mis"],["base","mis","fit"],["fit","base","mis"],["fit","mis","base"],["mis","base","fit"],["mis","fit","base"]];
const COND_NAME = { base: "기존 앱", fit: "맞춤 앱", mis: "불일치 앱" };

// ---------- 상태 ----------
let S;
function fresh() {
  return { pid: "P" + Date.now().toString(36).slice(-4).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(),
    t0: Date.now(), pos: 0, A: {}, consent: {}, type: null, score: null, orderIdx: null, apps: [], final: {}, out: null, done: false, sent: [] };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }

// 진행 순서
const FLOW = ["consent", ...SCREEN_Q.map((_, i) => "sq" + i), ...TYPE_PAGES.map((_, i) => "tp" + i), "assign", "intro"];
[0, 1, 2].forEach(k => { FLOW.push("task" + k, "shop" + k); APP_SURVEY.forEach((_, p) => FLOW.push("sv" + k + "_" + p)); });
FLOW.push(...FINAL.map((_, i) => "fin" + i), "demo", "end");
const step = () => S.out ? "out" : FLOW[S.pos];
const appK = () => +(step().match(/\d/) || [0])[0];

// ---------- 기록 ----------
function log(ev, target) {
  const st = step();
  if (!st.startsWith("shop")) return;
  const a = S.apps[appK()];
  a.ev.push([Date.now() - a.t0, ev, target ?? ""]);
}

// ---------- 유형 판정 (학위논문 Table 6과 같은 규칙) ----------
function score() {
  const A = S.A;
  const h = A.dq9 === "예" && A.dq10 === "예" && !!A.dq101 && A.dq101 !== "하지 않음";
  const s = ["여행", "운동", "영화·공연·전시", "독서", "친구·가족과 만남"].includes(A.dq11) && A.dq12 === "예" && A.dq13 === "예";
  const i = ["혼자", "배우자와"].includes(A.dq3) && A.dq4 === "예" && ["본인·배우자 근로소득", "예금·연금"].includes(A.dq5);
  const t = +h + +s + +i;
  return { h, s, i, t, type: t >= 2 ? "A" : "N" };
}

async function assign() {
  const r = score(); S.score = r; S.type = r.type;
  let k = null;
  if (C.endpoint) {
    try { const res = await fetch(C.endpoint + "?action=assign&type=" + r.type + "&pid=" + S.pid); const j = await res.json(); if (Number.isInteger(j.order)) k = j.order; } catch (e) {}
  }
  if (k === null) k = Math.floor(Math.random() * 6);
  S.orderIdx = k;
  const other = r.type === "A" ? "N" : "A";
  S.apps = ORDERS[k].map((cond, pos) => ({ cond, set: pos + 1, layout: cond === "fit" ? r.type : cond === "mis" ? other : null,
    t0: null, t1: null, cart: {}, ev: [], view: { name: "home" }, sv: {}, switched: 0 }));
}

// ---------- 전송 ----------
function summary() {
  const row = { pid: S.pid, type: S.type, health: S.score?.h, social: S.score?.s, indep: S.score?.i, score: S.score?.t,
    order: S.orderIdx === null ? "" : ORDERS[S.orderIdx].join(">"), birth: S.A.sq2, sex: S.final.sex, region: S.final.region,
    minutes: ((Date.now() - S.t0) / 60000).toFixed(1) };
  S.apps.forEach((a, k) => {
    const p = "a" + (k + 1) + "_", items = SETS[a.set];
    let n = 0, fitN = 0, total = 0;
    for (const [id, q] of Object.entries(a.cart)) { const it = items.find(x => x.id === id); n += q; total += q * it.price;
      if ((S.type === "A" && it.fit.startsWith("A")) || (S.type === "N" && it.fit === "N")) fitN += q; }
    Object.assign(row, { [p + "cond"]: a.cond, [p + "set"]: a.set, [p + "layout"]: a.layout ?? "", [p + "sec"]: a.t1 ? Math.round((a.t1 - a.t0) / 1000) : "",
      [p + "views"]: a.ev.filter(e => e[1] === "view").length, [p + "taps"]: a.ev.length, [p + "switch"]: a.switched,
      [p + "items"]: n, [p + "total"]: total, [p + "fitshare"]: n ? +(fitN / n).toFixed(3) : "", [p + "cart"]: Object.entries(a.cart).map(([i, q]) => i + "x" + q).join(" ") });
    for (const [q, v] of Object.entries(a.sv)) row[p + q] = v;
  });
  for (const [q, v] of Object.entries(S.final)) if (!(q in row)) row[q] = v;
  return row;
}
function send(stage) {
  const body = JSON.stringify({ stage, row: summary(), events: S.apps.map(a => a.ev) });
  if (!C.endpoint) { S.sent.push(stage); return; }
  fetch(C.endpoint, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body })
    .then(() => { S.sent.push(stage); save(); }).catch(() => {});
}

// ---------- 화면 조각 ----------
const yn = (id, v) => `<div class="yn">${["예", "아니요"].map(o => `<button class="opt" data-a="${id}" data-v="${o}" aria-pressed="${v === o}">${o}</button>`).join("")}</div>`;
const one = (id, opts, v) => opts.map(o => `<button class="opt" data-a="${id}" data-v="${esc(o)}" aria-pressed="${v === o}">${esc(o)}</button>`).join("");
const likert = (id, v, store) => `<div class="lk" role="group">${[1,2,3,4,5,6,7].map(n => `<button data-l="${id}" data-s="${store}" data-v="${n}" aria-pressed="${v === n}" aria-label="${n}점">${n}</button>`).join("")}</div><div class="lkl"><span>전혀 아니다</span><span>보통</span><span>매우 그렇다</span></div>`;
function viewKey() { const st = step(); if (!st.startsWith("shop")) return st; const v = S.apps[appK()].view; return st + ":" + v.name + ":" + (v.id || ""); }
function frame(top, body, foot, extra = "") {
  const old = $("#body"), key = viewKey(), keep = frame.last === key && old ? old.scrollTop : 0; frame.last = key;
  $("#scr").innerHTML = `<div class="top">${top}</div>${extra}<div class="body" id="body">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ""}`;
  if (keep) $("#body").scrollTop = keep;
}
const bar = (n, t) => `<div class="bar"><i style="width:${Math.round(n / t * 100)}%"></i></div>`;

// ---------- 그리기 ----------
function render() {
  const st = step();
  if (st === "consent") return consent();
  if (st === "out") return frame("케어푸드 쇼핑 연구", `<p class="big">${S.out === "decline" ? "참여하지 않기로 하셨어요" : "이번 연구의 참여 대상이 아니에요"}</p><p class="hint">관심 가져 주셔서 감사합니다. 입력하신 답은 저장하지 않고 지웠어요.</p>`, `<button class="btn ghost" data-go="restart">처음 화면으로</button>`);
  if (st.startsWith("sq")) {
    const i = +st.slice(2), q = SCREEN_Q[i], v = S.A[q.id];
    const input = q.type === "year" ? `<input class="year" id="year" inputmode="numeric" maxlength="4" placeholder="0000" value="${esc(v || "")}" aria-label="태어난 해">` : yn(q.id, v);
    return frame(`참여 자격 확인 <small>${i + 1}/${SCREEN_Q.length}</small>`,
      `<p class="q">${q.q}</p>${q.ex ? `<div class="box">${q.ex.map(x => "• " + x).join("<br>")}</div>` : ""}${q.hint ? `<p class="hint">${q.hint}</p>` : ""}${input}`,
      `<button class="btn" data-go="next" ${okScreen(q) ? "" : "disabled"}>다음</button>`, bar(i + 1, SCREEN_Q.length));
  }
  if (st.startsWith("tp")) {
    const i = +st.slice(2), pg = TYPE_PAGES[i], vis = pg.items.filter(x => !x.when || x.when(S.A));
    return frame(`나의 생활 <small>${pg.page} · ${i + 1}/${TYPE_PAGES.length}</small>`,
      vis.map(x => `<p class="q">${x.q}</p>${x.type === "yn" ? yn(x.id, S.A[x.id]) : one(x.id, x.opts, S.A[x.id])}`).join(""),
      `<button class="btn" data-go="next" ${vis.every(x => S.A[x.id]) ? "" : "disabled"}>다음</button>`, bar(i + 1, TYPE_PAGES.length));
  }
  if (st === "assign") { frame("잠시만요", `<p class="big">답해 주셔서 감사합니다</p><p class="hint">쇼핑 화면을 준비하고 있어요.</p>`, ""); assign().then(() => { S.pos++; save(); render(); }); return; }
  if (st === "intro") return frame("이제 쇼핑을 해 볼게요", `<p class="big">세 가지 쇼핑 화면을 차례로 써 보시게 됩니다.</p>
    <div class="box">화면마다 <b>나에게 맞는 케어푸드 ${C.pick}개</b>를 골라 장바구니에 담아 주세요. 가격은 신경 쓰지 않으셔도 돼요.</div>
    <div class="box">다 담으면 짧은 질문에 답해 주세요.</div>
    <div class="box">화면 하나가 끝날 때마다 쉬어 가셔도 돼요. 실제 결제는 되지 않아요.</div>`, `<button class="btn" data-go="next">시작하기</button>`);
  if (st.startsWith("task")) {
    const k = +st.slice(4);
    return frame(`쇼핑 화면 ${k + 1} / 3`, `<p class="big">${k === 0 ? "첫" : k === 1 ? "두" : "세"} 번째 쇼핑몰이에요</p>
      <div class="box">이 쇼핑몰에서 <b>나에게 맞는 케어푸드 ${C.pick}개</b>를 골라 장바구니에 담아 주세요. 가격은 신경 쓰지 않으셔도 돼요.</div>
      <div class="box">${C.pick}개를 다 골랐으면 위쪽의 <b>장바구니</b>를 눌러 <b>다 골랐어요</b>를 눌러 주세요.</div>
      <p class="hint">앞 화면과 상품이 다를 수 있어요. 새로 고른다고 생각해 주세요.</p>`, `<button class="btn" data-go="next">쇼핑 시작</button>`);
  }
  if (st.startsWith("shop")) return shop();
  if (st.startsWith("sv")) {
    const [k, p] = st.slice(2).split("_").map(Number), pg = APP_SURVEY[p], a = S.apps[k];
    return frame(`방금 쓴 쇼핑 화면 ${k + 1}에 대해 <small>${p + 1}/${APP_SURVEY.length}</small>`,
      `${pg.lead ? `<p class="lead">${pg.lead}</p>` : ""}${pg.items.map(([id, q]) => `<p class="q">${q}</p>${likert(id, a.sv[id], "sv")}`).join("")}`,
      `<button class="btn" data-go="next" ${pg.items.every(([id]) => a.sv[id]) ? "" : "disabled"}>다음</button>`, bar(p + 1, APP_SURVEY.length));
  }
  if (st.startsWith("fin")) {
    const pg = FINAL[+st.slice(3)];
    return frame(`거의 끝났어요 <small>${pg.page}</small>`, pg.items.map(([id, q]) => `<p class="q">${q}</p>${likert(id, S.final[id], "fin")}`).join(""),
      `<button class="btn" data-go="next" ${pg.items.every(([id]) => S.final[id]) ? "" : "disabled"}>다음</button>`);
  }
  if (st === "demo") return frame("마지막 질문", `<p class="q">성별을 골라 주세요.</p>${one("sex", ["남성", "여성"], S.final.sex)}
    <p class="q">사는 곳(시·도)을 골라 주세요.</p><select id="region" class="sel" aria-label="사는 곳"><option value="">고르기</option>${REGIONS.map(r => `<option ${S.final.region === r ? "selected" : ""}>${r}</option>`).join("")}</select>
    <p class="q">세 쇼핑 화면에 대해 하고 싶은 말씀이 있으면 적어 주세요. <small>(선택)</small></p><textarea id="memo" class="memo" rows="4" aria-label="자유 의견">${esc(S.final.memo || "")}</textarea>`,
    `<button class="btn" data-go="next" ${S.final.sex && S.final.region ? "" : "disabled"}>제출하기</button>`);
  if (st === "end") return frame("참여해 주셔서 감사합니다", `<p class="big">모두 끝났어요. 정말 감사합니다.</p>
    <div class="box">답하신 내용은 번호(${esc(S.pid)})로만 저장되며, 이름이나 연락처와 연결되지 않아요.</div>
    <div class="box"><b>사례(모바일 상품권)</b>를 받으시려면 아래 별도 양식에 휴대전화 번호를 적어 주세요. 이 번호는 연구 응답과 따로 보관되고, 상품권을 보낸 뒤 바로 지워요.</div>
    ${C.rewardForm ? `<a class="btn linkbtn" href="${esc(C.rewardForm)}" target="_blank" rel="noopener">상품권 받을 번호 적기</a>` : `<p class="hint">(상품권 양식 주소는 연구자가 나중에 넣습니다)</p>`}`, "");
}

function consent() {
  const c = S.consent, all = c.a && c.b && c.c;
  frame("케어푸드 쇼핑 연구", `<p class="big">쇼핑 화면을 써 보고 의견을 알려 주세요</p>
    <div class="box"><b class="h">무엇을 하나요?</b>쇼핑 화면 3개에서 케어푸드를 장바구니에 담고, 화면마다 짧은 질문에 답해요. 실제 결제는 되지 않아요.</div>
    <div class="box"><b class="h">얼마나 걸리나요?</b>약 ${C.minutes}분이에요. 중간에 쉬어도 돼요.</div>
    <div class="box"><b class="h">내 정보는요?</b>이름과 전화번호는 묻지 않아요. 답은 번호로만 저장되고 연구에만 쓰여요.</div>
    <div class="box"><b class="h">그만두고 싶으면요?</b>언제든 그만둘 수 있고, 아무런 불이익이 없어요.</div>
    <div class="box"><b class="h">연구자</b>경희대학교 빅데이터응용학과 조윤주 · 궁금한 점은 연구자에게 문의해 주세요.</div>
    ${[["a", "위 설명을 읽고 이해했습니다"], ["b", "스스로 원해서 참여합니다"], ["c", "답이 연구에만 쓰이는 것에 동의합니다"]].map(([k, t]) => `<button class="opt" data-c="${k}" aria-pressed="${!!c[k]}">${c[k] ? "☑" : "☐"} ${t}</button>`).join("")}`,
    `<button class="btn" data-go="next" ${all ? "" : "disabled"}>동의하고 시작하기</button><button class="btn ghost" data-go="decline">참여하지 않을래요</button>`);
}
function okScreen(q) { const v = S.A[q.id]; return q.type === "year" ? /^\d{4}$/.test(v || "") && +v > 1900 && +v < 2010 : !!v; }
function eligible(q) { const v = S.A[q.id]; return q.id === "sq2" ? +v <= 1963 : v === "예"; }

// ---------- 쇼핑 ----------
const meal = it => Math.round(it.price / it.qty / 10) * 10;
const tex = it => it.tex ? `식감 ${it.tex}단계` : "일반 식감";
const cert = it => it.cert ? it.cert.split(" · ")[0] : "";
function cartInfo(a) { const items = SETS[a.set]; let n = 0, t = 0; for (const [id, q] of Object.entries(a.cart)) { n += q; t += q * items.find(x => x.id === id).price; } return { n, t }; }

function shop() {
  const k = appK(), a = S.apps[k], v = a.view, items = SETS[a.set];
  if (!a.t0) { a.t0 = Date.now(); log("view", "home"); }
  const ci = cartInfo(a);
  const back = v.name !== "home" ? `<button class="back" data-sh="home" aria-label="뒤로">‹</button>` : "";
  const top = `${back}<span>케어푸드몰</span><button class="cartbtn" data-sh="cart">장바구니 ${ci.n}/${C.pick}</button>`;
  let body = "";
  if (v.name === "detail") body = (a.cond === "base" ? detailBase : detailFit)(items.find(x => x.id === v.id), a);
  else if (v.name === "cart") body = cartView(a, items, ci);
  else body = a.cond === "base" ? homeBase(a, items) : homeFit(a, items);
  frame(top, body, v.name === "cart" ? `<button class="btn" data-sh="finish" ${ci.n === C.pick ? "" : "disabled"}>다 골랐어요</button>` : "",
    `<div class="task">케어푸드 ${C.pick}개 고르기 · <b>${ci.n}/${C.pick}개 담음</b> · 화면 ${k + 1}/3</div>`);
}

function homeBase(a, items) {
  const v = a.view, cat = v.cat || "전체", q = (v.q || "").trim();
  const list = items.filter(it => (cat === "전체" || it.cat === cat) && (!q || it.name.includes(q))).sort((x, y) => x.rank - y.rank);
  return `<input class="search" id="search" placeholder="상품을 검색하세요" value="${esc(q)}" aria-label="상품 검색">
    <div class="banner">오늘의 특가 최대 45% 할인</div>
    <div class="chips">${["전체", "죽·수프", "도시락", "음료", "간식"].map(c => `<button data-cat="${c}" aria-pressed="${c === cat}">${c}</button>`).join("")}</div>
    <p class="sort">인기순 ▾</p>
    ${list.map(it => `<button class="card" data-sh="detail" data-id="${it.id}"><span class="img"></span><span><b>${it.name}</b>
      <span class="price">${it.disc ? `<em>${it.disc}%</em> ` : ""}${won(it.price)}</span><span class="mut">★ ${it.star} (${it.reviews.toLocaleString()})</span></span></button>`).join("") || `<p class="hint">찾는 상품이 없어요.</p>`}`;
}
function detailBase(it, a) {
  const open = a.view.more;
  return `<div class="hero"></div><h2>${it.name}</h2>
    <p class="bigprice">${it.disc ? `<em>${it.disc}%</em> ` : ""}${won(it.price)}</p>
    <p>무료배송 · 오늘 출발</p><p>★ ${it.star} (리뷰 ${it.reviews.toLocaleString()})</p>
    <button class="more" data-sh="more">상세 설명 ${open ? "접기 ▴" : "보기 ▾"}</button>
    ${open ? `<div class="info"><p><b>영양</b> ${it.nutr}</p><p><b>원산지</b> ${it.origin}</p><p><b>인증</b> ${it.cert || "없음"}</p><p><b>식감</b> ${tex(it)}</p><p><b>조리</b> ${it.cook ? it.cook + "분" : "바로 먹기"} · ${it.keep} 보관</p><p><b>만든 곳</b> ${it.brand}</p></div>` : ""}
    ${addBtn(it, a)}`;
}
function homeFit(a, items) {
  const v = a.view, L = a.layout;
  let h = `<p class="q">무엇을 위해 찾으세요?</p><div class="grid2">${GOALS.map(g => `<button class="goal" data-goal="${g}" aria-pressed="${v.goal === g}">${g}</button>`).join("")}</div>`;
  if (!v.goal) return h + switchLink();
  const key = GOAL_KEY[v.goal];
  let sorter, mode;
  if (L === "A") {
    h += `<p class="q">어떻게 고를까요?</p>${REASONS.map(([id, t, d]) => `<button class="reason" data-reason="${id}" aria-pressed="${v.reason === id}"><b>${t}</b><span>${d}</span></button>`).join("")}`;
    if (!v.reason) return h + switchLink();
    sorter = { "간편": (x, y) => x.cook - y.cook || y.tex - x.tex, "맛": (x, y) => y.taste - x.taste || y.flavors - x.flavors, "브랜드": (x, y) => y.years - x.years }[v.reason];
    mode = v.reason;
  } else {
    h += `<p class="q">건강 · 맛 · 한 끼 가격 비교</p>`;
    sorter = (x, y) => meal(x) - meal(y); mode = "가격";
  }
  const match = items.filter(it => it.goal === key).sort(sorter), rest = items.filter(it => it.goal !== key).sort(sorter);
  h += `<p class="sec">${v.goal}에 맞는 상품</p><div class="list">${match.map(it => cardFit(it, mode)).join("")}</div>
    <p class="sec">다른 건강 목표 상품</p><div class="list">${rest.map(it => cardFit(it, mode)).join("")}</div>`;
  return h + switchLink();
}
const switchLink = () => `<button class="switch" data-sh="switch">다른 기준으로 보기</button>`;
function cardFit(it, mode) {
  const tags = [tex(it), cert(it), it.cook ? `조리 ${it.cook}분` : "바로 먹기"].filter(Boolean);
  const extra = mode === "맛" ? `맛 평점 ${it.taste} · ${it.flavors}가지 맛` : mode === "브랜드" ? `${it.brand} (${it.years}년)` : mode === "가격" ? `맛 평점 ${it.taste} · ${it.nutr.split(" · ")[0]}` : `${it.nutr.split(" · ")[0]}`;
  const price = mode === "가격" ? `<span class="price">한 끼 ${won(meal(it))}</span>` : `<span class="mut">${won(it.price)} (${it.qty}개)</span>`;
  return `<button class="card" data-sh="detail" data-id="${it.id}"><span class="img"></span><span><b>${it.name}</b>${price}<span class="mut">${extra}</span><span class="tags">${tags.map(t => `<i>${t}</i>`).join("")}</span></span></button>`;
}
function detailFit(it, a) {
  return `<div class="hero"></div><h2>${it.name}</h2>
    <div class="info strong"><p><b>씹기</b> ${tex(it)}</p><p><b>인증</b> ${it.cert || "없음"}</p><p><b>원산지</b> ${it.origin}</p><p><b>영양</b> ${it.nutr}</p></div>
    <p class="mealp">한 끼 ${won(meal(it))} <span class="mut">(${it.qty}개 ${won(it.price)})</span></p>
    <p>${it.cook ? `조리 ${it.cook}분` : "바로 먹기"} · ${it.keep} 보관</p>
    <p>맛 평점 ${it.taste} · ${it.flavors}가지 맛</p>
    <p class="mut">만든 곳: ${it.brand} (케어푸드 ${it.years}년)</p>
    ${addBtn(it, a)}`;
}
function addBtn(it, a) {
  if (a.cart[it.id]) return `<button class="btn ghost" data-sh="dec" data-id="${it.id}">✓ 담았어요 · 빼기</button>`;
  if (cartInfo(a).n >= C.pick) return `<button class="btn" disabled>${C.pick}개를 다 골랐어요</button><p class="hint">바꾸려면 장바구니에서 하나를 빼 주세요.</p>`;
  return `<button class="btn" data-sh="inc" data-id="${it.id}">장바구니 담기</button>`;
}
function cartView(a, items, ci) {
  const rows = Object.keys(a.cart).map(id => { const it = items.find(x => x.id === id);
    return `<div class="crow"><span><b>${it.name}</b><span class="mut">${won(it.price)}</span></span><button class="rm" data-sh="dec" data-id="${id}">빼기</button></div>`; }).join("");
  const left = C.pick - ci.n;
  return `<p class="q">장바구니 (${ci.n}/${C.pick})</p>${rows || `<p class="hint">아직 담은 상품이 없어요.</p>`}
    ${left > 0 ? `<p class="warn">${left}개 더 골라 주세요.</p>` : `<p class="hint">${C.pick}개를 다 골랐어요. 아래 '다 골랐어요'를 눌러 주세요.</p>`}
    ${left > 0 ? `<button class="more" data-sh="home">계속 고르기</button>` : ""}`;
}

// ---------- 입력 처리 ----------
function next() {
  const st = step();
  if (st.startsWith("sq")) { const q = SCREEN_Q[+st.slice(2)]; if (!eligible(q)) { S = { ...fresh(), out: "screen" }; save(); return render(); } }
  if (st.startsWith("sv") && st.endsWith("_" + (APP_SURVEY.length - 1))) send("app" + (appK() + 1));
  if (st === "demo") { S.done = true; send("final"); }
  S.pos++; save(); render(); const b = $("#body"); if (b) b.scrollTop = 0; side();
}
$("#scr").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.c) { S.consent[d.c] = !S.consent[d.c]; }
  else if (d.a) { (["sex"].includes(d.a) ? S.final : S.A)[d.a] = d.v; if (d.a === "dq10" && d.v === "아니요") delete S.A.dq101; }
  else if (d.l) { const store = d.s === "sv" ? S.apps[appK()].sv : S.final; store[d.l] = +d.v; }
  else if (d.go === "next") return next();
  else if (d.go === "decline") { S = { ...fresh(), out: "decline" }; }
  else if (d.go === "restart") { S = fresh(); }
  else if (d.sh || d.cat || d.goal || d.reason) {
    const a = S.apps[appK()], v = a.view;
    if (d.cat) { v.cat = d.cat; log("tap", "cat:" + d.cat); }
    else if (d.goal) { v.goal = d.goal; log("tap", "goal:" + d.goal); }
    else if (d.reason) { v.reason = d.reason; log("tap", "reason:" + d.reason); }
    else if (d.sh === "detail") { a.view = { ...v, name: "detail", id: d.id, more: false }; log("view", "detail:" + d.id); }
    else if (d.sh === "home") { a.view = { ...v, name: "home" }; log("view", "home"); }
    else if (d.sh === "cart") { a.view = { ...v, name: "cart" }; log("view", "cart"); }
    else if (d.sh === "more") { v.more = !v.more; log("tap", "more"); }
    else if (d.sh === "switch") { a.layout = a.layout === "A" ? "N" : "A"; a.switched++; a.view = { name: "home" }; log("tap", "switch:" + a.layout); }
    else if (d.sh === "inc") { if (!a.cart[d.id] && cartInfo(a).n < C.pick) { a.cart[d.id] = 1; log("add", d.id); } }
    else if (d.sh === "dec") { delete a.cart[d.id]; log("remove", d.id); }
    else if (d.sh === "finish") { a.t1 = Date.now(); log("finish", ""); return next(); }
  }
  save(); render(); side();
});
$("#scr").addEventListener("input", e => {
  const t = e.target;
  if (t.id === "year") { S.A.sq2 = t.value.replace(/\D/g, ""); const n = $(".foot .btn"); if (n) n.disabled = !okScreen(SCREEN_Q[0]); save(); }
  if (t.id === "memo") { S.final.memo = t.value; save(); }
  if (t.id === "search") { S.apps[appK()].view.q = t.value; clearTimeout(t._t); t._t = setTimeout(() => { log("tap", "search:" + t.value); save(); render(); const s = $("#search"); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }, 500); }
});
$("#scr").addEventListener("change", e => { if (e.target.id === "region") { S.final.region = e.target.value; save(); render(); } });

// ---------- 연구자 보기 (?test=1) ----------
function side() {
  if (!TEST) return;
  const r = S.type ? S.score : null;
  const rows = [["단계", step()], ["번호", S.pid], ["유형", r ? `${r.type === "A" ? "액티브" : "비액티브"} (건강 ${+r.h} · 사회 ${+r.s} · 자립 ${+r.i} = ${r.t}점)` : "-"],
    ["순서", S.orderIdx === null ? "-" : ORDERS[S.orderIdx].map(c => COND_NAME[c]).join(" → ")], ["전송", C.endpoint ? (S.sent.join(", ") || "-") : "주소 없음 (보내지 않음)"]];
  $("#side").innerHTML = `<h3>연구자 보기</h3><table>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${esc(b)}</td></tr>`).join("")}</table>
    <button class="reset" id="reset">처음부터 다시</button> <button class="reset" id="skip">다음 단계로 건너뛰기</button>
    <details><summary>지금까지 모인 자료 (한 줄)</summary><pre>${esc(JSON.stringify(summary(), null, 1))}</pre></details>`;
  $("#reset").onclick = () => { S = fresh(); save(); render(); side(); };
  $("#skip").onclick = () => { if (step().startsWith("shop")) S.apps[appK()].t1 = Date.now(); S.pos = Math.min(S.pos + 1, FLOW.length - 1); save(); render(); side(); };
}

// ---------- 시작 ----------
S = load();
if (!S || (S.done && TEST) || S.out) S = fresh();
if (S.done) { frame("케어푸드 쇼핑 연구", `<p class="big">이미 참여해 주셨어요</p><p class="hint">감사합니다. 한 분은 한 번만 참여할 수 있어요.</p>`, ""); }
else { if (step() === "assign" ) S.pos = FLOW.indexOf("tp" + (TYPE_PAGES.length - 1)); render(); }
if (TEST) { document.body.classList.add("test"); side(); }
}
