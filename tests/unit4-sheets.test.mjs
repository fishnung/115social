import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { stripTypeScriptTypes } from "node:module";
import { challenge, concepts, names, stations, warmups } from "../app/unit4/content.ts";
import { checkCount, learningResults, passingScore } from "../app/unit4/results.ts";
import * as grade6 from "../app/grade6/unit4/content.ts";
import { createRound, explorationResult, getRoundResults, meetsPassingScore, stationResult } from "../app/grade6/unit4/assessment.ts";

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
  assert.equal(spec.post_assessment.passing_score, passingScore);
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

test("五年級課後 16 題等值計分，修正後可跨越證書門檻，情境題不計分", () => {
  const checks = stations.flatMap(station => station.checks);
  assert.equal(challenge.length + checkCount, 16);
  const answer = (itemId, correct, stage = "post") => ({ itemId, correct, stage, type: "answer" });
  const items = [...challenge, ...checks];
  const answers = items.map((item, index) => answer(item.id, index < 12));
  const other = stations.flatMap(station => [answer(station.post.id, true), answer(station.pre.id, true)]);
  const below = learningResults([...answers, ...other, answer(items[12].id, true, "pre")], "post");
  assert.equal(below.score, 75);
  assert.equal(below.passed, false);
  const passed = learningResults([...answers, ...other, answer(items[12].id, true)], "post");
  assert.equal(passed.score, 81.25);
  assert.equal(passed.passed, true);
  assert.deepEqual(passed.stations.map(station => [station.correct, station.total]), [[6, 6], [4, 5], [3, 6]]);
  assert.equal(learningResults(items.map(item => answer(item.id, true)), "post").score, 100);
});

test("五年級課前雷達圖彙整三站整理的首次提交與歷次修正", () => {
  const answers = [...stations.flatMap(station => station.tools), ...names].map(({ id }) =>
    ({ itemId: id, correct: id !== names[0].id, stage: "pre", type: "answer" }));
  assert.deepEqual(learningResults(answers, "pre").stations.map(station => [station.correct, station.total]), [[2, 2], [4, 5], [2, 2]]);
  const correction = { ...answers.find(item => item.itemId === names[0].id), correct: true };
  const other = [{ ...correction, stage: "post" }, { ...correction, type: "hint" }, { ...correction, itemId: warmups[0].id }];
  const result = learningResults([...answers, correction, ...other], "pre");
  assert.deepEqual(result.stations.map(station => [station.correct, station.total]), [[2, 2], [5, 6], [2, 2]]);
  assert.ok(learningResults([], "pre").stations.every(station => station.total === 0));
});

function scriptMock(script = code) {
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
  vm.runInContext(script, context);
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

test("六年級十二題洗牌重答保留題目代碼、各輪答案與分數", () => {
  const { core, scenario } = grade6;
  const questions = [...core, ...scenario];
  const first = createRound(1, core, scenario);
  const retry = createRound(2, core, scenario, first);
  assert.notDeepEqual(retry.core, first.core);
  assert.notDeepEqual(retry.scenario, first.scenario);
  assert.deepEqual([...retry.core].sort(), [...first.core].sort());
  assert.deepEqual([...retry.scenario].sort(), [...first.scenario].sort());
  for (const question of questions) {
    assert.notDeepEqual(retry.options[question.id], first.options[question.id]);
    assert.deepEqual([...retry.options[question.id]].sort(), [0, 1, 2]);
  }
  assert.deepEqual(retry.values, {});
  const answers = (round, limit) => questions.map((question, index) => event({
    stage: "post", taskId: index < core.length ? "core" : "scenario", itemId: question.id, type: "answer",
    attempt: round, correct: index < limit, result: String(index),
  }));
  const initial = answers(1, 5);
  const correction = answers(2, 10);
  const { results, firstAnswers } = getRoundResults([...initial, ...correction, ...answers(3, 11).slice(0, 8)], questions);
  assert.deepEqual(results.map(round => [round.number, round.points]), [[1, 5], [2, 10]]);
  assert.equal(firstAnswers.get(core[0].id).id, initial[0].id);
  assert.equal(results[1].answers.get(core[0].id).id, correction[0].id);
});

test("六年級任一完整輪達 80 分即可領證，四站成果彙整所有已完成輪次", () => {
  const questions = [...grade6.core, ...grade6.scenario];
  const answers = (attempt, missed) => questions.map(question => event({
    stage: "post", taskId: question.id.startsWith("K") ? "core" : "scenario", itemId: question.id, type: "answer",
    attempt, correct: !missed.includes(question.id),
  }));
  const first = answers(1, ["K1", "K2", "S1"]);
  const second = answers(2, ["K3", "K4"]);
  const third = answers(3, ["K5", "K6", "S3"]);
  assert.equal(meetsPassingScore(4, 5), true);
  assert.equal(getRoundResults([...first, ...second.slice(0, 9)], questions).firstPassingRound, undefined);
  const report = getRoundResults([...first, ...second, ...third, ...answers(4, []).slice(0, 11)], questions);
  assert.equal(report.firstPassingRound.number, 2);
  assert.equal(report.bestPoints, 10);
  assert.equal(report.results.at(-1).points, 9);
  assert.deepEqual(grade6.stations.map(station => stationResult(report.results, questions, station.id)),
    [{ points: 6, total: 9 }, { points: 7, total: 9 }, { points: 6, total: 9 }, { points: 9, total: 9 }]);
});

test("原共用指令碼仍接受舊測試版的六年級紀錄", () => {
  const { context, sheets } = scriptMock();
  const events = [
    event({ type: "answer", itemId: "L1", result: "1", attempt: 1, correct: true, hintUsed: false }),
    event({ unitId: "G6U4", studentKey: "601-99", stage: "post", taskId: "rules", conceptId: "norms",
      type: "answer", itemId: "R1", result: "0", attempt: 1, correct: false, hintUsed: false }),
  ];
  context.persist_({ version: 1, events });
  const stored = sheets.get("U4_作答紀錄").rows.slice(1);
  assert.deepEqual(stored.map(row => row.slice(2, 4)), [["G5U4", "501-99"], ["G6U4", "601-99"]]);
});

test("六年級課前各站包含首次、修正與舊工具的已提交紀錄", () => {
  const [norms, duties, government] = grade6.stations;
  const answer = (station, itemId, attempt, correct, fields) => event({
    taskId: station.id, itemId, type: "answer", attempt, correct, ...fields,
  });
  const evidence = [
    answer(norms, "norms-venn", 1, false), answer(norms, "norms-venn", 2, true),
    answer(duties, "rights-venn", 1, false), answer(duties, "rights-venn", 2, false), answer(duties, "rights-venn", 3, true),
    answer(duties, "service-flow", 1, true), answer(duties, "rights-venn", 4, true, { stage: "post" }),
    answer(duties, "rights-venn", 5, true, { type: "hint" }),
  ];
  assert.deepEqual(explorationResult(evidence, norms), { points: 1, total: 2 });
  assert.deepEqual(explorationResult(evidence, duties), { points: 2, total: 4 });
  assert.deepEqual(explorationResult(evidence, government), { points: 0, total: 0 });
});

test("六年級四站、十二題與專用接收程式一致", () => {
  const script = readFileSync(new URL("../google-apps-script/grade6-unit4/Code.gs", import.meta.url), "utf8");
  const { context, sheets } = scriptMock(script);
  const entry = (fields) => event({ unitId: "G6U4", studentKey: "601-99", stage: "pre", ...fields });
  const answer = (fields) => entry({ type: "answer", result: "0", attempt: 1, correct: false, hintUsed: false, ...fields });
  assert.equal(grade6.core.length, 8);
  assert.equal(grade6.scenario.length, 4);
  assert.deepEqual(grade6.stations.map(s => s.tools.length), [1, 1, 1, 1]);
  const questions = [...grade6.core, ...grade6.scenario];
  assert.equal(new Set(questions.map(q => q.id)).size, 12);
  const events = grade6.stations.flatMap(station => {
    assert.equal(station.cards.length, 3);
    assert.ok(station.cards.every(card => card.prompt && card.reference));
    assert.equal(grade6.core.filter(q => q.concept === station.id).length, 2);
    assert.equal(grade6.scenario.filter(q => q.concept === station.id).length, 1);
    return station.tools.map(tool => {
      const assigned = tool.words.filter(word => word.target);
      assert.ok(assigned.every(word => tool.slots.some(slot => slot.id === word.target)));
      assert.ok(tool.words.every(word => station.cards.some(card => card.id === word.source)));
      return answer({ taskId: station.id, conceptId: station.id, itemId: tool.id, correct: true,
        result: JSON.stringify(Object.fromEntries(assigned.map(word => [word.id, word.target]))) });
    });
  });
  const duties = grade6.stations[1];
  assert.deepEqual(duties.tools[0].words.map(({ id, target }) => [id, target]).sort(),
    [["d1", "left"], ["d2", "left"], ["d3", "right"], ["d4", "right"], ["d5", "middle"]]);
  assert.equal(grade6.streetlightCase.id, duties.cards[2].id);
  events.push(...questions.map(q => {
    assert.equal(new Set(q.options).size, 3);
    assert.ok(q.options[q.answer]);
    assert.ok(q.misconceptions.every((text, index) => Boolean(text) === (index !== q.answer)));
    assert.ok(grade6.stations.find(station => station.id === q.concept).cards.some(card => card.id === q.card));
    return answer({ stage: "post", taskId: q.id.startsWith("K") ? "core" : "scenario", itemId: q.id, conceptId: q.concept });
  }));
  events.push(answer({ stage: "post", taskId: "core", itemId: "K1", conceptId: "norms",
    result: "1", attempt: 2, correct: true, hintUsed: true }));
  for (const batch of [events, [
    entry({ type: "resource_open", taskId: "norms", itemId: "law", conceptId: "norms" }),
    entry({ type: "hint", taskId: "norms", itemId: "ref-law", result: "law", conceptId: "norms" }),
    entry({ type: "hint", taskId: "norms", itemId: "norms-venn.n3.2", result: "law", conceptId: "norms" }),
    entry({ type: "hint", stage: "post", taskId: "core", itemId: "K1", result: "law", conceptId: "norms" }),
    entry({ type: "task_complete", taskId: "norms", conceptId: "norms" }),
    entry({ type: "resource_revisit", taskId: "duties", itemId: "services", conceptId: "duties" }),
    entry({ type: "hint", taskId: "duties", itemId: "ref-services", result: "services", conceptId: "duties" }),
    answer({ taskId: "duties", itemId: "service-flow", conceptId: "duties", correct: true,
      result: JSON.stringify({ tax: "duty", fund: "fund", work: "service" }) }),
    entry({ type: "stage_complete", stage: "post", taskId: "unit", conceptId: undefined }),
  ]]) {
    for (let i = 0; i < 2; i++) assert.equal(context.persist_({ version: 1, events: batch }).length, batch.length);
  }
  const rows = sheets.get("G6U4_作答紀錄").rows.slice(1);
  assert.equal(rows.length, events.length + 1);
  assert.equal(rows.filter(row => row[9] === "service-flow").length, 1);
  assert.ok(rows.every(row => row[2] === "G6U4" && row[3] === "601-99"));
  assert.deepEqual(rows.filter(row => row[9] === "K1").map(row => row.slice(11, 15)),
    [["0", false, 1, false], ["1", true, 2, true]]);
  assert.throws(() => context.validate_({ ...events[0], studentKey: "501-99" }), /事件欄位錯誤/);
  assert.throws(() => context.validate_({ ...events[0], stage: "post" }), /題目或操作代碼錯誤/);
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
      getItem: (key) => local.get(key), setItem: (key, value) => local.set(key, value), removeItem: (key) => local.delete(key) },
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
  repository.saveEvents("501-99", "post", [{ type: "resource_open", taskId: "land", itemId: "profile" }]);
  repository.saveEvents("501-98", "pre", [{ type: "resource_open", taskId: "land", itemId: "profile" }]);
  const drafts = ["501-99:pre:review-open", "501-99:post:challenge", "501-99preL-map", "501-99post:clue:land"];
  for (const draft of drafts) local.set(`115social:G5U4:draft:${draft}`, "true");
  local.set("115social:G5U4:draft:501-98preL-map", "true");
  vm.runInContext("clearLocalTestRecords()", context);
  assert.equal(repository.readEvents("501-99").length, 0);
  assert.equal(repository.pendingEvents("501-99").length, 0);
  assert.equal(repository.readEvents("501-98").length, 1);
  assert.equal(preview.readEvents("601-99").length, 1);
  for (const draft of drafts) assert.equal(local.has(`115social:G5U4:draft:${draft}`), false);
  assert.equal(local.has("115social:G5U4:draft:501-98preL-map"), true);
  assert.equal(local.has(`115social:G5U4:receipt:${posts[0][0]}`), false);
});
