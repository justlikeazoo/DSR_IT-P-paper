// 구글 시트에 실험 응답을 저장하는 Apps Script (버전 2)
// 설치 방법은 README.md 참고
// 자동으로 만드는 탭
//   responses  참여자별 요약 (분석은 stage=final 줄만)
//   events     행동 기록 원자료
//   slots2     유형·순서 배정과 완료 여부
//   panel      조사 업체 패널 ID와 참여 상태. 응답(pid)과 이어지는 값은 넣지 않습니다.
// 시험(?test=1)과 예비 실험(?pilot=1) 자료는 test_, pilot_이 붙은 탭에 따로 저장합니다.

const VERSION = 2;
const ORDERS = 6, PER_ORDER = 2;      // 유형별로 6가지 순서 × 2명 = 12명
const MAX_TOTAL = 27;                 // 최대 모집 인원 (IRB 3.4)
const HOLD_MIN = 90;                  // 이 시간(분) 동안 소식이 없으면 그만둔 것으로 보고 자리를 다시 엽니다
const SLOT_HEAD = ["pid", "type", "order", "started", "last", "done"];

function doGet(e) {
  const p = e.parameter || {}, pre = prefix_(p.mode);
  if (p.action === "enter") return json_({ v: VERSION, status: panelStatus_(pre, p.panel) });
  if (p.action === "assign") return locked_(() => assign_(pre, p));
  if (p.action === "status") return json_(status_());
  return json_({ ok: true, v: VERSION });
}

function doPost(e) {
  const data = JSON.parse(e.postData.contents), pre = prefix_(data.mode);
  return locked_(() => data.kind === "panel" ? savePanel_(pre, data) : saveRow_(pre, data));
}

// 순서 배정: 완료했거나 지금 하고 있는 사람을 세어 덜 찬 순서를 고름. 그만둔 사람의 자리는 다시 열림
function assign_(pre, p) {
  if (!["A", "N"].includes(p.type) || !p.pid) return { v: VERSION, error: "bad request" };
  const sh = table_(pre + "slots2", SLOT_HEAD), rows = rows_(sh);
  const mine = rows.find(r => r[0] === p.pid);
  if (mine) return { v: VERSION, order: mine[2], full: false };
  const used = Array(ORDERS).fill(0);
  rows.filter(r => r[1] === p.type && (r[5] || active_(r))).forEach(r => used[r[2]]++);
  const min = Math.min(...used), taken = used.reduce((a, b) => a + b, 0);
  if (!pre && (taken >= ORDERS * PER_ORDER || rows.length >= MAX_TOTAL)) return { v: VERSION, full: true };
  const free = used.map((n, i) => [n, i]).filter(([n]) => n === min).map(([, i]) => i);
  const order = free[Math.floor(Math.random() * free.length)], now = new Date();
  sh.appendRow([p.pid, p.type, order, now, now, ""]);
  return { v: VERSION, order, full: false };
}
function active_(r) { return !r[5] && Date.now() - new Date(r[4]).getTime() < HOLD_MIN * 60000; }

// 응답 저장: 앱 하나가 끝날 때마다, 그리고 마지막에 한 번 더. 다시 보내도 같은 줄이 두 번 생기지 않음
function saveRow_(pre, data) {
  const row = Object.assign({ received: new Date().toISOString(), stage: data.stage }, data.row);
  if (!row.pid || !row.stage) return { v: VERSION, ok: false };
  const sh = sheet_(pre + "responses");
  let head = sh.getLastRow() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : [];
  const add = Object.keys(row).filter(k => !head.includes(k));
  if (add.length) { head = head.concat(add); sh.getRange(1, 1, 1, head.length).setValues([head]); }
  const iPid = head.indexOf("pid"), iStage = head.indexOf("stage");
  if (!rows_(sh).some(r => r[iPid] === row.pid && r[iStage] === row.stage)) {
    table_(pre + "events", ["received", "pid", "stage", "events"]).appendRow([row.received, row.pid, row.stage, JSON.stringify(data.events)]);
    sh.appendRow(head.map(k => row[k] === undefined ? "" : safe_(row[k])));
  }
  const slots = table_(pre + "slots2", SLOT_HEAD), i = rows_(slots).findIndex(r => r[0] === row.pid);
  if (i >= 0) {
    slots.getRange(i + 2, 5).setValue(new Date());
    if (row.stage === "final") slots.getRange(i + 2, 6).setValue(true);
  }
  return { v: VERSION, ok: true };
}

// 패널 ID와 상태(done 완료 / full 초과 / out 제외)만 저장. 정산이 끝나면 panel 탭을 지우세요.
function savePanel_(pre, data) {
  if (!data.panel || !["done", "full", "out"].includes(data.status)) return { v: VERSION, ok: false };
  if (!panelStatus_(pre, data.panel)) {
    table_(pre + "panel", ["panel", "status"]).appendRow(["'" + data.panel, data.status]); // 앞의 0이 지워지지 않게 글자로 저장
  }
  return { v: VERSION, ok: true };
}
function panelStatus_(pre, id) {
  if (!id) return "";
  const r = rows_(table_(pre + "panel", ["panel", "status"])).find(x => String(x[0]) === String(id));
  return r ? r[1] : "";
}

// 진행 현황(status.html): 인원수만 내보냄
function status_() {
  const rows = rows_(table_("slots2", SLOT_HEAD)), pan = rows_(table_("panel", ["panel", "status"]));
  const count = t => ({ done: rows.filter(r => r[1] === t && r[5]).length, active: rows.filter(r => r[1] === t && active_(r)).length });
  return { v: VERSION, target: ORDERS * PER_ORDER, A: count("A"), N: count("N"),
    full: pan.filter(r => r[1] === "full").length, out: pan.filter(r => r[1] === "out").length };
}

function prefix_(mode) { return mode === "test" ? "test_" : mode === "pilot" ? "pilot_" : ""; }
function sheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}
function table_(name, head) { const sh = sheet_(name); if (sh.getLastRow() === 0) sh.appendRow(head); return sh; }
function rows_(sh) { return sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues() : []; }
// 시트가 글을 수식으로 읽지 않게 함
function safe_(v) { return typeof v === "string" && /^[=+\-@]/.test(v) ? "'" + v : v; }
function locked_(f) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { return json_(f()); } finally { lock.releaseLock(); }
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
