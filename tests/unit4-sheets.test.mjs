import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { stripTypeScriptTypes } from "node:module";
import { challenge, concepts, names, stations, warmups } from "../app/unit4/content.ts";
import * as grade6 from "../app/grade6/unit4/content.ts";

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

test("六年級三站各三題，兩個年級的第四單元可寫入同一份試算表", () => {
  const { context, sheets } = scriptMock();
  const answer = (fields) => event({ unitId: "G6U4", studentKey: "601-99", type: "answer",
    result: "0", attempt: 1, correct: false, hintUsed: false, ...fields });
  assert.equal(grade6.warmups.length, 3);
  assert.equal(grade6.challenge.length, 8);
  assert.equal(grade6.stations.length, 3);
  const events = [event({ type: "answer", itemId: "L1", result: "1", attempt: 1, correct: true, hintUsed: false }),
    ...grade6.warmups.map(q => answer({ taskId: "warmup", itemId: q.id, conceptId: q.concept })),
    ...grade6.challenge.map(q => answer({ stage: "post", taskId: "challenge", itemId: q.id, conceptId: q.concept }))];
  for (const station of grade6.stations) {
    assert.equal(station.clues.length, 3);
    assert.equal(station.checks.length, 3);
    for (const slot of station.tool.slots) assert.equal(station.tool.cards.filter(card => card.slot === slot.id).length, slot.count);
    const entries = [...station.checks, station.scenario];
    for (const q of entries) {
      assert.ok(q.options[q.answer] && new Set(q.options).size === q.options.length);
      assert.ok(station.clues.some(clue => clue.id === q.clue));
      events.push(answer({ stage: "post", taskId: station.id, itemId: q.id, conceptId: q.concept }));
    }
    events.push(answer({ taskId: station.id, itemId: station.tool.id, conceptId: station.tool.concept,
      result: JSON.stringify(Object.fromEntries(station.tool.cards.map(card => [card.id, card.slot]))) }));
  }
  const first = events.find(e => e.itemId === "R1");
  events.push(answer({ stage: "post", taskId: first.taskId, itemId: first.itemId, conceptId: first.conceptId,
    result: "1", attempt: 2, correct: true, hintUsed: true }));
  for (const batch of [events.slice(0, 20), events.slice(20)]) {
    for (let i = 0; i < 2; i++) assert.equal(context.persist_({ version: 1, events: batch }).length, batch.length);
  }
  const rows = sheets.get("U4_作答紀錄").rows.slice(1);
  assert.equal(rows.length, events.length);
  assert.deepEqual(rows[0].slice(2, 4), ["G5U4", "501-99"]);
  assert.ok(rows.slice(1).every(row => row[2] === "G6U4" && row[3] === "601-99"));
  assert.deepEqual(rows.filter(row => row[9] === "R1").map(row => row.slice(11, 15)),
    [["0", false, 1, false], ["1", true, 2, true]]);
  assert.throws(() => context.validate_({ ...first, studentKey: "501-99" }), /事件欄位錯誤/);
  assert.throws(() => context.validate_({ ...first, stage: "pre" }), /任務階段不符/);
});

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
  const repository = vm.runInContext("({ saveEvents, flushEvents, pendingEvents, readEvents })", context);
  const preview = vm.runInContext('createUnitRecords("G6U4", "", "G6U4-preview")', context);
  const production = vm.runInContext('createUnitRecords("G6U4", syncEndpoint)', context);
  preview.saveEvents("601-99", "pre", [{ type: "resource_open", taskId: "rules", itemId: "morality" }]);
  assert.equal(preview.pendingEvents("601-99").length, 1);
  assert.equal(production.pendingEvents("601-99").length, 0);
  repository.saveEvents("501-99", "pre", [{ type: "resource_open", taskId: "land", itemId: "profile" }]);
  await repository.flushEvents();
  assert.equal(posts.length, 0);
  assert.equal(repository.pendingEvents("501-99").length, 1);
  navigator.onLine = true;
  await assert.rejects(repository.flushEvents(), /回執/);
  assert.equal(repository.pendingEvents("501-99").length, 1);
  fail = false;
  await repository.flushEvents();
  assert.deepEqual(posts[0], posts[1]);
  assert.equal(repository.pendingEvents("501-99").length, 0);
  assert.equal(repository.readEvents("501-99").length, 1);
  assert.equal(repository.readEvents("501-98").length, 0);
});
