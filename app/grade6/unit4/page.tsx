"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent, RefObject } from "react";
import { ConceptTool } from "./activities";
import { concepts, core, scenario, stations } from "./content";
import type { Card, Question, Station } from "./content";
import { CardGraphic, OpeningGraphic, ScenarioEvidence } from "./visuals";
import { flushEvents, pendingEvents, readDraft, readEvents, saveDraft, saveEvents, syncConfigured, unitStorageEvent } from "./records";
import type { EventInput, LearningEvent, Mode } from "./records";
import "../../unit4/unit4.css";
import "./civics.css";

const modeName = { pre: "課前自主探索", post: "課後概念挑戰" };

type WorkProps = {
  studentKey: string; mode: Mode; events: LearningEvent[];
  commit: (inputs: EventInput[]) => boolean;
};

export default function Grade6Unit4() {
  const [mode, setMode] = useState<Mode | null>(null);
  const [seat, setSeat] = useState("");
  const [studentKey, setStudentKey] = useState("");
  const [events, setEvents] = useState<LearningEvent[]>([]);
  const [pending, setPending] = useState(0);
  const [online, setOnline] = useState(true);
  const [syncError, setSyncError] = useState(false);
  const [error, setError] = useState("");
  const working = useRef<HTMLDivElement>(null);
  const entry = useRef<HTMLElement>(null);

  useEffect(() => {
    const refresh = () => {
      setOnline(navigator.onLine);
      if (!studentKey) return;
      setEvents(readEvents(studentKey));
      setPending(pendingEvents(studentKey).length);
    };
    const retry = () => {
      refresh();
      if (syncConfigured && navigator.onLine) void flushEvents().then(() => setSyncError(false)).catch(() => setSyncError(true));
    };
    refresh();
    retry();
    window.addEventListener(unitStorageEvent, retry);
    window.addEventListener("storage", refresh);
    window.addEventListener("online", retry);
    window.addEventListener("offline", refresh);
    const timer = window.setInterval(retry, 35_000);
    return () => {
      window.removeEventListener(unitStorageEvent, retry);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("online", retry);
      window.removeEventListener("offline", refresh);
      window.clearInterval(timer);
    };
  }, [studentKey]);

  function enter(event: FormEvent) {
    event.preventDefault();
    const value = seat.trim();
    if (!/^\d{1,2}$/.test(value) || Number(value) === 0) { setError("請輸入 1 到 99 的座號。"); return; }
    try {
      const key = "601-" + value.padStart(2, "0");
      setEvents(readEvents(key));
      setPending(pendingEvents(key).length);
      setStudentKey(key);
      setError("");
      requestAnimationFrame(() => working.current?.focus());
    } catch { setError("這個瀏覽器無法讀取學習紀錄，請檢查網站儲存設定。"); }
  }

  function commit(inputs: EventInput[]) {
    if (!mode || !studentKey) return false;
    try {
      const saved = readEvents(studentKey).filter(event => event.stage === mode);
      const fresh = inputs.filter(input => !saved.some(event => event.type === input.type &&
        event.taskId === input.taskId && event.itemId === input.itemId &&
        (input.type === "answer" ? event.attempt === input.attempt :
          input.type !== "resource_open" && input.type !== "resource_revisit")));
      saveEvents(studentKey, mode, fresh);
      if (!fresh.length) setEvents(readEvents(studentKey));
      setError("");
      return true;
    } catch {
      setError("瀏覽器無法保存這次操作，請確認網站儲存設定後再試。");
      return false;
    }
  }

  return <main className="u4 g6u4">
    <header className="u4-hero">
      <div className="u4-wrap u4-hero-inner">
        <div>
          <p className="u4-kicker">115 社會自主學習網 · 六年級第四單元</p>
          <h1>生活中的<br />規範與運作</h1>
          <p>從校門口到社區議題，找出規範如何保護權益，以及我們怎麼參與公共生活。</p>
          <a className="u4-button u4-gold" href="#u4-entry">開始學習</a>
        </div>
        <img className="u4-picture" src={(process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/grade6/unit4/civic-life.jpg"}
          alt="學生在校門口觀察行人穿越道，社區居民一起討論公共問題" width="1200" height="800" fetchPriority="high" />
      </div>
    </header>

    <section className="u4-wrap u4-entry" ref={entry} id="u4-entry" aria-labelledby="u4-entry-title">
      <h2 id="u4-entry-title">選擇學習模式</h2>
      {!syncConfigured && <p className="g6u4-preview">獨立測試版 · 作答紀錄保存在目前的瀏覽器。</p>}
      {!studentKey ? <>
        <div className="u4-modes">
          <button type="button" className="u4-mode" aria-pressed={mode === "pre"} onClick={() => setMode("pre")}>
            <b>{modeName.pre}</b><span>讀資料、動手整理，完成四站探索。</span>
          </button>
          <button type="button" className="u4-mode" aria-pressed={mode === "post"} onClick={() => setMode("post")}>
            <b>{modeName.post}</b><span>先完成八題與情境題組，再回看資料並修正。</span>
          </button>
        </div>
        {mode && <form className="u4-seat" onSubmit={enter}>
          <label htmlFor="u4-seat-number">六年一班座號</label>
          <input id="u4-seat-number" inputMode="numeric" autoComplete="off" maxLength={2} value={seat}
            onChange={(event) => setSeat(event.target.value)} placeholder="例如 08" required />
          <button className="u4-button" type="submit">進入{modeName[mode]}</button>
        </form>}
      </> : <div className="u4-identity">
        <b>六年一班 · {studentKey.slice(-2)} 號</b><span>{mode && modeName[mode]}</span>
        <span role="status">{!syncConfigured ? "進度保存在這個瀏覽器" : !online ? "離線，紀錄已留在本機" :
          syncError ? "等待試算表確認，稍後重試" : pending ? `等候同步 ${pending} 筆` :
          events.length ? "試算表同步完成" : "尚無學習紀錄可同步"}</span>
        <button type="button" className="u4-button u4-secondary" onClick={() => {
          setStudentKey(""); setMode(null); setSeat(""); setError("");
          requestAnimationFrame(() => entry.current?.scrollIntoView({ block: "start" }));
        }}>切換模式或座號</button>
      </div>}
      <p className="u4-note">課前、課後請使用同一座號。進度可在原瀏覽器接續。{syncConfigured && "座號和學習紀錄會備份到老師的試算表。"}</p>
    </section>
    {error && <p className="u4-wrap u4-hint" role="alert">{error}</p>}
    {mode && studentKey && <div className="u4-wrap u4-work" ref={working} tabIndex={-1}>
      <LearningFlow key={studentKey + mode} mode={mode} studentKey={studentKey} events={events.filter(event => event.stage === mode)} commit={commit} />
    </div>}
    <footer className="u4-footer">
      <div className="u4-wrap">115 社會自主學習網 · 生活中的規範與運作</div>
    </footer>
  </main>;
}

function useHeadingFocus() {
  const heading = useRef<HTMLHeadingElement>(null);
  function focus() {
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start" });
    });
  }
  return { heading, focus };
}

function LearningFlow(props: WorkProps) {
  return props.mode === "pre" ? <Exploration {...props} /> : <Challenge {...props} />;
}

function CardReader({ station, active, highlight, onOpen, events, commit, heading }: {
  station: Station; active?: Card; highlight?: string; onOpen: (cardId: string) => void;
  events: LearningEvent[]; commit: WorkProps["commit"]; heading?: RefObject<HTMLHeadingElement | null>;
}) {
  const headingId = useId();
  return <>
    <div className="u4-clue-list" aria-label="本站資料卡">
      {station.cards.map(card => <button key={card.id} type="button" aria-pressed={active?.id === card.id}
        className={highlight === card.id ? "u4-highlight" : ""} onClick={() => onOpen(card.id)}>
        {card.title}{highlight === card.id && <small> · 相關線索</small>}
      </button>)}
    </div>
    {active && <article key={active.id} className={"u4-evidence" + (highlight === active.id ? " u4-evidence-hint" : "")}
      aria-labelledby={headingId}>
      <div>
        <h3 id={headingId} ref={heading} tabIndex={-1}>{active.title}</h3>
        {active.copy.map(copy => <p key={copy}>{copy}</p>)}
      </div>
      <CardGraphic card={active} />
      <div className="civ-think">
        <p><b>閱讀時想一想</b> {active.prompt}</p>
        <details onToggle={event => {
          if (event.currentTarget.open && !events.some(e => e.type === "hint" && e.itemId === "ref-" + active.id)) {
            commit([{ type: "hint", taskId: station.id, conceptId: station.id, itemId: "ref-" + active.id, result: active.id }]);
          }
        }}>
          <summary>想不到嗎？點選參考回答</summary>
          <p>{active.reference}</p>
        </details>
      </div>
    </article>}
  </>;
}

function logCard(station: Station, id: string, events: LearningEvent[], commit: WorkProps["commit"]) {
  const views = events.filter(event => event.taskId === station.id && event.itemId === id &&
    (event.type === "resource_open" || event.type === "resource_revisit"));
  if (views.length < 2) commit([{ type: views.length ? "resource_revisit" : "resource_open",
    taskId: station.id, conceptId: station.id, itemId: id }]);
}

function Exploration({ studentKey, events, commit }: WorkProps) {
  const done = (station: Station) => events.some(event => event.type === "task_complete" && event.taskId === station.id);
  const next = stations.findIndex(station => !done(station));
  const completed = events.find(e => e.type === "stage_complete");
  const [index, setIndex] = useState(next < 0 ? stations.length - 1 : next);
  const [review, setReview] = useState(Boolean(completed));
  const [selected, setSelected] = useState("");
  const [highlight, setHighlight] = useState("");
  const [nearTool, setNearTool] = useState(false);
  const page = useHeadingFocus();
  const cardFocus = useHeadingFocus();
  const station = stations[index];
  const attempts = (id: string) => events.filter(e => e.type === "answer" && e.itemId === id);
  const ready = station.tools.every(tool => attempts(tool.id).length);
  const active = station.cards.find(card => card.id === selected);

  function selectStation(nextIndex: number) {
    setSelected("");
    setHighlight("");
    setNearTool(false);
    setReview(false);
    setIndex(nextIndex);
    page.focus();
  }

  function openCard(id: string, fromHint = false) {
    if (id !== selected || fromHint) logCard(station, id, events, commit);
    setSelected(id);
    setHighlight(fromHint ? id : "");
    if (fromHint) setNearTool(true);
    cardFocus.focus();
  }

  function advance() {
    const inputs: EventInput[] = [];
    if (!done(station)) inputs.push({ type: "task_complete", taskId: station.id, conceptId: station.id });
    const remaining = stations.findIndex(item => item !== station && !done(item));
    if (remaining < 0 && !completed) inputs.push({ type: "stage_complete", taskId: "unit" });
    if (inputs.length && !commit(inputs)) return;
    if (remaining >= 0) selectStation(remaining);
    else {
      setReview(true);
      page.focus();
    }
  }

  return <>
    <nav className="u4-route civ-route" aria-label="四站探索進度">
      {stations.map((item, i) => <button key={item.id} type="button" disabled={!done(item) && i !== next}
        aria-current={!review && i === index ? "step" : undefined} onClick={() => selectStation(i)}>
        <small>第 {i + 1} 站</small><b>{item.title}</b>{done(item) && <small>已完成</small>}
      </button>)}
    </nav>
    {review && completed ? <section className="u4-panel" aria-labelledby="civ-pre-review">
      <h2 id="civ-pre-review" ref={page.heading} tabIndex={-1}>我的課前學習回顧</h2>
      <p>你已完成四站探索。</p>
      <p>查閱 {new Set(events.filter(event => event.type === "resource_open").map(event => event.itemId)).size} 張資料卡。</p>
      <ul className="civ-overview">
        {stations.map(item => <li key={item.id}><b>{item.title}</b><span>
          {item.tools.every(tool => attempts(tool.id).at(-1)?.correct)
            ? "最近一次整理正確" : "已提交整理，可再回看資料"}
        </span></li>)}
      </ul>
      <Certificate studentKey={studentKey} completion={completed} mode="pre"
        summary={`已完成四站，${stations.filter(item => item.tools.every(tool => attempts(tool.id).at(-1)?.correct)).length} 站整理正確`} />
    </section> : <section key={station.id} className="u4-panel civ-station" aria-labelledby="civ-station-title">
      <h2 ref={page.heading} id="civ-station-title" tabIndex={-1}>{station.title}</h2>
      <p className="u4-question">{station.question}</p>
      {station.situation && <div className="civ-open">
        <div><p>{station.situation}</p>{station.prompt && <p><b>{station.prompt}</b></p>}</div>
        <OpeningGraphic kind={station.id} />
      </div>}
      <div className="civ-workbench">
        <aside className="civ-reading" aria-label="閱讀資料">
          <h3>閱讀資料</h3>
          <CardReader station={station} active={active} highlight={highlight} heading={nearTool ? undefined : cardFocus.heading}
            onOpen={id => openCard(id)} events={events} commit={commit} />
        </aside>
        <div className="civ-work-tools">
          <details className="civ-near-tool" open={nearTool} onToggle={event => setNearTool(event.currentTarget.open)}>
            <summary>就在這裡回看本站資料</summary>
            {nearTool && <CardReader station={station} active={active} highlight={highlight} heading={cardFocus.heading}
              onOpen={id => openCard(id)} events={events} commit={commit} />}
          </details>
          {station.tools.map(tool => <ConceptTool key={tool.id} tool={tool} recordKey={studentKey + ":pre:" + tool.id}
            attempts={attempts(tool.id)} cardTitle={id => station.cards.find(card => card.id === id)?.title}
            openCard={id => openCard(id, true)}
            onHint={(word, level, source) => {
              const itemId = tool.id + "." + word + "." + level;
              if (!events.some(e => e.type === "hint" && e.itemId === itemId)) {
                commit([{ type: "hint", taskId: station.id, conceptId: station.id, itemId, result: source }]);
              }
            }}
            onSubmit={(placements, correct) => commit([{ type: "answer", taskId: station.id, conceptId: station.id,
              itemId: tool.id, result: JSON.stringify(placements), attempt: attempts(tool.id).length + 1, correct,
              hintUsed: events.some(e => e.type === "hint" && e.itemId?.startsWith(tool.id + ".")) }])} />)}
        </div>
      </div>
      {ready && <div className="civ-takeaway">
        <h3>這一站的概念整理</h3><p>{station.takeaway}</p>
        {station.extra && <details><summary>{station.extra.title}</summary><p>{station.extra.text}</p></details>}
        <button type="button" className="u4-button" onClick={advance}>{completed ? "返回課前回顧" : "繼續學習"}</button>
      </div>}
    </section>}
  </>;
}

function QuestionOptions({ question, prefix, value, setValue }: {
  question: Question; prefix: string; value?: number; setValue: (value: number) => void;
}) {
  return <div className="u4-options">{question.options.map((option, index) => <label key={option}
    className={value === index ? "u4-selected" : ""}>
    <input type="radio" name={prefix + question.id} checked={value === index} onChange={() => setValue(index)} />
    <b aria-hidden="true">{"ABC"[index]}.</b> {option}
  </label>)}</div>;
}

function FirstSubmission({ title, items, evidence, studentKey, onSubmit }: {
  title: string; items: Question[]; evidence?: boolean; studentKey: string;
  onSubmit: (values: Record<string, number>) => void;
}) {
  const key = studentKey + ":post:" + items[0].id;
  const [values, setValues] = useState(() => readDraft<Record<string, number>>(key, {}));
  const count = items.filter(q => Number.isInteger(values[q.id])).length;
  return <form className="u4-panel" aria-labelledby="civ-assessment-title" onSubmit={event => {
    event.preventDefault();
    if (count === items.length) onSubmit(values);
  }}>
    <h2 id="civ-assessment-title">{title}</h2>
    {evidence ? <ScenarioEvidence /> : <p>請先獨立完成八題。兩部分都送出後可查看回饋、回看資料與修正。</p>}
    <div className="u4-choice-grid">
      {items.map((question, index) => <fieldset className="u4-choice" key={question.id}>
        <legend>{index + 1}. {question.text}</legend>
        <QuestionOptions question={question} prefix="first-" value={values[question.id]} setValue={value => {
          const next = { ...values, [question.id]: value };
          setValues(next);
          saveDraft(key, next);
        }} />
      </fieldset>)}
    </div>
    <div className="u4-actions">
      <button type="submit" className="u4-button" disabled={count !== items.length}>送出{evidence ? "情境題組" : "核心檢核"}</button>
      <span role="status">已選 {count}／{items.length} 題</span>
    </div>
  </form>;
}

function RetryQuestion({ question, attempt, onRetry, onReview }: {
  question: Question; attempt: LearningEvent; onRetry: (value: number) => boolean; onReview: () => void;
}) {
  const [value, setValue] = useState<number>();
  return <fieldset className="u4-choice">
    <legend>{question.text}</legend>
    <p className={attempt.correct ? "u4-feedback u4-ok" : "u4-feedback"}>
      <b>{attempt.correct ? "這次判斷有根據" : "這一題可以再想一想"}</b>
      <br />{attempt.correct ? question.why : question.misconceptions[Number(attempt.result)]}
    </p>
    {!attempt.correct && <>
      <button className="u4-text-button" type="button" onClick={onReview}>回看相關資料</button>
      <QuestionOptions question={question} prefix="retry-" value={value} setValue={setValue} />
      <button className="u4-button" type="button" disabled={value === undefined || value === Number(attempt.result)}
        onClick={() => { if (value !== undefined && onRetry(value)) setValue(undefined); }}>送出修正</button>
    </>}
  </fieldset>;
}

function Challenge({ studentKey, events, commit }: WorkProps) {
  const attempts = (id: string) => events.filter(e => e.type === "answer" && e.itemId === id);
  const itemTask = (question: Question) => question.id.startsWith("K") ? "core" : "scenario";
  const coreDone = core.every(q => attempts(q.id).length);
  const scenarioDone = scenario.every(q => attempts(q.id).length);
  const completed = events.find(e => e.type === "stage_complete");
  const [resource, setResource] = useState<{ station: Station; id: string }>();
  const [fix, setFix] = useState<string>();
  const resourceFocus = useHeadingFocus();
  const reviewFocus = useHeadingFocus();

  function response(question: Question, value: number, hintUsed = false): EventInput {
    return { type: "answer", taskId: itemTask(question), itemId: question.id, conceptId: question.concept,
      attempt: attempts(question.id).length + 1, correct: value === question.answer, result: String(value), hintUsed };
  }
  function firstSubmit(items: Question[], values: Record<string, number>) {
    const fresh = items.filter(q => !attempts(q.id).length);
    if (fresh.length) commit(fresh.map(q => response(q, values[q.id])));
  }
  function openResource(station: Station, id: string, question?: Question) {
    setResource({ station, id });
    logCard(station, id, events, commit);
    if (question && !events.some(e => e.type === "hint" && e.itemId === question.id)) {
      commit([{ type: "hint", taskId: itemTask(question), conceptId: question.concept, itemId: question.id, result: id }]);
    }
    resourceFocus.focus();
  }
  if (!coreDone) return <FirstSubmission key="core" title="八題核心概念檢核" items={core}
    studentKey={studentKey} onSubmit={values => firstSubmit(core, values)} />;
  if (!scenarioDone) return <FirstSubmission key="scenario" title="讓學校附近的路更安全" items={scenario} evidence
    studentKey={studentKey} onSubmit={values => firstSubmit(scenario, values)} />;

  const summary = stations.map(station => {
    const entries = [...core, ...scenario].filter(q => q.concept === station.id)
      .map(q => ({ question: q, last: attempts(q.id).at(-1)! }));
    return { station, entries, passed: entries.filter(e => e.last.correct).length };
  });
  const total = summary.reduce((sum, item) => sum + item.passed, 0);

  return <>
    <section className="u4-panel" aria-labelledby="civ-repair">
      <h2 id="civ-repair">檢視理解與自主補救</h2>
      <p>首次作答已保存。你可以回看資料、修正判斷，再查看學習回顧。</p>
      {summary.map(({ station, entries, passed }) => <div className="civ-result" key={station.id}>
        <h3>{concepts[station.id]}</h3>
        <p><b>已掌握的理解</b> {passed}／{entries.length} 題判斷有根據。</p>
        <p><b>值得再回看的資料</b> {passed === entries.length && "這一站目前都已答對。"}</p>
        <div className="u4-clue-list">
          {[...new Set(entries.filter(entry => !entry.last.correct).map(entry => entry.question.card))].map(id =>
            <button type="button" key={id} onClick={() => openResource(station, id)}>{station.cards.find(card => card.id === id)?.title}</button>)}
        </div>
        <button className="u4-button u4-secondary" type="button" aria-expanded={fix === station.id}
          onClick={() => setFix(fix === station.id ? undefined : station.id)}>{fix === station.id ? "收起作答回饋" : "查看作答回饋與修正"}</button>
        {fix === station.id && <>
          <details className="civ-evidence-detail"><summary>回看情境與模擬資料</summary><ScenarioEvidence /></details>
          <div className="u4-choice-grid">
            {entries.map(({ question, last }) => <RetryQuestion key={question.id} question={question} attempt={last}
              onReview={() => openResource(station, question.card, question)} onRetry={value => commit([response(question, value,
                events.some(e => e.type === "hint" && e.itemId === question.id) ||
                events.some(e => (e.type === "resource_revisit" || e.type === "resource_open") && e.taskId === station.id))])} />)}
          </div>
        </>}
      </div>)}
      <details className="civ-evidence-detail"><summary>自主回看四站資料</summary>
        <div className="u4-clue-list">{stations.map(station => <button key={station.id} type="button"
          onClick={() => openResource(station, station.cards[0].id)}>{station.title}</button>)}</div>
      </details>
      {resource && <div className="civ-resource">
        <div className="u4-actions"><b>{resource.station.title}</b><button className="u4-button u4-secondary" type="button"
          onClick={() => setResource(undefined)}>收起資料</button></div>
        <CardReader station={resource.station} active={resource.station.cards.find(card => card.id === resource.id)}
          highlight={resource.id} events={events} commit={commit} heading={resourceFocus.heading}
          onOpen={id => openResource(resource.station, id)} />
      </div>}
      {!completed && <button className="u4-button" type="button" onClick={() => {
        if (commit([{ type: "stage_complete", taskId: "unit" }])) reviewFocus.focus();
      }}>查看課後學習回顧</button>}
    </section>
    {completed && <section className="u4-panel" aria-labelledby="civ-post-review">
      <h2 id="civ-post-review" tabIndex={-1} ref={reviewFocus.heading}>我的課後學習回顧</h2>
      <p>最近一次結果，共 {total}／12 題判斷有根據。</p>
      <ul className="civ-overview">{summary.map(({ station, passed, entries }) => <li key={station.id}>
        <b>{concepts[station.id]}</b><span>{passed === entries.length ? "目前已掌握" : "可再補強"} · {passed}／{entries.length}</span>
      </li>)}</ul>
      <Certificate studentKey={studentKey} completion={completed} mode="post" summary={`已提交 12 題，最近一次結果答對 ${total} 題`} />
    </section>}
  </>;
}

function Certificate({ studentKey, completion, mode, summary }: { studentKey: string; completion: LearningEvent; mode: Mode; summary: string }) {
  const [error, setError] = useState("");
  const [image, setImage] = useState<{ url: string; summary: string }>();
  const title = mode === "pre" ? "自主探索完成證書" : "概念挑戰完成證書";
  const date = new Intl.DateTimeFormat("zh-TW", { dateStyle: "long", timeZone: "Asia/Taipei" }).format(new Date(completion.at));
  const number = "G6U4-" + completion.id.slice(0, 8).toUpperCase();
  const imageUrl = image?.url;
  useEffect(() => () => { if (imageUrl) URL.revokeObjectURL(imageUrl); }, [imageUrl]);

  function prepareImage() {
    setError("");
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 1100;
    const ctx = canvas.getContext("2d");
    if (!ctx) { setError("目前無法產生圖片，請換用其他瀏覽器再試。"); return; }
    ctx.fillStyle = "#fffaf0";
    ctx.fillRect(0, 0, 1600, 1100);
    ctx.strokeStyle = "#115b51";
    ctx.lineWidth = 28;
    ctx.strokeRect(36, 36, 1528, 1028);
    ctx.strokeStyle = "#bf902d";
    ctx.lineWidth = 5;
    ctx.strokeRect(71, 71, 1458, 958);
    ctx.textAlign = "center";
    const line = (text: string, y: number, size: number) => {
      ctx.fillStyle = "#123f45";
      ctx.font = `700 ${size}px sans-serif`;
      ctx.fillText(text, 800, y, 1310);
    };
    line("115 社會自主學習網 · 六年級第四單元", 190, 39);
    line(title, 344, 77);
    line(studentKey, 497, 66);
    line("生活中的規範與運作", 618, 51);
    line(summary, 729, 36);
    line(date, 845, 32);
    line("證書編號 " + number, 915, 27);
    canvas.toBlob(blob => {
      if (!blob) { setError("圖片暫時無法產生，請再試一次。"); return; }
      setImage({ url: URL.createObjectURL(blob), summary });
    }, "image/png");
  }

  return <div className="u4-certificate">
    <h3>{title}</h3><p>〈生活中的規範與運作〉</p>
    <p>{studentKey} · {date}</p><p>{summary}</p>
    {image && image.summary === summary ? <>
      <img className="civ-certificate-image" src={image.url} alt={title + "預覽"} width="1600" height="1100" />
      <a className="u4-button u4-gold" href={image.url} download={title + "-" + studentKey + ".png"}>下載 PNG 圖片證書</a>
    </> : <button type="button" className="u4-button u4-gold" onClick={prepareImage}>產生 PNG 圖片證書</button>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
