// 구글 시트에 실험 응답을 저장하는 Apps Script
// 설치 방법은 apps-script/README.md 참고
// 시트 3개를 자동으로 만듭니다: responses(참여자별 한 줄), events(행동 기록 원자료), slots(순서 배정)

const ORDERS = 6, PER_ORDER = 2; // 유형별로 6가지 순서 × 2명

function sheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

// 순서 배정: 유형(A/N)별로 아직 덜 찬 순서 중 하나를 고름
function doGet(e) {
  const p = e.parameter || {};
  if (p.action !== "assign") return json_({ ok: true });
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = sheet_("slots");
    if (sh.getLastRow() === 0) sh.appendRow(["time", "pid", "type", "order"]);
    const rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues() : [];
    const used = Array(ORDERS).fill(0);
    rows.filter(r => r[2] === p.type).forEach(r => used[r[3]]++);
    const min = Math.min(...used);
    const free = used.map((n, i) => [n, i]).filter(([n]) => n === min).map(([, i]) => i);
    const order = free[Math.floor(Math.random() * free.length)];
    sh.appendRow([new Date(), p.pid || "", p.type, order]);
    return json_({ order, full: min >= PER_ORDER });
  } finally { lock.releaseLock(); }
}

// 응답 저장: 앱 하나가 끝날 때마다, 그리고 마지막에 한 번 더 보냄 (같은 pid는 마지막 줄을 쓰면 됨)
function doPost(e) {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents);
    const row = Object.assign({ received: new Date().toISOString(), stage: data.stage }, data.row);
    const sh = sheet_("responses");
    let head = sh.getLastRow() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : [];
    const add = Object.keys(row).filter(k => !head.includes(k));
    if (add.length) { head = head.concat(add); sh.getRange(1, 1, 1, head.length).setValues([head]); }
    sh.appendRow(head.map(k => row[k] === undefined ? "" : row[k]));
    sheet_("events").appendRow([row.received, row.pid, data.stage, JSON.stringify(data.events)]);
    return json_({ ok: true });
  } finally { lock.releaseLock(); }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
