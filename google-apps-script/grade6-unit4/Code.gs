const U4_TABS = {
  activity: 'G6U4_學習事件',
  answers: 'G6U4_作答紀錄',
  completion: 'G6U4_完成紀錄'
};
const U4_COMMON = ['事件編號', '資料指紋', '單元', '學生代碼', '階段', '任務', '概念', '事件時間', '接收時間'];
const U4_HEADERS = {
  activity: [...U4_COMMON, '事件', '項目代碼', '提示目標'],
  answers: [...U4_COMMON, '題目或操作代碼', '作答種類', '答案（選項代碼從 0 起算）', '是否正確', '嘗試次數', '使用提示'],
  completion: [...U4_COMMON, '完成類型', '待釐清概念']
};

const STATIONS = {
  norms: {
    cards: ['order', 'moral', 'law'],
    tools: { 'norms-venn': { words: ['n1','n2','n3','n4','n5','n6'], slots: ['left','middle','right'], count: 6 } }
  },
  duties: {
    cards: ['rights', 'obligations', 'services'],
    tools: {
      'rights-venn': { words: ['d1','d2','d3','d4','d5'], slots: ['left','middle','right'], count: 5 },
      'service-flow': { words: ['tax','vote','work','spend','fund','save'], slots: ['duty','fund','service'], count: 3 }
    }
  },
  government: {
    cards: ['authority', 'levels', 'oversight'],
    tools: { 'government-map': { words: ['a1','a2','a3','a4'], slots: ['national','local','legislature','people'], count: 4 } }
  },
  civic: {
    cards: ['film', 'advocacy', 'followup'],
    tools: { 'civic-flow': { words: ['b1','b2','b3','b4'], slots: ['issue','action','response','review'], count: 4 } }
  }
};
const QUESTIONS = {
  core: { K1: 'norms', K2: 'norms', K3: 'duties', K4: 'duties', K5: 'government', K6: 'government', K7: 'civic', K8: 'civic' },
  scenario: { S1: 'norms', S2: 'duties', S3: 'government', S4: 'civic' }
};

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('請從六年級第四單元專用試算表開啟 Apps Script。');
  for (const kind of Object.keys(U4_TABS)) {
    const sheet = ss.getSheetByName(U4_TABS[kind]) || ss.insertSheet(U4_TABS[kind]);
    if (!sheet.getLastRow()) {
      sheet.appendRow(U4_HEADERS[kind]);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, U4_HEADERS[kind].length).setFontWeight('bold').setBackground('#dff5ef');
    }
    verifyHeader_(sheet, kind);
  }
  PropertiesService.getScriptProperties().setProperty('G6U4_SPREADSHEET_ID', ss.getId());
}

function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true, unitId: 'G6U4', version: 1 }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const raw = e && e.parameter && e.parameter.payload;
  if (typeof raw !== 'string' || raw.length > 24000) return HtmlService.createHtmlOutput('請求格式錯誤');
  let payload;
  try { payload = JSON.parse(raw); }
  catch (_) { return HtmlService.createHtmlOutput('請求格式錯誤'); }
  const origin = payload && payload.origin;
  const nonce = payload && payload.nonce;
  if (!validOrigin_(origin) || typeof nonce !== 'string' || !/^[a-f0-9-]{36}$/.test(nonce)) {
    return HtmlService.createHtmlOutput('請求格式錯誤');
  }
  let ids;
  try { ids = persist_(payload); }
  catch (error) {
    console.warn('G6U4 sync: ' + error.message);
    return receipt_(origin, nonce, false, []);
  }
  return receipt_(origin, nonce, true, ids);
}

function validOrigin_(origin) {
  return typeof origin === 'string' &&
    (origin === 'https://fishnung.github.io' || /^http:\/\/(localhost|127\.0\.0\.1):\d{2,5}$/.test(origin));
}

function receipt_(origin, nonce, ok, ids) {
  const data = JSON.stringify({ kind: 'g5u4-receipt', nonce, ok, ids });
  return HtmlService.createHtmlOutput('<!doctype html><script>window.top.postMessage(' + data + ',' +
    JSON.stringify(origin) + ');</script>').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function verifyHeader_(sheet, kind) {
  const expected = U4_HEADERS[kind];
  if (!sheet || !sheet.getRange(1, 1, 1, expected.length).getDisplayValues()[0].every((text, i) => text === expected[i])) {
    throw new Error('分頁欄位不符，請確認 ' + U4_TABS[kind]);
  }
}

function persist_(payload) {
  const batch = payload.events;
  if (payload.version !== 1 || !Array.isArray(batch) || !batch.length || batch.length > 20) throw new Error('批次格式錯誤');
  const groups = { activity: [], answers: [], completion: [] };
  const ids = new Set();
  for (const event of batch) {
    const kind = validate_(event);
    if (ids.has(event.id)) throw new Error('批次有重複事件');
    ids.add(event.id);
    groups[kind].push(event);
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(12000);
  try {
    const spreadsheetId = PropertiesService.getScriptProperties().getProperty('G6U4_SPREADSHEET_ID');
    if (!spreadsheetId) throw new Error('尚未執行 setup');
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheets = {};
    const storedIds = new Map();
    for (const kind of Object.keys(U4_TABS)) {
      const sheet = ss.getSheetByName(U4_TABS[kind]);
      verifyHeader_(sheet, kind);
      sheets[kind] = sheet;
      for (const [id, hash] of readIds_(sheet)) {
        if (storedIds.has(id)) throw new Error('試算表內有重複事件編號');
        storedIds.set(id, { kind, hash });
      }
    }
    const expected = [];
    for (const kind of Object.keys(groups)) {
      if (!groups[kind].length) continue;
      const sheet = sheets[kind];
      const rows = [];
      const check = [];
      for (const event of groups[kind]) {
        const hash = fingerprint_(event);
        const previous = storedIds.get(event.id);
        if (previous && (previous.kind !== kind || previous.hash !== hash)) throw new Error('事件編號衝突');
        if (!previous) rows.push(row_(kind, event, hash));
        check.push([event.id, hash]);
      }
      expected.push({ sheet, rows, check, kind });
    }
    for (const { sheet, rows, kind } of expected) {
      if (rows.length) sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, U4_HEADERS[kind].length).setValues(rows);
    }
    SpreadsheetApp.flush();
    for (const { sheet, check } of expected) {
      const stored = readIds_(sheet);
      if (!check.every(([id, hash]) => stored.get(id) === hash)) throw new Error('回讀寫入結果失敗');
    }
    return [...ids];
  } finally { lock.releaseLock(); }
}

function readIds_(sheet) {
  const count = sheet.getLastRow() - 1;
  return new Map(count > 0 ? sheet.getRange(2, 1, count, 2).getDisplayValues() : []);
}

function fingerprint_(e) {
  const stable = [e.id,e.unitId,e.studentKey,e.stage,e.taskId,e.conceptId,e.type,e.itemId,e.result,e.correct,e.attempt,e.hintUsed,e.at];
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify(stable), Utilities.Charset.UTF_8);
  return 'h' + bytes.map(byte => ((byte + 256) % 256).toString(16).padStart(2,'0')).join('');
}

function row_(kind, e, hash) {
  const common = [e.id, hash, e.unitId, e.studentKey, e.stage, e.taskId, e.conceptId || '', new Date(e.at), new Date()];
  if (kind === 'answers') return [...common, e.itemId, e.attempt === 1 ? '首次' : '修正',
    e.result, e.correct, e.attempt, e.hintUsed];
  if (kind === 'completion') return [...common, e.type, ''];
  return [...common, e.type, e.itemId, e.result || ''];
}

function own_(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key) ? object[key] : undefined;
}

function validate_(e) {
  if (!e || e.unitId !== 'G6U4' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}-\d{2}$/.test(e.id) ||
    !/^601-(?:0[1-9]|[1-9]\d)$/.test(e.studentKey) || !['pre', 'post'].includes(e.stage) ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(e.at) || !Number.isFinite(Date.parse(e.at))) {
    throw new Error('事件欄位錯誤');
  }
  const station = own_(STATIONS, e.taskId);
  const questionSet = own_(QUESTIONS, e.taskId);
  const question = questionSet && own_(questionSet, e.itemId);
  const tool = station && own_(station.tools, e.itemId);
  if (e.type === 'answer') {
    if (typeof e.correct !== 'boolean' || typeof e.hintUsed !== 'boolean' || typeof e.result !== 'string' ||
      !Number.isInteger(e.attempt) || e.attempt < 1 || e.attempt > 999) throw new Error('作答欄位錯誤');
    if (e.stage === 'post' && question === e.conceptId && question && /^[0-2]$/.test(e.result)) return 'answers';
    if (e.stage === 'pre' && tool && e.conceptId === e.taskId && e.result.length <= 300) {
      const placement = JSON.parse(e.result);
      if (placement && typeof placement === 'object' && !Array.isArray(placement) &&
        Object.keys(placement).length === tool.count &&
        Object.entries(placement).every(([word, slot]) => tool.words.includes(word) && tool.slots.includes(slot)) &&
        (tool.slots.includes('middle') || new Set(Object.values(placement)).size === tool.count)) return 'answers';
    }
    throw new Error('題目或操作代碼錯誤');
  }
  if (['resource_open', 'resource_revisit'].includes(e.type) && station && e.conceptId === e.taskId &&
    station.cards.includes(e.itemId) && e.result === undefined) return 'activity';
  if (e.type === 'hint') {
    const subject = own_(STATIONS, e.conceptId);
    if (!subject || !subject.cards.includes(e.result)) throw new Error('提示資料卡錯誤');
    if (station && e.conceptId === e.taskId && e.itemId === 'ref-' + e.result) return 'activity';
    if (question && e.stage === 'post' && question === e.conceptId) return 'activity';
    if (station && e.stage === 'pre' && e.conceptId === e.taskId && typeof e.itemId === 'string') {
      const [toolId, wordId, level, extra] = e.itemId.split('.');
      const sourceTool = own_(station.tools, toolId);
      if (extra === undefined && ['1','2','3'].includes(level) && sourceTool && sourceTool.words.includes(wordId)) return 'activity';
    }
  }
  if (e.type === 'task_complete' && e.stage === 'pre' && station && e.conceptId === e.taskId &&
    e.result === undefined && e.itemId === undefined) return 'completion';
  if (e.type === 'stage_complete' && e.taskId === 'unit' && e.result === undefined &&
    e.itemId === undefined && e.conceptId === undefined) return 'completion';
  throw new Error('事件類型或代碼錯誤');
}
