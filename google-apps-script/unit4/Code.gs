const U4_TABS = {
  activity: 'U4_學習事件',
  answers: 'U4_作答紀錄',
  completion: 'U4_完成紀錄'
};
const U4_COMMON = ['事件編號', '資料指紋', '單元', '學生代碼', '階段', '任務', '概念', '事件時間', '接收時間'];
const U4_HEADERS = {
  activity: [...U4_COMMON, '事件', '項目代碼', '提示目標'],
  answers: [...U4_COMMON, '題目或操作代碼', '作答種類', '答案（選項代碼從 0 起算）', '是否正確', '嘗試次數', '使用提示'],
  completion: [...U4_COMMON, '完成類型', '待釐清概念']
};
const U4_CONCEPTS = new Set(['terrain', 'adapt', 'change', 'coast', 'use', 'hazard', 'water', 'tradeoff']);
const U4_ITEMS = {
  warmup: ['W1','W2','W3'],
  land: ['L-map','L-compare','L1','L2','L3','LP','LA'],
  coast: ['C-group','CN1','CN2','CN3','CN4','C1','C2','CP','CA'],
  sustain: ['S-map','S-compare','S1','S2','S3','SP','SA'],
  challenge: ['Q1','Q2','Q3','Q4','Q5','Q6','Q7','Q8'],
  unit: []
};
const U4_RESOURCES = {
  land: ['profile','pond','forest','tea','city','plain'],
  coast: ['sand','bay','cliff','reef'],
  sustain: ['slope','ground','river','care','houses']
};
const U4_TOOLS = {
  'L-map': { cards: ['1','2','3','4'], slots: ['a','b','c'] },
  'L-compare': { cards: ['1','2','3'], slots: ['a','b'] },
  'C-group': { cards: ['sand','bay','cliff','reef'].flatMap(id => [id + '-photo', id + '-desc']), slots: ['sand','bay','cliff','reef'] },
  'S-map': { cards: ['1','2','3','4'], slots: ['a','b','c'] },
  'S-compare': { cards: ['1','2','3'], slots: ['a','b','c'] }
};
const U4_UNITS = {
  G5U4: { classCode: '501', concepts: U4_CONCEPTS, items: U4_ITEMS, resources: U4_RESOURCES, tools: U4_TOOLS,
    scenarios: ['LP','LA','CP','CA','SP','SA'] },
  G6U4: {
    classCode: '601',
    concepts: new Set(['norms','law','youth','constitution','equality','duties','government','participation']),
    items: {
      warmup: ['W1','W2','W3'],
      rules: ['R-tool','R1','R2','R3','RA'],
      rights: ['F-tool','F1','F2','F3','FA'],
      civic: ['C-tool','C1','C2','C3','CA'],
      challenge: ['Q1','Q2','Q3','Q4','Q5','Q6','Q7','Q8'],
      unit: []
    },
    resources: {
      rules: ['norms','morality','youth'],
      rights: ['constitution','fairness','duties'],
      civic: ['levels','branches','participation']
    },
    tools: {
      'R-tool': { cards: ['r1','r2','r3','r4','r5','r6'], slots: ['moral','both','legal'] },
      'F-tool': { cards: ['f1','f2','f3','f4','f5'], slots: ['right','duty','both'] },
      'C-tool': { cards: ['c1','c2','c3','c4'], slots: ['central','city','council','resident'] }
    },
    scenarios: ['RA','FA','CA']
  }
};

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('請從第四單元的共用試算表開啟 Apps Script。');
  for (const kind of Object.keys(U4_TABS)) {
    const sheet = ss.getSheetByName(U4_TABS[kind]) || ss.insertSheet(U4_TABS[kind]);
    if (!sheet.getLastRow()) {
      sheet.appendRow(U4_HEADERS[kind]);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, U4_HEADERS[kind].length).setFontWeight('bold').setBackground('#dff5ef');
    }
    verifyHeader_(sheet, kind);
  }
  PropertiesService.getScriptProperties().setProperty('G5U4_SPREADSHEET_ID', ss.getId());
}

function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true, unitId: 'G5U4', unitIds: Object.keys(U4_UNITS), version: 1 }))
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
    console.warn('U4 sync: ' + error.message);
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
    const spreadsheetId = PropertiesService.getScriptProperties().getProperty('G5U4_SPREADSHEET_ID');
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
  if (kind === 'answers') return [...common, e.itemId,
    U4_UNITS[e.unitId].scenarios.includes(e.itemId) ? '情境應用' : e.attempt === 1 ? '首次' : '修正',
    e.result, e.correct, e.attempt, e.hintUsed];
  if (kind === 'completion') return [...common, e.type, e.result || ''];
  return [...common, e.type, e.itemId || '', e.result || ''];
}

function validate_(e) {
  const config = e && Object.prototype.hasOwnProperty.call(U4_UNITS, e.unitId) && U4_UNITS[e.unitId];
  if (!config ||
    typeof e.id !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}-\d{2}$/.test(e.id) ||
    typeof e.studentKey !== 'string' || !/^(?:501|601)-(?:0[1-9]|[1-9]\d)$/.test(e.studentKey) ||
    !e.studentKey.startsWith(config.classCode + '-') ||
    !['pre','post'].includes(e.stage) || !Object.prototype.hasOwnProperty.call(config.items, e.taskId) ||
    typeof e.at !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(e.at) ||
    !Number.isFinite(Date.parse(e.at)) || (e.conceptId !== undefined && !config.concepts.has(e.conceptId))) {
    throw new Error('事件欄位錯誤');
  }
  if ((e.taskId === 'warmup' && e.stage !== 'pre') || (e.taskId === 'challenge' && e.stage !== 'post')) {
    throw new Error('任務階段不符');
  }
  if (e.unitId === 'G6U4' && config.resources[e.taskId] && ['answer', 'hint'].includes(e.type) &&
    (e.stage === 'pre') !== Object.prototype.hasOwnProperty.call(config.tools, e.itemId)) {
    throw new Error('任務階段不符');
  }
  if (e.type === 'answer') {
    if (!config.items[e.taskId].includes(e.itemId) || !config.concepts.has(e.conceptId) || typeof e.result !== 'string' ||
      typeof e.correct !== 'boolean' || typeof e.hintUsed !== 'boolean' ||
      !Number.isInteger(e.attempt) || e.attempt < 1 || e.attempt > 999) throw new Error('作答欄位錯誤');
    const tool = config.tools[e.itemId];
    if (tool) {
      if (e.result.length > 350) throw new Error('操作內容過長');
      const placements = JSON.parse(e.result);
      if (!placements || typeof placements !== 'object' || Array.isArray(placements) ||
        !Object.entries(placements).every(([card, slot]) => tool.cards.includes(card) && tool.slots.includes(slot))) {
        throw new Error('詞卡配置錯誤');
      }
    } else if (!(e.itemId.startsWith('CN') ? /^[0-3]$/ : /^[0-2]$/).test(e.result)) throw new Error('選項錯誤');
    return 'answers';
  }
  if (e.type === 'resource_open' || e.type === 'resource_revisit') {
    if (!(config.resources[e.taskId] || []).includes(e.itemId) || e.result !== undefined) throw new Error('資料卡代碼錯誤');
    return 'activity';
  }
  if (e.type === 'hint') {
    const sources = e.taskId === 'challenge' ? Object.values(config.resources).flat() : (config.resources[e.taskId] || []);
    if (!config.items[e.taskId].includes(e.itemId) || !sources.includes(e.result)) throw new Error('提示代碼錯誤');
    return 'activity';
  }
  if (e.type === 'task_complete' && Object.keys(config.resources).includes(e.taskId) && e.result === undefined) return 'completion';
  if (e.type === 'stage_complete' && e.taskId === 'unit' &&
    (e.stage === 'pre' ? (e.result === 'none' || config.concepts.has(e.result)) : e.result === undefined)) return 'completion';
  throw new Error('事件類型錯誤');
}
