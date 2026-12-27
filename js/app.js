// Study 2 실험 웹 앱
// 흐름: 성별·출생연도와 자격 확인 2 → 동의 → 유형 9 → 순서 배정 → (과제 안내 → 쇼핑 → 앱별 설문) × 3 → 마무리 설문 → 끝
{
const C = window.CONFIG, $ = s => document.querySelector(s);
const MISSING = [["문의 전화번호", C.contact], ["패널 ID 이름", C.panel.param], ["완료 주소", C.panel.done], ["초과 주소", C.panel.full], ["제외 주소", C.panel.out], ["저장 주소", C.endpoint]].filter(x => !x[1]).map(x => x[0]);
// 채울 값이 남아 있는 동안에는 기본 주소도 테스트 화면으로 열림. 업체 링크처럼 뒤에 값이 붙은 주소는 "준비 중"으로 막음
const TEST = /[?&]test=1/.test(location.search) || (MISSING.length > 0 && !location.search);
const SIDE = /[?&]test=1/.test(location.search);                   // 연구자 칸은 ?test=1 주소에서만 보임
const PILOT = !TEST && /[?&]pilot=1/.test(location.search);
const MODE = TEST ? "test" : PILOT ? "pilot" : "main";          // test, pilot 자료는 시트의 다른 탭에 저장됨
const PANEL = C.panel.param ? new URLSearchParams(location.search).get(C.panel.param) || "" : "";
const KEY = "dsr_study2_v2_" + MODE;
const won = n => n.toLocaleString("ko-KR") + "원";
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ORDERS = [["base","fit","mis"],["base","mis","fit"],["fit","base","mis"],["fit","mis","base"],["mis","base","fit"],["mis","fit","base"]];
const COND_NAME = { base: "기존 앱", fit: "맞춤 앱", mis: "불일치 앱" };

// ---------- 상태 ----------
let S;
function fresh() {
  return { panel: PANEL, pid: "P" + Date.now().toString(36).slice(-4).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(),
    t0: Date.now(), pos: 0, A: {}, consent: {}, type: null, score: null, orderIdx: null, apps: [], final: {}, out: null, done: false, sent: [] };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }

// 진행 순서
const FLOW = [...SCREEN_Q.map((_, i) => "sq" + i), "consent", ...TYPE_PAGES.map((_, i) => "tp" + i), "assign", "intro"];
[0, 1, 2].forEach(k => { FLOW.push("task" + k, "shop" + k); APP_SURVEY.forEach((_, p) => FLOW.push("sv" + k + "_" + p)); });
FLOW.push(...FINAL.map((_, i) => "fin" + i), "demo", "save", "end");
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

// 유형을 판정하고 순서를 받음. 정원이 찼으면 "full", 연결이 안 되면 "error"
async function assign() {
  const r = score(); S.score = r; S.type = r.type;
  let k;
  if (C.endpoint && !noSave) {
    const j = await api({ action: "assign", type: r.type, pid: S.pid });
    if (j?.full) return "full";
    if (!Number.isInteger(j?.order)) return "error";
    k = j.order;
  } else k = Math.floor(Math.random() * 6);
  S.orderIdx = k;
  const other = r.type === "A" ? "N" : "A";
  S.apps = ORDERS[k].map((cond, pos) => ({ cond, set: pos + 1, layout: cond === "fit" ? r.type : cond === "mis" ? other : null,
    t0: null, t1: null, cart: {}, ev: [], view: { name: "home" }, sv: {} }));
  return "ok";
}

// ---------- 전송 ----------
function summary() {
  const row = { pid: S.pid, type: S.type, health: S.score?.h, social: S.score?.s, indep: S.score?.i, score: S.score?.t,
    order: S.orderIdx === null ? "" : ORDERS[S.orderIdx].join(">"), birth: S.A.sq2, sex: S.A.sex, region: S.final.region,
    minutes: ((Date.now() - S.t0) / 60000).toFixed(1) };
  for (const x of TYPE_PAGES.flatMap(pg => pg.items)) row[x.id] = S.A[x.id] ?? "";
  S.apps.forEach((a, k) => {
    const p = "a" + (k + 1) + "_", items = SETS[a.set];
    let n = 0, fitN = 0, total = 0;
    for (const [id, q] of Object.entries(a.cart)) { const it = items.find(x => x.id === id); n += q; total += q * it.price;
      if ((S.type === "A" && it.fit.startsWith("A")) || (S.type === "N" && it.fit === "N")) fitN += q; }
    Object.assign(row, { [p + "cond"]: a.cond, [p + "set"]: a.set, [p + "layout"]: a.layout ?? "", [p + "sec"]: a.t1 ? Math.round((a.t1 - a.t0) / 1000) : "",
      [p + "views"]: a.ev.filter(e => e[1] === "view").length, [p + "taps"]: a.ev.length,
      [p + "items"]: n, [p + "total"]: total, [p + "fitshare"]: n ? +(fitN / n).toFixed(3) : "", [p + "cart"]: Object.entries(a.cart).map(([i, q]) => i + "x" + q).join(" ") });
    for (const [q, v] of Object.entries(a.sv)) row[p + q] = v;
  });
  for (const [q, v] of Object.entries(S.final)) if (!(q in row)) row[q] = v;
  return row;
}
let noSave = false;
const wait = ms => new Promise(ok => setTimeout(ok, ms));
// 서버에 묻고 답을 확인함. 버전 2 서버의 답이 아니면 실패로 보고 세 번까지 다시 시도
async function api(params, body) {
  const url = C.endpoint + (params ? "?" + new URLSearchParams({ ...params, mode: MODE }) : "");
  for (let i = 0; i < 3; i++) {
    if (i) await wait(1500 * i);
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
    try {
      const res = await fetch(url, { signal: stop.signal, ...(body && { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...body, mode: MODE }) }) });
      const j = await res.json();
      if (TEST && !j.v) { noSave = true; return null; } // 시트 스크립트가 아직 예전 버전이면 테스트 화면은 저장 없이 진행
      if (j.v >= 2 && j.ok !== false && !j.error) return j;
    } catch (e) {} finally { clearTimeout(timer); }
  }
  return null;
}
// 저장됐다는 답을 받아야 true
async function send(stage) {
  if (!C.endpoint || noSave) return TEST;
  const me = S, ok = !!await api(null, { stage, row: summary(), events: S.apps.map(a => a.ev) });
  if (ok && S === me && !S.sent.includes(stage)) { S.sent.push(stage); save(); side(); }
  return ok;
}
// 패널 ID는 응답과 따로, 참여 상태만 붙여 보냄
const sendPanel = status => PANEL && C.endpoint && !noSave ? api(null, { kind: "panel", panel: PANEL, status }) : null;
const backUrl = status => PANEL && C.panel[status] ? C.panel[status].replaceAll("{ID}", encodeURIComponent(PANEL)) : "";
// 상태를 알린 뒤 조사 업체 페이지로 돌아감
async function leave(status) {
  await sendPanel(status);
  const u = backUrl(status);
  if (u && MODE === "main") location.replace(u);
}
const backBtn = status => backUrl(status) ? `<a class="btn linkbtn" href="${esc(backUrl(status))}">조사 업체 페이지로 돌아가기</a>` : "";
function finish(status) { S = { ...fresh(), out: status }; save(); render(); side(); leave(status === "full" ? "full" : "out"); }

// ---------- 화면 조각 ----------
const yn = (id, v) => `<div class="yn">${["예", "아니요"].map(o => `<button class="opt" data-a="${id}" data-v="${o}" aria-pressed="${v === o}">${o}</button>`).join("")}</div>`;
const one = (id, opts, v) => opts.map(o => `<button class="opt" data-a="${id}" data-v="${esc(o)}" aria-pressed="${v === o}">${esc(o)}</button>`).join("");
const likert = (id, v, store) => `<div class="lk" role="group">${[1,2,3,4,5,6,7].map(n => `<button data-l="${id}" data-s="${store}" data-v="${n}" aria-pressed="${v === n}" aria-label="${n}점">${n}</button>`).join("")}</div><div class="lkl"><span>전혀 아니다</span><span>보통</span><span>매우 그렇다</span></div>`;
function viewKey() { const st = step(); if (!st.startsWith("shop")) return st; const v = S.apps[appK()].view; return st + ":" + v.name + ":" + (v.name === "detail" ? v.id : ""); }
function frame(top, body, foot, extra = "") {
  const old = $("#body"), key = viewKey();
  if (!key.startsWith("shop") || !frame.pos) frame.pos = {};
  else if (old && frame.last) frame.pos[frame.last] = old.scrollTop; // 상품을 보고 돌아오면 목록이 보던 자리에서 이어짐
  const keep = frame.last === key ? old ? old.scrollTop : 0 : key.endsWith(":home:") ? frame.pos[key] || 0 : 0; frame.last = key;
  $("#scr").innerHTML = `<div class="top">${top}</div>${extra}<div class="body" id="body">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ""}`;
  if (keep) $("#body").scrollTop = keep;
}
// 작은 화면에서 고른 뒤 상품(또는 다음 질문)이 아래로 가려지면 보이는 곳까지 내림. 맞춤·불일치 앱에 같은 규칙
function showList() {
  const b = $("#body"), t = b.querySelector(".sec") || b.querySelectorAll(".q")[1]; if (!t) return;
  const top = t.getBoundingClientRect().top - b.getBoundingClientRect().top;
  if (top > b.clientHeight - (t.className === "sec" ? 180 : 260)) b.scrollTo({ top: b.scrollTop + top - 8, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
const bar = (n, t) => `<div class="bar"><i style="width:${Math.round(n / t * 100)}%"></i></div>`;

// ---------- 그리기 ----------
function render() {
  const st = step();
  if (st === "consent") return consent();
  if (st === "out") return frame("케어푸드 쇼핑 연구", `<p class="big">${{ decline: "참여하지 않기로 하셨어요", full: "모집 인원이 다 찼어요", screen: "이번 연구의 참여 대상이 아니에요" }[S.out]}</p><p class="hint">관심 가져 주셔서 감사합니다. 입력하신 답은 저장하지 않고 지웠어요.</p>`, backBtn(S.out === "full" ? "full" : "out"));
  if (st.startsWith("sq")) {
    const i = +st.slice(2), q = SCREEN_Q[i], v = S.A[q.id];
    const input = q.type === "year" ? `<input class="year" id="year" inputmode="numeric" maxlength="4" placeholder="0000" value="${esc(v || "")}" aria-label="태어난 해">` : yn(q.id, v);
    return frame(`참여 자격 확인 <small>${i + 1}/${SCREEN_Q.length}</small>`,
      `${i === 0 ? `<p class="lead">참여 대상인지 먼저 여쭤볼게요. 대상이 아니면 답은 저장하지 않아요.</p>` : ""}${q.sex ? `<p class="q">성별을 골라 주세요.</p><div class="yn">${one("sex", ["남성", "여성"], S.A.sex)}</div>` : ""}<p class="q">${q.q}</p>${q.ex ? `<div class="box">${q.ex.map(x => "• " + x).join("<br>")}</div>` : ""}${q.hint ? `<p class="hint">${q.hint}</p>` : ""}${input}`,
      `<button class="btn" data-go="next" ${okScreen(q) ? "" : "disabled"}>다음</button>`, bar(i + 1, SCREEN_Q.length));
  }
  if (st.startsWith("tp")) {
    const i = +st.slice(2), pg = TYPE_PAGES[i], vis = pg.items.filter(x => !x.when || x.when(S.A));
    return frame(`나의 생활 <small>${pg.page} · ${i + 1}/${TYPE_PAGES.length}</small>`,
      vis.map(x => `<p class="q">${x.q}</p>${x.type === "yn" ? yn(x.id, S.A[x.id]) : one(x.id, x.opts, S.A[x.id])}`).join(""),
      `<button class="btn" data-go="next" ${vis.every(x => S.A[x.id]) ? "" : "disabled"}>다음</button>`, bar(i + 1, TYPE_PAGES.length));
  }
  if (st === "assign") return busy("쇼핑 화면을 준비하고 있어요.", assign, () => { S.pos++; save(); render(); });
  if (st === "save") return busy("답을 저장하고 있어요. 화면을 닫지 말아 주세요.", async () => await send("final") ? "ok" : "error", () => { S.done = true; S.pos++; save(); render(); leave("done"); });
  if (st === "intro") return frame("이제 쇼핑을 해 볼게요", `<p class="big">세 가지 쇼핑 화면을 차례로 써 보시게 됩니다.</p>
    <div class="box">화면마다 <b>평소 장 보실 때처럼</b> <b>나에게 맞는 식품 ${C.pick}개</b>를 골라 장바구니에 담아 주세요.</div>
    <div class="box">다 담으면 짧은 질문에 답해 주세요.</div>
    <div class="box">화면 하나가 끝날 때마다 쉬어 가셔도 돼요. 실제 결제는 되지 않아요.</div>`, `<button class="btn" data-go="next">시작하기</button>`);
  if (st.startsWith("task")) {
    const k = +st.slice(4);
    return frame(`쇼핑 화면 ${k + 1} / 3`, `<p class="big">${k === 0 ? "첫" : k === 1 ? "두" : "세"} 번째 쇼핑몰이에요</p>
      <div class="box">이 쇼핑몰에서 <b>평소 장 보실 때처럼</b> <b>나에게 맞는 식품 ${C.pick}개</b>를 골라 장바구니에 담아 주세요.</div>
      <div class="box">${C.pick}개를 다 골랐으면 위쪽의 <b>장바구니</b>를 눌러 <b>다 골랐어요</b>를 눌러 주세요.</div>
      ${k ? `<div class="box"><b>잠시 쉬었다 하셔도 돼요.</b> 이 화면을 그대로 두고 쉬신 뒤 이어서 하시면 돼요.</div><p class="hint">앞 화면과 상품이 달라요. 새로 고른다고 생각해 주세요.</p>` : ""}
      <p class="hint">힘들거나 불편하면 언제든 그만두셔도 되고, 불이익은 없어요.</p>`, `<button class="btn" data-go="next">쇼핑 시작</button>`);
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
  if (st === "demo") return frame("마지막 질문", `<p class="q">사는 곳(시·도)을 골라 주세요.</p><select id="region" class="sel" aria-label="사는 곳"><option value="">고르기</option>${REGIONS.map(r => `<option ${S.final.region === r ? "selected" : ""}>${r}</option>`).join("")}</select>
    <p class="q">세 쇼핑 화면에 대해 하고 싶은 말씀이 있으면 적어 주세요. <small>(선택)</small></p><textarea id="memo" class="memo" rows="4" aria-label="자유 의견">${esc(S.final.memo || "")}</textarea>`,
    `<button class="btn" data-go="next" ${S.final.region ? "" : "disabled"}>제출하기</button>`);
  if (st === "end") return frame("참여해 주셔서 감사합니다", `<p class="big">모두 끝났어요. 정말 감사합니다.</p>
    <div class="box">답하신 내용은 번호(${esc(S.pid)})로만 저장되며, 이름이나 연락처와 연결되지 않아요.</div>
    <p class="hint">${backUrl("done") ? "잠시 뒤 조사 업체 페이지로 돌아가요. 넘어가지 않으면 아래 버튼을 눌러 주세요." : "이제 화면을 닫으셔도 돼요."}</p>`, backBtn("done"));
}
// 서버를 기다리는 화면. 실패하면 답을 그대로 둔 채 다시 시도하게 함
function busy(text, work, done) {
  const me = S;
  frame("잠시만요", `<p class="big">답해 주셔서 감사합니다</p><p class="hint" role="status">${text}</p>`, "");
  if (busy.on === me) return;
  busy.on = me;
  work().then(r => {
    busy.on = null;
    if (S !== me) return;
    if (r === "full") return finish("full");
    if (r === "ok") { done(); return side(); }
    frame("연결이 안 됐어요", `<p class="big">아직 저장되지 않았어요</p><p class="hint">인터넷 연결을 확인하고 아래 버튼을 눌러 주세요. 지금까지 답하신 내용은 이 기기에 남아 있어요.</p>`, `<button class="btn" data-go="retry">다시 시도하기</button>`);
  });
}

function consent() {
  const c = S.consent, all = c.a && c.b && c.c;
  frame("케어푸드 쇼핑 연구", `<p class="big">쇼핑 화면을 써 보고 의견을 알려 주세요</p>
    <div class="box"><b class="h">무엇을 하나요?</b>쇼핑 화면 3개에서 식품을 3개씩 골라 장바구니에 담고, 화면마다 짧은 질문에 답해요. 실제 결제는 되지 않아요.</div>
    <div class="box"><b class="h">얼마나 걸리나요?</b>약 ${C.minutes}분이에요. 중간에 쉬어도 돼요.</div>
    <div class="box"><b class="h">내 정보는요?</b>이름과 전화번호는 묻지 않아요. 답은 번호로만 저장되고 연구에만 쓰여요. 연구가 끝나고 3년 동안 보관한 뒤 지워요.${PILOT ? "" : " 조사 업체의 패널 ID는 중복 참여를 막고 참여 여부를 업체에 알리는 데만 쓰며, 답과 따로 보관하고 정산이 끝나면 지워요. 업체에 답을 전하지 않아요."}</div>
    <div class="box"><b class="h">보상이 있나요?</b>${PILOT ? "예비 실험이라 따로 드리는 보상은 없어요." : "조사 업체가 1분에 100원 정도의 적립금을 드려요. 자세한 기준은 업체 규정에 따라요."}</div>
    <div class="box"><b class="h">그만두고 싶으면요?</b>언제든 그만둘 수 있고, 아무런 불이익이 없어요.${PILOT ? " 연구자와의 관계에도 영향이 없어요." : ""}</div>
    <div class="box"><b class="h">연구자</b>경희대학교 빅데이터응용학과 조윤주<br>궁금한 점은 전화로 물어보세요: <b>${esc(C.contact || "(전화번호 넣을 자리)")}</b></div>
    ${[["a", "위 설명을 읽고 이해했습니다"], ["b", "스스로 원해서 참여합니다"], ["c", "답이 연구에만 쓰이는 것에 동의합니다"]].map(([k, t]) => `<button class="opt" data-c="${k}" aria-pressed="${!!c[k]}">${c[k] ? "☑" : "☐"} ${t}</button>`).join("")}`,
    `<button class="btn" data-go="next" ${all ? "" : "disabled"}>동의하고 시작하기</button><button class="btn ghost" data-go="decline">참여하지 않을래요</button>`);
}
function okScreen(q) { const v = S.A[q.id]; return q.type === "year" ? !!S.A.sex && /^\d{4}$/.test(v || "") && +v > 1900 && +v < 2010 : !!v; }
function eligible(q) { const v = S.A[q.id]; return q.id === "sq2" ? +v <= 1963 : v === "예"; }

// ---------- 쇼핑 ----------
const meal = it => Math.round(it.price / it.qty / 10) * 10;
// 고령친화식품 1·2·3단계(치아·잇몸·혀로 섭취)를 쉬운 말로 풀어 씀. 0은 단계가 없는 일반 식품
const CHEW = ["일반 식품과 같아요", "이로 쉽게 씹어요", "잇몸으로 으깰 수 있어요", "혀로 으깰 수 있어요"];
const CHEW_TAG = ["일반 식감", "이로 쉽게 씹음", "잇몸으로 으깨짐", "혀로 으깨짐"];
const drink = it => it.cat === "음료";
const tex = it => drink(it) ? "씹지 않고 마셔요" : CHEW[it.tex];
// 상품 상세의 정보는 세 앱이 모두 같고, 보여 주는 순서와 강조만 다름 (IRB 4.3)
const stars = it => `★ ${it.star} · 리뷰 ${it.reviews.toLocaleString()}개`;
const cook = it => `${it.cook ? `조리 ${it.cook}분` : "바로 먹기"} · ${it.keep} 보관`;
const listPrice = it => Math.round(it.price / (1 - it.disc / 100) / 100) * 100;
const priceBase = it => it.disc ? `<s>${won(listPrice(it))}</s> <em>${it.disc}%</em> ${won(it.price)}` : won(it.price);
// 기존 앱에서만 쓰는 쇼핑몰식 표시: 노란 별점과 리뷰 수, 배송 배지
const starRow = it => `<span class="rate"><span class="stars" style="--p:${it.star / 5 * 100}%" aria-hidden="true">★★★★★</span><b>${it.star}</b><span class="rev">리뷰 <b>${it.reviews.toLocaleString()}</b>개</span></span>`;
const TRUCK = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M2 6h12v9H2zM15 9h4l3 3.5V15h-7z"/><circle cx="7" cy="17" r="2.3" fill="currentColor"/><circle cx="18" cy="17" r="2.3" fill="currentColor"/></svg>`;
const shipRow = `<span class="ship"><i class="free">${TRUCK}무료배송</i><i class="today">오늘 출발</i></span>`;
const tasteOf = it => `맛 평점 ${it.taste} · ${it.flavors}가지 맛`;
const maker = it => `${it.brand} (${it.years}년 된 회사)`;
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
    `<div class="task">식품 ${C.pick}개 고르기 · <b>${ci.n}/${C.pick}개 담음</b> · 화면 ${k + 1}/3</div>`);
}

function homeBase(a, items) {
  const v = a.view, cat = v.cat || "전체", q = (v.q || "").trim();
  const list = items.filter(it => (cat === "전체" || it.cat === cat) && (!q || it.name.includes(q))).sort((x, y) => x.rank - y.rank);
  return `<input class="search" id="search" placeholder="상품을 검색하세요" value="${esc(q)}" aria-label="상품 검색">
    <div class="banner">오늘의 특가 최대 45% 할인</div>
    <div class="chips">${["전체", "죽·수프", "도시락", "음료", "간식"].map(c => `<button data-cat="${c}" aria-pressed="${c === cat}">${c}</button>`).join("")}</div>
    <p class="sort">인기순 ▾</p>
    ${list.map(it => `<button class="card mall" data-sh="detail" data-id="${it.id}"><span class="img">${pic(it.id)}${it.rank <= 5 ? `<span class="rank">${it.rank}위</span>` : ""}</span><span>${it.rank <= 5 ? `<span class="best">많이 산 상품</span>` : ""}<b class="nm">${it.name}</b>
      ${starRow(it)}<span class="price">${priceBase(it)}</span>${shipRow}</span></button>`).join("") || `<p class="hint">찾는 상품이 없어요.</p>`}`;
}
function detailBase(it, a) {
  const open = a.view.more;
  return `<div class="hero">${pic(it.id)}</div><h2>${it.name}</h2>
    <p class="bigprice">${priceBase(it)}</p>
    <p><span class="best">많이 산 상품 ${it.rank}위</span></p><p>${starRow(it)}</p><p>${shipRow}</p>
    <button class="more" data-sh="more">상세 설명 ${open ? "접기 ▴" : "보기 ▾"}</button>
    ${open ? `<div class="info"><p><b>영양</b> ${it.nutr}</p><p><b>원산지</b> ${it.origin}</p><p><b>인증</b> ${it.cert || "없음"}</p><p><b>씹기</b> ${tex(it)}</p><p><b>조리</b> ${cook(it)}</p><p><b>맛</b> ${tasteOf(it)}</p><p><b>한 끼 가격</b> ${won(meal(it))} (${it.qty}개)</p><p><b>만든 곳</b> ${maker(it)}</p></div>` : ""}
    ${addBtn(it, a)}`;
}
function homeFit(a, items) {
  const v = a.view, L = a.layout;
  let h = `<p class="q">무엇을 위해 찾으세요?</p><div class="grid2">${GOALS.map(g => `<button class="goal" data-goal="${g}" aria-pressed="${v.goal === g}">${g}</button>`).join("")}</div>`;
  if (!v.goal) return h;
  const key = GOAL_KEY[v.goal];
  let sorter, mode;
  if (L === "A") {
    h += `<p class="q">어떻게 고를까요?</p>${REASONS.map(([id, t, d]) => `<button class="reason" data-reason="${id}" aria-pressed="${v.reason === id}"><b>${t}</b><span>${d}</span></button>`).join("")}`;
    if (!v.reason) return h;
    sorter = { "간편": (x, y) => x.cook - y.cook || y.tex - x.tex, "맛": (x, y) => y.taste - x.taste || y.flavors - x.flavors, "브랜드": (x, y) => y.years - x.years }[v.reason];
    mode = v.reason;
  } else {
    h += `<p class="q">건강 · 맛 · 한 끼 가격 비교</p>`;
    sorter = (x, y) => meal(x) - meal(y); mode = "가격";
  }
  const match = items.filter(it => it.goal === key && it.fit !== "C").sort(sorter), rest = items.filter(it => !match.includes(it)).sort((x, y) => (x.fit === "C") - (y.fit === "C") || sorter(x, y)); // 케어푸드 먼저, 비교용은 뒤
  h += `<p class="sec">${v.goal}에 맞는 상품</p><div class="list">${match.map(it => cardFit(it, mode)).join("")}</div>
    <p class="sec">다른 건강 목표 상품</p><div class="list">${rest.map(it => cardFit(it, mode)).join("")}</div>`;
  return h;
}
function cardFit(it, mode) {
  const tags = [drink(it) ? "마시는 식품" : CHEW_TAG[it.tex], cert(it), it.cook ? `조리 ${it.cook}분` : "바로 먹기"].filter(Boolean);
  const extra = mode === "맛" ? `맛 평점 ${it.taste} · ${it.flavors}가지 맛` : mode === "브랜드" ? maker(it) : mode === "가격" ? `맛 평점 ${it.taste} · ${it.nutr.split(" · ")[0]}` : `${it.nutr.split(" · ")[0]}`;
  const price = mode === "가격" ? `<span class="price">한 끼 ${won(meal(it))}</span>` : `<span class="mut">${won(it.price)} (${it.qty}개)</span>`;
  return `<button class="card" data-sh="detail" data-id="${it.id}"><span class="img">${pic(it.id)}</span><span><b>${it.name}</b>${price}<span class="mut">${extra}</span><span class="tags">${tags.map(t => `<i>${t}</i>`).join("")}</span></span></button>`;
}
function detailFit(it, a) {
  return `<div class="hero">${pic(it.id)}</div><h2>${it.name}</h2>
    <div class="info strong"><p><b>씹기</b> ${tex(it)}</p><p><b>인증</b> ${it.cert || "없음"}</p><p><b>원산지</b> ${it.origin}</p><p><b>영양</b> ${it.nutr}</p></div>
    <p class="mealp">한 끼 ${won(meal(it))} <span class="mut">(${it.qty}개 ${it.disc ? `${won(listPrice(it))}에서 ${it.disc}% 할인 ` : ""}${won(it.price)})</span></p>
    <p>${cook(it)}</p>
    <p>${tasteOf(it)}</p>
    <p class="mut">만든 곳: ${maker(it)}</p>
    <p class="mut">많이 산 상품 ${it.rank}위 · ${stars(it)}</p>
    <p class="mut">무료배송 · 오늘 출발</p>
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
  if (st.startsWith("sq")) { const q = SCREEN_Q[+st.slice(2)]; if (!eligible(q)) return finish("screen"); }
  if (st.startsWith("sv") && st.endsWith("_" + (APP_SURVEY.length - 1))) send("app" + (appK() + 1));
  S.pos++; save(); render(); const b = $("#body"); if (b) b.scrollTop = 0; side();
}
$("#scr").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.go === "reload") return location.reload();
  if (d.c) { S.consent[d.c] = !S.consent[d.c]; }
  else if (d.a) { S.A[d.a] = d.v; if (d.a === "dq10" && d.v === "아니요") delete S.A.dq101; }
  else if (d.l) { const store = d.s === "sv" ? S.apps[appK()].sv : S.final; store[d.l] = +d.v; }
  else if (d.go === "next") return next();
  else if (d.go === "decline") return finish("decline");
  else if (d.go === "retry") return render();
  else if (d.sh || d.cat || d.goal || d.reason) {
    const a = S.apps[appK()], v = a.view;
    if (d.cat) { v.cat = d.cat; log("tap", "cat:" + d.cat); }
    else if (d.goal) { v.goal = d.goal; log("tap", "goal:" + d.goal); }
    else if (d.reason) { v.reason = d.reason; log("tap", "reason:" + d.reason); }
    else if (d.sh === "detail") { a.view = { ...v, name: "detail", id: d.id, more: false }; log("view", "detail:" + d.id); }
    else if (d.sh === "home") { a.view = { ...v, name: "home" }; log("view", "home"); }
    else if (d.sh === "cart") { a.view = { ...v, name: "cart" }; log("view", "cart"); }
    else if (d.sh === "more") { v.more = !v.more; log("tap", "more"); }
    else if (d.sh === "inc") { if (!a.cart[d.id] && cartInfo(a).n < C.pick) { a.cart[d.id] = 1; log("add", d.id); } }
    else if (d.sh === "dec") { delete a.cart[d.id]; log("remove", d.id); }
    else if (d.sh === "finish") { a.t1 = Date.now(); log("finish", ""); return next(); }
  }
  save(); render(); side(); if (d.goal || d.reason) showList();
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
  if (!SIDE) return;
  const r = S.type ? S.score : null;
  const rows = [["단계", step()], ["번호", S.pid], ["유형", r ? `${r.type === "A" ? "액티브" : "비액티브"} (건강 ${+r.h} · 사회 ${+r.s} · 자립 ${+r.i} = ${r.t}점)` : "-"],
    ["순서", S.orderIdx === null ? "-" : ORDERS[S.orderIdx].map(c => COND_NAME[c]).join(" → ")], ["저장", noSave ? "저장 안 함 (구글 시트 스크립트가 예전 버전)" : C.endpoint ? (S.sent.join(", ") || "-") + " (test_ 탭)" : "주소 없음 (보내지 않음)"], ["본 실험 전에 채울 값", MISSING.join(", ") || "모두 채움"]];
  $("#side").innerHTML = `<h3>연구자 보기</h3><table>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${esc(b)}</td></tr>`).join("")}</table>
    <button class="reset" id="reset">처음부터 다시</button> <button class="reset" id="skip">다음 단계로 건너뛰기</button>
    <details><summary>지금까지 모인 자료 (한 줄)</summary><pre>${esc(JSON.stringify(summary(), null, 1))}</pre></details>`;
  $("#reset").onclick = () => { S = fresh(); save(); render(); side(); };
  $("#skip").onclick = () => { if (S.out || ["assign", "save", "end"].includes(step())) return; if (step().startsWith("shop")) S.apps[appK()].t1 = Date.now(); S.pos = Math.min(S.pos + 1, FLOW.length - 1); save(); render(); side(); };
}

// ---------- 시작 ----------
const note = (big, hint, foot = "") => frame("케어푸드 쇼핑 연구", `<p class="big">${big}</p><p class="hint">${hint}</p>`, foot);
async function boot() {
  if (SIDE) document.body.classList.add("test");
  S = fresh();
  if (MODE === "main") {
    if (MISSING.length) return note("아직 준비 중이에요", "연구가 시작되면 다시 열려요.");
    if (!PANEL) return note("조사 업체에서 받은 링크로 들어와 주세요", "이 주소로 바로 들어오면 참여할 수 없어요.");
  }
  S = load() || S;
  if (S.panel !== PANEL || (TEST && (S.done || S.out))) S = fresh();
  if (C.endpoint && !S.done && !S.out) {
    const j = await api({ action: "enter", panel: PANEL });
    if (!j && !noSave) return note("연결이 안 됐어요", "인터넷 연결을 확인하고 다시 시도해 주세요.", `<button class="btn" data-go="reload">다시 시도하기</button>`);
    if (j?.status) return note("이미 참여해 주셨어요", "감사합니다. 한 분은 한 번만 참여할 수 있어요.", backBtn(j.status));
  }
  if (S.done) return note("이미 참여해 주셨어요", "감사합니다. 한 분은 한 번만 참여할 수 있어요.", backBtn("done"));
  render(); side();
}
boot();
}
