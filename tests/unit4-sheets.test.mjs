import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { stripTypeScriptTypes } from "node:module";
import { challenge, concepts, names, stations, warmups } from "../app/unit4/content.ts";

const code = readFileSync(new URL("../google-apps-script/unit4/Code.gs", import.meta.url), "utf8");
const htmlOutput = (html) => ({ html, setXFrameOptionsMode() { return this; } });

test("課程規格和實際題庫一致，課前與課後涵蓋相同的八個概念", () => {
  const spec = JSON.parse(readFileSync(new URL("../app/unit4/course-spec.json", import.meta.url), "utf8"));
  const keys = Object.keys(concepts).sort();
  assert.deepEqual(warmups.map(({ id }) => id), spec.prerequisites);
  assert.deepEqual(warmups.map(({ answer }) => answer), [1, 0, 2]);
  assert.deepEqual(stations.flatMap(({ checks }) => checks.map(({ concept }) => concept)).sort(), keys);
  assert.deepEqual(challenge.map(({ concept }) => concept).sort(), keys);
  assert.equal(challenge.length, spec.quiz.question_count);
  assert.equal(spec.quiz.passing_score, null);
  assert.equal(spec.certificate.format, "landscape-png");
  for (const [index, station] of stations.entries()) {
    assert.equal(spec.lessons[index].title, station.title);
    assert.deepEqual(spec.lessons[index].knowledge_cards, station.clues.map(({ id }) => id));
    assert.ok(station.clues.length >= 3);
    for (const tool of station.tools) {
      for (const slot of tool.slots) assert.equal(tool.cards.filter(card => card.slot === slot.id).length, slot.count);
      assert.ok(tool.cards.every(card => station.clues.some(clue => clue.id === card.clue)));
    }
  }
  const choices = [...warmups, ...challenge, ...names, ...stations.flatMap(station => [...station.checks, station.pre, station.post])];
  assert.equal(new Set(choices.map(({ id }) => id)).size, choices.length);
  assert.ok(choices.every(({ options, answer }) => options[answer] && new Set(options).size === options.length));
});

function scriptMock() {
  const sheets = new Map();
  const spreadsheet = {
    getId: () => "unit-four-test",
    getSheetByName: (name) => sheets.get(name),
    insertSheet(name) {
      const rows = [];
      const sheet = {
        rows,
        appendRow: (values) => rows.push(values),
        setFrozenRows() {},
        getLastRow: () => rows.length,
        getRange(row, column, height, width) {
          return {
            getDisplayValues() {
              return Array.from({ length: height }, (_, i) =>
                Array.from({ length: width }, (_, j) => String(rows[row + i - 1]?.[column + j - 1] ?? "")));
            },
            setValues(values) { values.forEach((line, i) => { rows[row + i - 1] = [...line]; }); },
            setFontWeight() { return this; },
            setBackground() { return this; },
          };
        },
      };
      sheets.set(name, sheet);
      return sheet;
    },
  };
  const properties = new Map();
  const context = vm.createContext({
    console: { warn() {} },
    SpreadsheetApp: { getActiveSpreadsheet: () => spreadsheet, openById(id) {
      assert.equal(id, "unit-four-test");
      return spreadsheet;
    }, flush() {} },
    PropertiesService: { getScriptProperties: () => ({
      setProperty: (key, value) => properties.set(key, value),
      getProperty: (key) => properties.get(key),
    }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { DigestAlgorithm: {}, Charset: {}, computeDigest: (_, data) => [...createHash("sha256").update(data).digest()] },
    HtmlService: { createHtmlOutput: htmlOutput, XFrameOptionsMode: { ALLOWALL: "ALLOWALL" } },
  });
  vm.runInContext(code, context);
  context.setup();
  return { context, sheets };
}
function event(fields) {
  return {
    id: randomUUID() + "-00", unitId: "G5U4", studentKey: "501-99",
    stage: "pre", taskId: "land", conceptId: "terrain", at: new Date().toISOString(),
    ...fields,
  };
}

test("第四單元回讀三個分頁再確認，重送同一批不增加資料列", () => {
  const { context, sheets } = scriptMock();
  const events = [
    event({ type: "resource_open", itemId: "profile" }),
    event({ type: "answer", itemId: "L1", result: "0", attempt: 1, correct: false, hintUsed: false }),
    event({ type: "answer", itemId: "L1", result: "1", attempt: 2, correct: true, hintUsed: true }),
    event({ type: "task_complete" }),
  ];
  const payload = { version: 1, origin: "http://localhost:4174", nonce: randomUUID(), events };
  function submit() {
    const output = context.doPost({ parameter: { payload: JSON.stringify(payload) } });
    const captures = [];
    vm.runInNewContext(output.html.split("<script>")[1].split("</script>")[0], {
      window: { top: { postMessage: (message, origin) => captures.push({ message, origin }) } },
    });
    assert.equal(captures[0].origin, payload.origin);
    assert.equal(captures[0].message.nonce, payload.nonce);
    assert.equal(captures[0].message.ok, true);
    assert.equal(JSON.stringify(captures[0].message.ids), JSON.stringify(events.map(e => e.id)));
  }
  submit();
  submit();
  assert.deepEqual([...sheets.values()].map(sheet => sheet.rows.length), [2, 3, 2]);
  const answerRows = sheets.get("U4_作答紀錄").rows;
  assert.deepEqual(answerRows.slice(1).map(row => row.slice(10, 15)), [
    ["首次", "0", false, 1, false], ["修正", "1", true, 2, true],
  ]);
  assert.throws(() => context.persist_({ ...payload, events: [{ ...events[0], type: "task_complete", itemId: undefined }] }), /事件編號衝突/);
  assert.throws(() => context.persist_({ ...payload, events: [{ ...events[1], result: "=1+1" }] }), /選項錯誤/);
  assert.deepEqual([...sheets.values()].map(sheet => sheet.rows.length), [2, 3, 2]);
});

test("本機佇列保留離線及回執不完整的事件，收到相符回執才標記同步", async () => {
  const source = readFileSync(new URL("../app/unit4/records.ts", import.meta.url), "utf8")
    .replace(/^const syncEndpoint: string = .*$/m, 'const syncEndpoint: string = "https://script.google.com/macros/s/test-deployment/exec";');
  const script = stripTypeScriptTypes(source).replace(/^export /gm, "");
  const local = new Map();
  const browser = new EventTarget();
  browser.location = { origin: "http://localhost:4174" };
  browser.setTimeout = setTimeout;
  browser.clearTimeout = clearTimeout;
  const navigator = { onLine: false };
  const posts = [];
  let fail = true;
  const context = vm.createContext({
    Event, window: browser, navigator, crypto: { randomUUID },
    localStorage: { get length() { return local.size; }, key: (i) => [...local.keys()][i],
      getItem: (key) => local.get(key), setItem: (key, value) => local.set(key, value) },
    document: { body: { append() {} }, createElement(type) {
      return {
        append(field) { this.field = field; },
        remove() {},
        submit() {
          assert.equal(type, "form");
          const payload = JSON.parse(this.field.value);
          const ids = payload.events.map(entry => entry.id);
          posts.push(ids);
          browser.dispatchEvent(new MessageEvent("message", {
            origin: "https://example-script.googleusercontent.com",
            data: { kind: "g5u4-receipt", nonce: payload.nonce, ok: true, ids: fail ? [] : ids },
          }));
        },
      };
    } },
  });
  vm.runInContext(script, context);
  context.saveEvents("501-99", "pre", [{ type: "resource_open", taskId: "land", itemId: "profile" }]);
  await context.flushEvents();
  assert.equal(posts.length, 0);
  assert.equal(context.pendingEvents("501-99").length, 1);
  navigator.onLine = true;
  await assert.rejects(context.flushEvents(), /回執/);
  assert.equal(context.pendingEvents("501-99").length, 1);
  fail = false;
  await context.flushEvents();
  assert.deepEqual(posts[0], posts[1]);
  assert.equal(context.pendingEvents("501-99").length, 0);
  assert.equal(context.readEvents("501-99").length, 1);
  assert.equal(context.readEvents("501-98").length, 0);
});
