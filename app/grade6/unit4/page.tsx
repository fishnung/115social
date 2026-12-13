"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, FormEvent, RefObject } from "react";
import { ConceptTool } from "./activities";
import { concepts, core, scenario, stations, streetlightCase } from "./content";
import type { Card, Question, Station } from "./content";
import { CardGraphic, OpeningGraphic, ScenarioEvidence, StreetlightGraphic } from "./visuals";
import { Certificate, type StationScore } from "./report";
import { createRound, getRoundResults, meetsPassingScore, passingScore, scorePercent, stationResult, type Round } from "./assessment";
import { flushEvents, pendingEvents, readDraft, readEvents, saveDraft, saveEvents, syncConfigured, unitStorageEvent } from "./records";
import type { EventInput, LearningEvent, Mode } from "./records";
import "../../unit4/unit4.css";
import "./civics.css";

const modeName = { pre: "課前自主探索", post: "課後概念挑戰" };
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const civicArt = `${basePath}/grade6/unit4/civic-life.jpg`;
const questions = [...core, ...scenario];
const questionsById = new Map(questions.map(question => [question.id, question]));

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
  const missions = useScrollTarget<HTMLElement>();
  const entry = useRef<HTMLElement>(null);
  const current = events.filter(event => event.stage === mode);
  const completion = current.find(event => event.type === "stage_complete");
  const assessment = mode === "post" ? getRoundResults(current, questions) : undefined;
  const completedStations = stations.filter(station => current.some(event => event.type === "task_complete" && event.taskId === station.id)).length;
  const progress = Math.floor(100 * (assessment
    ? (assessment.results.length ? 1 : (assessment.firstAnswers?.size ?? 0) / questions.length)
    : completedStations / stations.length));
  const reportReady = Boolean(completion && (mode === "pre" || assessment?.firstPassingRound));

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
      missions.go();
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

  return <main className="u4 g6u4" style={{ "--u4-landscape": `url(${civicArt})` } as CSSProperties}>
    <nav className="u4-topbar" aria-label="第四單元導覽">
      <div className="u4-wrap u4-topbar-inner">
        <div className="u4-tabs">
          <a href={`${basePath}/courses/`}>課程入口</a>
          {studentKey && <a href="#civ-missions">任務地圖</a>}
          {studentKey && reportReady && <a href={mode === "pre" ? "#civ-pre-finish" : "#civ-finish"}>結業站</a>}
        </div>
        {mode && studentKey && <div className="u4-progress" role="progressbar" aria-label={`${modeName[mode]}進度`}
          aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <span>探索進度</span><b>{progress}%</b>
          <span className="u4-progress-track" aria-hidden="true"><span style={{ width: `${progress}%` }} /></span>
        </div>}
      </div>
    </nav>
    <header className="u4-hero">
      <img className="u4-picture" src={civicArt}
        alt="學生在校門口觀察行人穿越道，社區居民一起討論公共問題" width="1200" height="800" fetchPriority="high" />
      <div className="u4-wrap u4-hero-inner">
        <p className="u4-kicker">115 社會自主學習網 · 六年級第四單元</p>
        <h1>生活中的<span>規範與運作</span></h1>
        <p>從校門口到社區議題，找出規範如何保護權益，以及我們怎麼參與公共生活。</p>
        <a className="u4-button u4-gold" href={studentKey ? "#civ-missions" : "#u4-entry"}>
          {studentKey ? "前往任務地圖" : "開始學習"}<span aria-hidden="true">↓</span>
        </a>
      </div>
    </header>

    <section className="u4-wrap u4-entry" ref={entry} id="u4-entry" aria-labelledby="u4-entry-title" tabIndex={-1}>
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
    {mode && studentKey && <div className="u4-wrap u4-work" key={studentKey + mode}>
      {assessment ? <Challenge studentKey={studentKey} mode={mode} events={current} commit={commit} assessment={assessment} mapRef={missions.target} />
        : <Exploration studentKey={studentKey} mode={mode} events={current} commit={commit} mapRef={missions.target} />}
    </div>}
    <footer className="u4-footer">
      <div className="u4-wrap">115 社會自主學習網 · 生活中的規範與運作</div>
    </footer>
  </main>;
}

function useScrollTarget<T extends HTMLElement>() {
  const target = useRef<T>(null);
  function go(moveFocus = true) {
    requestAnimationFrame(() => {
      if (moveFocus) target.current?.focus({ preventScroll: true });
      target.current?.scrollIntoView({ block: "start" });
    });
  }
  return { target, go };
}

type MapRef = RefObject<HTMLElement | null>;
type Mission = { available: boolean; status: string; current?: boolean };

function MissionMap({ mode, mapRef, missions, visit, firstRoundDone }: {
  mode: Mode; mapRef: MapRef; missions: Mission[]; visit: (index: number) => void; firstRoundDone?: boolean;
}) {
  return <section className="u4-panel u4-missions civ-missions" id="civ-missions" ref={mapRef} tabIndex={-1} aria-labelledby="civ-missions-title">
    <div className="u4-missions-heading">
      <div><p className="u4-kicker">{modeName[mode]}</p><h2 id="civ-missions-title">任務地圖</h2></div>
      {mode === "post" && <a className="u4-checkpoint-link" href="#civ-assessment">
        <span>{firstRoundDone ? "查看結果或再次挑戰" : "先從這裡開始"}</span><b>課後概念檢核 <span aria-hidden="true">↓</span></b>
      </a>}
    </div>
    <nav className="u4-route civ-route" aria-label="四站探索進度">
      {stations.map((station, index) => {
        const mission = missions[index];
        return <button key={station.id} type="button" data-civic={station.id} disabled={!mission.available}
          aria-current={mission.current ? "step" : undefined} onClick={() => visit(index)}>
          <span className="u4-route-art" aria-hidden="true" />
          <span className="u4-route-copy"><span>第 {index + 1} 站</span><b>{station.title}</b><small>{mission.status}</small></span>
        </button>;
      })}
    </nav>
  </section>;
}

function CardReader({ station, cards = station.cards, active, highlight, onOpen, onClose, events, commit, options }: {
  station: Station; active?: Card; highlight?: string; onOpen: (cardId: string) => void;
  onClose: () => void;
  events: LearningEvent[]; commit: WorkProps["commit"]; options?: RefObject<HTMLDivElement | null>;
  cards?: Card[];
}) {
  const headingId = useId();
  return <>
    <div className="u4-clue-list civ-card-options" ref={options} role="group" aria-label="本站資料卡" tabIndex={-1}>
      {cards.map(card => <button key={card.id} type="button" aria-expanded={active?.id === card.id}
        id={headingId + "-" + card.id} aria-controls={active?.id === card.id ? headingId + "-card" : undefined}
        className={highlight === card.id ? "u4-highlight" : ""} onClick={() => onOpen(card.id)}>
        {card.title}{highlight === card.id && <small> · 相關線索</small>}
      </button>)}
    </div>
    {active && <article key={active.id} className={"u4-evidence" + (highlight === active.id ? " u4-evidence-hint" : "")}
      id={headingId + "-card"} aria-labelledby={headingId}>
      <div>
        <h3 id={headingId}>{active.title}</h3>
        <button className="u4-text-button" type="button" onClick={() => {
          onClose();
          document.getElementById(headingId + "-" + active.id)?.focus({ preventScroll: true });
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

function Exploration({ mode, studentKey, events, commit, mapRef }: WorkProps & { mapRef: MapRef }) {
  const done = (station: Station) => events.some(event => event.type === "task_complete" && event.taskId === station.id);
  const next = stations.findIndex(station => !done(station));
  const completed = events.find(e => e.type === "stage_complete");
  const [index, setIndex] = useState(next < 0 ? stations.length - 1 : next);
  const [review, setReview] = useState(Boolean(completed));
  const [selected, setSelected] = useState("");
  const [highlight, setHighlight] = useState("");
  const streetlightKey = studentKey + ":pre:streetlight-read";
  const [streetlightRead, setStreetlightRead] = useState(() => readDraft(streetlightKey, false));
  const page = useScrollTarget<HTMLElement>();
  const reviewPage = useScrollTarget<HTMLElement>();
  const cardOptions = useScrollTarget<HTMLDivElement>();
  const streetlightOptions = useScrollTarget<HTMLDivElement>();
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
    page.go();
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
    const target = isDuties && id === streetlightCase.id ? streetlightOptions : cardOptions;
    target.go(fromHint);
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
      reviewPage.go();
    }
  }

  return <>
    <MissionMap mode={mode} mapRef={mapRef} visit={selectStation} missions={stations.map((item, i) => ({
      available: done(item) || i === next, current: !review && i === index,
      status: done(item) ? "已完成" : i === next ? "可探索" : "待解鎖",
    }))} />
    {!(review && completed) && <section key={station.id} className="u4-panel civ-station" aria-labelledby="civ-station-title">
      <header ref={page.target} className="u4-station-header civ-banner" data-civic={station.id} tabIndex={-1}>
        <h2 id="civ-station-title">{station.title}</h2>
        <p className="u4-question">{station.question}</p>
      </header>
      {station.situation && <div className="civ-open">
        <div><p>{station.situation}</p>{station.prompt && <p><b>{station.prompt}</b></p>}</div>
        <OpeningGraphic kind={station.id} />
      </div>}
      <div className={"civ-workbench" + (isDuties ? " civ-duties-workbench" : "")}>
        <aside className="civ-reading" aria-label="閱讀資料">
          <h3>{isDuties ? "閱讀資料卡 1、2" : "閱讀資料"}</h3>
          <CardReader station={station} cards={readingCards} active={active} highlight={highlight} options={cardOptions.target}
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
          options={streetlightOptions.target} onOpen={id => openCard(id)} onClose={() => setSelected("")} events={events} commit={commit} />
      </section>}
      {ready && <div className="civ-takeaway">
        {correct && (!isDuties || streetlightRead) && <><h3>這一站的概念整理</h3><p>{station.takeaway}</p>
          {isDuties && <p><small>基本權利不是完成義務後才能換得的獎勵。</small></p>}
          {station.extra && <details><summary>{station.extra.title}</summary><p>{station.extra.text}</p></details>}</>}
        <button type="button" className="u4-button" onClick={advance}>{completed ? "返回課前回顧" : "繼續學習"}</button>
      </div>}
    </section>}
    {completed && <section ref={reviewPage.target} className="u4-panel civ-review" id="civ-pre-finish" aria-labelledby="civ-pre-review" tabIndex={-1}>
      <div className="u4-station-header civ-banner" data-civic="civic"><h2 id="civ-pre-review">我的課前學習回顧</h2></div>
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
    </section>}
  </>;
}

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

function Challenge({ mode, studentKey, events, commit, assessment, mapRef }: WorkProps & {
  assessment: ReturnType<typeof getRoundResults>; mapRef: MapRef;
}) {
  const { results, lastRecorded, firstAnswers, firstPassingRound, bestPoints } = assessment;
  const latest = results.at(-1);
  const completed = events.find(event => event.type === "stage_complete");
  const draftKey = studentKey + ":post:assessment";
  const [draft, setDraft] = useState(() => readDraft<Round | null>(draftKey, null));
  const [resource, setResource] = useState<{ station: Station; id: string; highlight: boolean }>();
  const assessmentFocus = useScrollTarget<HTMLElement>();
  const round = draft && draft.number > (latest?.number ?? 0) ? draft : !latest
    ? { ...createRound(1, core, scenario), values: {
      ...readDraft<Record<string, number>>(studentKey + ":post:K1", {}),
      ...readDraft<Record<string, number>>(studentKey + ":post:S1", {}),
      ...Object.fromEntries([...(firstAnswers ?? [])].map(([id, event]) => [id, Number(event.result)])),
    } }
    : undefined;

  const scores: StationScore[] = latest ? stations.map(station => ({
    label: concepts[station.id], ...stationResult(results, questions, station.id),
  })) : [];
  const percent = (points: number) => scorePercent(points, questions.length);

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
    const points = questions.filter(question => current.number === 1 && firstAnswers?.has(question.id)
      ? firstAnswers.get(question.id)?.correct : current.values[question.id] === question.answer).length;
    if (!completed && meetsPassingScore(points, questions.length)) inputs.push({ type: "stage_complete", taskId: "unit" });
    if (!commit(inputs)) return;
    saveRound({ ...current, values: {} });
    assessmentFocus.go();
  }

  function goToResources(station: Station, moveFocus = true) {
    requestAnimationFrame(() => {
      const options = document.querySelector<HTMLElement>(`#civ-resource-${station.id} .civ-card-options`);
      if (moveFocus) options?.focus({ preventScroll: true });
      options?.scrollIntoView({ block: "start" });
    });
  }

  function openResource(station: Station, id: string, question?: Question) {
    setResource({ station, id, highlight: Boolean(question) });
    logCard(station, id, events, commit);
    if (question) commit([{ type: "hint", taskId: question.id.startsWith("K") ? "core" : "scenario",
      conceptId: question.concept, itemId: question.id, result: id }]);
    goToResources(station, Boolean(question));
  }

  return <>
    <MissionMap mode={mode} mapRef={mapRef} firstRoundDone={Boolean(latest)} visit={index => goToResources(stations[index])}
      missions={stations.map(() => ({ available: Boolean(latest), status: latest ? "回看資料" : "檢核後開放" }))} />
    <section className="u4-panel" id="civ-assessment" ref={assessmentFocus.target} tabIndex={-1} aria-labelledby="civ-assessment-title">
      <div className="u4-station-header civ-banner" data-civic="norms"><h2 id="civ-assessment-title">課後概念檢核</h2></div>
      <p>任一輪達 {passingScore} 分（12 題答對至少 10 題），即可輸出證書與學習報告。</p>
      {latest && <div className="civ-score" aria-live="polite">
        <div>最近一輪 <strong>{percent(latest.points)}</strong><span>／100 分</span></div>
        <p>最近一次答對 {latest.points}／12 題 · 已完成 {results.length} 輪</p>
        <p>最高 {percent(bestPoints)} 分 · {firstPassingRound ? "已達證書門檻" : "可回看資料卡，再挑戰證書門檻"}</p>
      </div>}
      {round ? <AssessmentForm key={round.number} round={round} locked={round.number === 1 ? firstAnswers : undefined}
        save={saveRound} submit={submitRound} /> : <>
        <p>答案已保存。可以先閱讀下方資料卡，再回來挑戰。</p>
        <button className="u4-button" type="button" onClick={() => {
          saveRound(createRound(lastRecorded + 1, core, scenario, draft ?? undefined));
          assessmentFocus.go();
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
          return <section id={`civ-resource-${station.id}`} className="civ-result" key={station.id} aria-label={station.title}>
            <div className="u4-station-header civ-banner" data-civic={station.id}><h3>{station.title}</h3></div>
            {!round && missed.map(question => <p className="civ-missed" key={question.id}>
              {question.misconceptions[Number(latest.answers.get(question.id)?.result)]}{" "}
              <button type="button" className="u4-text-button" onClick={() => openResource(station, question.card, question)}>
                {station.cards.find(card => card.id === question.card)?.title}
              </button>
            </p>)}
            <CardReader station={station}
              active={resource?.station.id === station.id ? station.cards.find(card => card.id === resource.id) : undefined}
              highlight={resource?.station.id === station.id && resource.highlight ? resource.id : undefined}
              events={events} commit={commit} onOpen={id => openResource(station, id)} onClose={() => setResource(undefined)} />
          </section>;
        })}
        <a className="u4-button u4-secondary" href="#civ-assessment">回到概念檢核</a>
      </section>
      {completed && firstPassingRound && <section className="u4-panel civ-review" id="civ-finish" aria-labelledby="civ-post-review" tabIndex={-1}>
        <div className="u4-station-header civ-banner" data-civic="civic"><h2 id="civ-post-review">我的課後學習回顧</h2></div>
        <p>四站雷達圖彙整已送出的 {results.length} 輪作答。每站以歷次答對總題數除以該站歷次作答總題數。</p>
        <ul className="civ-overview">{scores.map(score => <li key={score.label}>
          <b>{score.label}</b><span>累計答對 {score.points}／{score.total} 題（{scorePercent(score.points, score.total)}%）</span>
        </li>)}</ul>
        <Certificate studentKey={studentKey} completion={{ ...completed, at: firstPassingRound.date }} mode="post" scores={scores}
          summary={`最高 ${percent(bestPoints)} 分｜最近一輪 ${percent(latest.points)} 分`}
          chartNote={`彙整 ${results.length} 輪 · 四站累計答對率`} />
      </section>}
      {!completed && firstPassingRound && <section className="u4-panel">
        <button type="button" className="u4-button" onClick={() => commit([{ type: "stage_complete", taskId: "unit" }])}>
          查看課後學習報告
        </button>
      </section>}
    </>}
  </>;
}
