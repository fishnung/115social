"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent, RefObject } from "react";
import { ConceptTool } from "./activities";
import { concepts, core, scenario, stations, streetlightCase } from "./content";
import type { Card, Question, Station } from "./content";
import { CardGraphic, OpeningGraphic, ScenarioEvidence, StreetlightGraphic } from "./visuals";
import { Certificate, type StationScore } from "./report";
import { createRound, getRoundResults, type Round } from "./assessment";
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

function CardReader({ station, cards = station.cards, active, highlight, onOpen, onClose, events, commit, heading }: {
  station: Station; active?: Card; highlight?: string; onOpen: (cardId: string) => void;
  onClose: () => void;
  events: LearningEvent[]; commit: WorkProps["commit"]; heading?: RefObject<HTMLHeadingElement | null>;
  cards?: Card[];
}) {
  const headingId = useId();
  return <>
    <div className="u4-clue-list" aria-label="本站資料卡">
      {cards.map(card => <button key={card.id} type="button" aria-expanded={active?.id === card.id}
        id={headingId + "-" + card.id} aria-controls={active?.id === card.id ? headingId + "-card" : undefined}
        className={highlight === card.id ? "u4-highlight" : ""} onClick={() => onOpen(card.id)}>
        {card.title}{highlight === card.id && <small> · 相關線索</small>}
      </button>)}
    </div>
    {active && <article key={active.id} className={"u4-evidence" + (highlight === active.id ? " u4-evidence-hint" : "")}
      id={headingId + "-card"} aria-labelledby={headingId}>
      <div>
        <h3 id={headingId} ref={heading} tabIndex={-1}>{active.title}</h3>
        <button className="u4-text-button" type="button" onClick={() => {
          onClose();
          document.getElementById(headingId + "-" + active.id)?.focus();
        }}>收起資料卡</button>
        {active.copy.map(copy => <p key={copy}>{copy}</p>)}
      </div>
      {active === streetlightCase ? <StreetlightGraphic /> : <CardGraphic card={active} />}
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
  return views.length >= 2 || commit([{ type: views.length ? "resource_revisit" : "resource_open",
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
  const streetlightKey = studentKey + ":pre:streetlight-read";
  const [streetlightRead, setStreetlightRead] = useState(() => readDraft(streetlightKey, false));
  const page = useHeadingFocus();
  const cardFocus = useHeadingFocus();
  const station = stations[index];
  const attempts = (id: string) => events.filter(e => e.type === "answer" && e.itemId === id);
  const correct = station.tools.every(tool => attempts(tool.id).at(-1)?.correct);
  const isDuties = station.id === "duties";
  const readingCards = isDuties ? station.cards.slice(0, 2).map(card => card.id === "rights"
    ? { ...card, reference: "因為這些是人民依法受到保障、能夠享有或主張的事。" } : card) : station.cards;
  const active = readingCards.find(card => card.id === selected);
  const toolsOpen = !isDuties || done(station) || Boolean(attempts("rights-venn").length) || readingCards.every(card =>
    events.some(event => event.taskId === station.id && event.itemId === card.id &&
      (event.type === "resource_open" || event.type === "resource_revisit")));
  const showStreetlight = isDuties && (correct || done(station));
  const ready = isDuties ? done(station) || (correct && streetlightRead) : station.tools.every(tool => attempts(tool.id).length);

  // Previously submitted service-flow attempts remain part of existing learning reports.
  const reviewScores = stations.map(item => {
    const toolIds = item.tools.map(tool => tool.id);
    if (item.id === "duties" && attempts("service-flow").length) toolIds.push("service-flow");
    return { label: concepts[item.id], points: toolIds.filter(id => attempts(id).at(-1)?.correct).length, total: toolIds.length };
  });

  function selectStation(nextIndex: number) {
    setSelected("");
    setHighlight("");
    setReview(false);
    setIndex(nextIndex);
    page.focus();
  }

  function openCard(id: string, fromHint = false) {
    if (id !== selected || fromHint) {
      const saved = logCard(station, id, events, commit);
      if (id === streetlightCase.id && isDuties && saved) {
        saveDraft(streetlightKey, true);
        setStreetlightRead(true);
      }
    }
    setSelected(id);
    setHighlight(fromHint ? id : "");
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
        {stations.map((item, i) => <li key={item.id}><b>{item.title}</b><span>
          {reviewScores[i].points === reviewScores[i].total
            ? "最近一次整理正確" : "已提交整理，可再回看資料"}
        </span></li>)}
      </ul>
      <Certificate studentKey={studentKey} completion={completed} mode="pre" scores={reviewScores}
        summary="課前整理｜各站最近一次答對的工具數" />
    </section> : <section key={station.id} className="u4-panel civ-station" aria-labelledby="civ-station-title">
      <h2 ref={page.heading} id="civ-station-title" tabIndex={-1}>{station.title}</h2>
      <p className="u4-question">{station.question}</p>
      {station.situation && <div className="civ-open">
        <div><p>{station.situation}</p>{station.prompt && <p><b>{station.prompt}</b></p>}</div>
        <OpeningGraphic kind={station.id} />
      </div>}
      <div className={"civ-workbench" + (isDuties ? " civ-duties-workbench" : "")}>
        <aside className="civ-reading" aria-label="閱讀資料">
          <h3>{isDuties ? "閱讀資料卡 1、2" : "閱讀資料"}</h3>
          <CardReader station={station} cards={readingCards} active={active} highlight={highlight} heading={cardFocus.heading}
            onOpen={id => openCard(id)} onClose={() => { setSelected(""); setHighlight(""); }} events={events} commit={commit} />
        </aside>
        <div className="civ-work-tools">
          {toolsOpen ? station.tools.map(tool => <ConceptTool key={tool.id} tool={tool} recordKey={studentKey + ":pre:" + tool.id}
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
              hintUsed: events.some(e => e.type === "hint" && e.itemId?.startsWith(tool.id + ".")) }])} />)
            : <p className="u4-note">先開啟前兩張資料卡，再用維恩圖整理。</p>}
        </div>
      </div>
      {showStreetlight && <section className="civ-reading civ-streetlight-reader" aria-labelledby="civ-streetlight-reading">
        {correct && <p className="u4-feedback u4-ok">接受國民教育同時具有權利與義務的性質。</p>}
        <h3 id="civ-streetlight-reading">閱讀資料卡 3</h3>
        <CardReader station={station} cards={[streetlightCase]} active={selected === streetlightCase.id ? streetlightCase : undefined}
          heading={cardFocus.heading} onOpen={id => openCard(id)} onClose={() => setSelected("")} events={events} commit={commit} />
      </section>}
      {ready && <div className="civ-takeaway">
        {correct && (!isDuties || streetlightRead) && <><h3>這一站的概念整理</h3><p>{station.takeaway}</p>
          {isDuties && <p><small>基本權利不是完成義務後才能換得的獎勵。</small></p>}
          {station.extra && <details><summary>{station.extra.title}</summary><p>{station.extra.text}</p></details>}</>}
        <button type="button" className="u4-button" onClick={advance}>{completed ? "返回課前回顧" : "繼續學習"}</button>
      </div>}
    </section>}
  </>;
}

const questions = [...core, ...scenario];
const questionsById = new Map(questions.map(question => [question.id, question]));

function AssessmentForm({ round, locked, save, submit }: {
  round: Round; locked: ReadonlyMap<string, LearningEvent> | undefined; save: (round: Round) => void;
  submit: (round: Round) => void;
}) {
  const count = questions.filter(q => Number.isInteger(round.values[q.id])).length;
  function renderQuestion(id: string, index: number) {
    const question = questionsById.get(id)!;
    return <fieldset className="u4-choice" key={id}>
      <legend>{index + 1}. {question.text}</legend>
      <div className="u4-options">{round.options[id].map((option, position) => <label key={option}
        className={round.values[id] === option ? "u4-selected" : ""}>
        <input type="radio" name={"round-" + round.number + "-" + id} checked={round.values[id] === option}
          disabled={locked?.has(id)} onChange={() => save({ ...round, values: { ...round.values, [id]: option } })} />
        <b aria-hidden="true">{"ABC"[position]}.</b> {question.options[option]}
      </label>)}</div>
    </fieldset>;
  }

  return <form onSubmit={event => {
    event.preventDefault();
    if (count === questions.length) submit(round);
  }}>
    <h3>八題核心概念檢核</h3>
    <div className="u4-choice-grid">{round.core.map(renderQuestion)}</div>
    <h3>跨站情境｜讓學校附近的路更安全</h3>
    <ScenarioEvidence />
    <div className="u4-choice-grid">{round.scenario.map((id, index) => renderQuestion(id, index + core.length))}</div>
    <div className="u4-actions">
      <button type="submit" className="u4-button" disabled={count !== questions.length}>送出 12 題答案</button>
      <span role="status">已選 {count}／{questions.length} 題</span>
    </div>
  </form>;
}

function Challenge({ studentKey, events, commit }: WorkProps) {
  const { results, lastRecorded, firstAnswers } = getRoundResults(events, questions);
  const latest = results.at(-1);
  const completed = events.find(event => event.type === "stage_complete");
  const draftKey = studentKey + ":post:assessment";
  const [draft, setDraft] = useState(() => readDraft<Round | null>(draftKey, null));
  const [resource, setResource] = useState<{ station: Station; id: string; highlight: boolean }>();
  const assessmentFocus = useHeadingFocus();
  const resourceFocus = useHeadingFocus();
  const round = draft && draft.number > (latest?.number ?? 0) ? draft : !latest
    ? { ...createRound(1, core, scenario), values: {
      ...readDraft<Record<string, number>>(studentKey + ":post:K1", {}),
      ...readDraft<Record<string, number>>(studentKey + ":post:S1", {}),
      ...Object.fromEntries([...(firstAnswers ?? [])].map(([id, event]) => [id, Number(event.result)])),
    } }
    : undefined;

  const scores: StationScore[] = latest ? stations.map(station => {
    const entries = questions.filter(question => question.concept === station.id);
    return { label: concepts[station.id], points: entries.filter(q => latest.answers.get(q.id)?.correct).length, total: entries.length };
  }) : [];
  const percent = (points: number) => Math.round(points * 100 / questions.length);

  function saveRound(next: Round) {
    setDraft(next);
    saveDraft(draftKey, next);
  }

  function submitRound(current: Round) {
    const inputs: EventInput[] = questions.filter(question => current.number !== 1 || !firstAnswers?.has(question.id)).map(question => {
      const value = current.values[question.id];
      return {
        type: "answer", taskId: question.id.startsWith("K") ? "core" : "scenario", itemId: question.id, conceptId: question.concept,
        attempt: current.number, correct: value === question.answer, result: String(value),
        hintUsed: events.some(event => (event.type === "resource_open" || event.type === "resource_revisit") &&
          event.taskId === question.concept && (!latest || event.at >= latest.date)),
      };
    });
    if (!completed) inputs.push({ type: "stage_complete", taskId: "unit" });
    if (!commit(inputs)) return;
    saveRound({ ...current, values: {} });
    assessmentFocus.focus();
  }

  function openResource(station: Station, id: string, question?: Question) {
    setResource({ station, id, highlight: Boolean(question) });
    logCard(station, id, events, commit);
    if (question) commit([{ type: "hint", taskId: question.id.startsWith("K") ? "core" : "scenario",
      conceptId: question.concept, itemId: question.id, result: id }]);
    resourceFocus.focus();
  }

  return <>
    <section className="u4-panel" id="civ-assessment" aria-labelledby="civ-assessment-title">
      <h2 id="civ-assessment-title" ref={assessmentFocus.heading} tabIndex={-1}>課後概念檢核</h2>
      {latest && <div className="civ-score" aria-live="polite">
        <div><strong>{percent(latest.points)}</strong><span>／100 分</span></div>
        <p>最近一次答對 {latest.points}／12 題 · 已完成 {results.length} 輪</p>
      </div>}
      {round ? <AssessmentForm key={round.number} round={round} locked={round.number === 1 ? firstAnswers : undefined}
        save={saveRound} submit={submitRound} /> : <>
        <p>答案已保存。可以先閱讀下方資料卡，再回來挑戰。</p>
        <button className="u4-button" type="button" onClick={() => {
          saveRound(createRound(lastRecorded + 1, core, scenario, draft ?? undefined));
          assessmentFocus.focus();
        }}>重新作答</button>
        <details className="civ-evidence-detail"><summary>查看每輪分數</summary>
          <ol>{results.map((result, index) => <li key={result.number}>第 {index + 1} 輪 · {percent(result.points)} 分（{result.points}／12）</li>)}</ol>
        </details>
      </>}
    </section>
    {latest && <>
      <section className="u4-panel" aria-labelledby="civ-repair">
        <h2 id="civ-repair">四站資料卡</h2>
        {stations.map(station => {
          const missed = questions.filter(q => q.concept === station.id && !latest.answers.get(q.id)?.correct);
          return <section className="civ-result" key={station.id} aria-label={station.title}>
            <h3>{station.title}</h3>
            {!round && missed.map(question => <p className="civ-missed" key={question.id}>
              {question.misconceptions[Number(latest.answers.get(question.id)?.result)]}{" "}
              <button type="button" className="u4-text-button" onClick={() => openResource(station, question.card, question)}>
                {station.cards.find(card => card.id === question.card)?.title}
              </button>
            </p>)}
            <CardReader station={station}
              active={resource?.station.id === station.id ? station.cards.find(card => card.id === resource.id) : undefined}
              highlight={resource?.station.id === station.id && resource.highlight ? resource.id : undefined}
              heading={resource?.station.id === station.id ? resourceFocus.heading : undefined}
              events={events} commit={commit} onOpen={id => openResource(station, id)} onClose={() => setResource(undefined)} />
          </section>;
        })}
        <a className="u4-button u4-secondary" href="#civ-assessment">回到概念檢核</a>
      </section>
      {completed && <section className="u4-panel" aria-labelledby="civ-post-review">
        <h2 id="civ-post-review">我的課後學習回顧</h2>
        <ul className="civ-overview">{scores.map(score => <li key={score.label}>
          <b>{score.label}</b><span>{score.points === score.total ? "目前已掌握" : "可再補強"} · {score.points}／{score.total}</span>
        </li>)}</ul>
        <Certificate studentKey={studentKey} completion={completed} mode="post" scores={scores}
          summary={`最近一輪 ${percent(latest.points)} 分（${latest.points}／12）｜共 ${results.length} 輪`} />
      </section>}
      {!completed && !round && <section className="u4-panel">
        <button type="button" className="u4-button" onClick={() => commit([{ type: "stage_complete", taskId: "unit" }])}>
          查看課後學習報告
        </button>
      </section>}
    </>}
  </>;
}
