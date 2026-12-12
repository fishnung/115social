"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { CardTool, ChoiceBlock, EastCoastComparison, HintCardLink, Picture, TerrainDiagram } from "./activities";
import { challenge, concepts, names, stations, warmups } from "./content";
import type { Choice, Clue, Concept, Station, Tool } from "./content";
import { flushEvents, pendingEvents, readDraft, readEvents, saveDraft, saveEvents, syncConfigured, unitStorageEvent } from "./records";
import type { EventInput, LearningEvent, Mode } from "./records";
import "./unit4.css";

const modeName = { pre: "課前自主學習", post: "課後自主挑戰" };
const conceptEntries = Object.entries(concepts) as [Concept, string][];
const preChecks = stations.flatMap((station) => station.checks);
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const landscape = `url(${basePath}/unit4/hero.jpg)`;

type WorkProps = {
  studentKey: string; mode: Mode; events: LearningEvent[];
  commit: (inputs: EventInput[]) => boolean;
};
type ClueRequest = { id: string };

function learningProgress(events: LearningEvent[], mode: Mode | null) {
  const current = events.filter(event => event.stage === mode);
  const answered = new Set(current.filter(event => event.type === "answer").map(event => event.itemId));
  const completed = new Set(current.filter(event => event.type === "task_complete").map(event => event.taskId));
  const stationCount = stations.filter(station => completed.has(station.id)).length;
  const stageCompletion = current.find(event => event.type === "stage_complete");
  const checkpoint = mode === "post" ? challenge : warmups;
  const checkpointProgress = checkpoint.filter(item => answered.has(item.id)).length / checkpoint.length;
  const checkpointDone = checkpointProgress === 1;
  const certificateReady = mode === "post" && checkpointDone && stationCount === stations.length && Boolean(stageCompletion);
  const steps = 1 + stations.length + Number(mode === "pre");
  const finished = checkpointProgress + stationCount + Number(mode === "pre" && Boolean(stageCompletion));
  return { current, completed, stageCompletion, checkpointDone, certificateReady, percentage: Math.floor(100 * finished / steps) };
}

export default function Unit4() {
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
  const progress = learningProgress(events, mode);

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
      const key = "501-" + value.padStart(2, "0");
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
      saveEvents(studentKey, mode, inputs);
      setError("");
      return true;
    } catch {
      setError("瀏覽器無法保存這次操作，請確認空間和網站儲存設定後再試。");
      return false;
    }
  }

  return <main className="u4" style={{ "--u4-landscape": landscape } as CSSProperties}>
    <nav className="u4-topbar" aria-label="第四單元導覽">
      <div className="u4-wrap u4-topbar-inner">
        <div className="u4-tabs">
          <a href={`${basePath}/courses/`}>課程入口</a>
          {studentKey && <a href="#u4-missions">任務地圖</a>}
          {studentKey && progress.certificateReady && <a href="#u4-finish">結業站</a>}
        </div>
        {studentKey && mode && <div className="u4-progress" role="progressbar" aria-label={`${modeName[mode]}探索進度`}
          aria-valuenow={progress.percentage} aria-valuemin={0} aria-valuemax={100}>
          <span>探索進度</span><b>{progress.percentage}%</b>
          <span className="u4-progress-track" aria-hidden="true"><span style={{ width: `${progress.percentage}%` }} /></span>
        </div>}
      </div>
    </nav>
    <header className="u4-hero">
      <Picture art="hero" eager alt="河流從山地流向台地、埤塘、平原與海岸的教學插畫" />
      <div className="u4-wrap u4-hero-inner">
        <p className="u4-kicker">115 社會自主學習網 · 五年級第四單元</p>
        <h1>土地的利用<span>與變遷</span></h1>
        <p>沿著河流走向海岸，找出地形如何影響生活，以及人們的選擇怎麼改變土地。</p>
        <a className="u4-button u4-gold" href={studentKey ? "#u4-missions" : "#u4-entry"}>
          {studentKey ? "前往任務地圖" : "開始學習"}<span aria-hidden="true">↓</span>
        </a>
      </div>
    </header>

    <section className="u4-wrap u4-entry" ref={entry} id="u4-entry" aria-labelledby="u4-entry-title" tabIndex={-1}>
      <h2 id="u4-entry-title">選擇學習模式</h2>
      {!studentKey ? <>
        <div className="u4-modes">
          <button type="button" className="u4-mode" aria-pressed={mode === "pre"} onClick={() => setMode("pre")}>
            <b>{modeName.pre}</b><span>先喚起舊知識，再完成三站探索與預習回顧。</span>
          </button>
          <button type="button" className="u4-mode" aria-pressed={mode === "post"} onClick={() => setMode("post")}>
            <b>{modeName.post}</b><span>先獨立檢核，再回看線索、完成新情境和證書。</span>
          </button>
        </div>
        {mode && <form className="u4-seat" onSubmit={enter}>
          <label htmlFor="u4-seat-number">五年一班座號</label>
          <input id="u4-seat-number" inputMode="numeric" autoComplete="off" maxLength={2} value={seat}
            onChange={(event) => setSeat(event.target.value)} placeholder="例如 08" required />
          <button className="u4-button" type="submit">進入{modeName[mode]}</button>
        </form>}
      </> : <div className="u4-identity">
        <b>五年一班 · {studentKey.slice(-2)} 號</b><span>{mode && modeName[mode]}</span>
        <span role="status">{!syncConfigured ? "進度保存在這個瀏覽器" : !online ? "離線，紀錄已留在本機" :
          syncError ? "等待試算表確認，稍後重試" : pending ? `等候同步 ${pending} 筆` : "試算表同步完成"}</span>
        <button type="button" className="u4-button u4-secondary" onClick={() => {
          setStudentKey(""); setMode(null); setSeat(""); setError("");
          requestAnimationFrame(() => entry.current?.scrollIntoView({ block: "start" }));
        }}>切換模式或座號</button>
      </div>}
      <p className="u4-note">課前、課後請使用同一座號。進度可在原瀏覽器接續。{syncConfigured && "座號和學習紀錄會備份到老師的試算表。"}</p>
    </section>
    {error && <p className="u4-wrap u4-hint" role="alert">{error}</p>}
    {mode && studentKey && <div className="u4-wrap u4-work" ref={working} tabIndex={-1}>
      <LearningFlow key={studentKey + mode} mode={mode} studentKey={studentKey} events={events} commit={commit} progress={progress} />
    </div>}
    <footer className="u4-footer">
      <div className="u4-wrap">115 社會自主學習網 · 土地的利用與變遷</div>
    </footer>
  </main>;
}

function LearningFlow({ mode, studentKey, events, commit, progress }: WorkProps & { progress: ReturnType<typeof learningProgress> }) {
  const { current, completed, stageCompletion, checkpointDone, certificateReady } = progress;
  const records = (id: string) => current.filter(event => event.itemId === id && event.type === "answer");
  const done = (id: string) => completed.has(id);
  const next = stations.find(station => !done(station.id))?.id;
  const [stationId, setActive] = useState(next ?? stations[2].id);
  const [showCorrections, setShowCorrections] = useState(false);
  const [requestedClue, setRequestedClue] = useState<ClueRequest | null>(null);
  const station = stations.find(item => item.id === stationId)!;
  const laterStations = stations.slice(stations.indexOf(station) + 1);
  const following = mode === "pre" ? laterStations[0] :
    laterStations.find(item => !done(item.id)) ?? stations.find(item => item.id !== station.id && !done(item.id));
  const allDone = stations.every(item => done(item.id));
  const reviewKey = studentKey + ":pre:review-open";
  const [preReviewOpen, setPreReviewOpen] = useState(() => mode === "pre" && readDraft<boolean>(reviewKey, false));
  const showReview = allDone && (mode === "post" || preReviewOpen || Boolean(stageCompletion));
  const reviewTitle = useRef<HTMLHeadingElement>(null);
  const [unclear, setUnclear] = useState(stageCompletion?.result ?? "");
  const [name, setName] = useState("");
  const [certificateError, setCertificateError] = useState("");
  const stationTitle = useRef<HTMLHeadingElement>(null);

  function goToStation(id: Station["id"]) {
    setRequestedClue(null);
    setActive(id);
    requestAnimationFrame(() => {
      stationTitle.current?.focus({ preventScroll: true });
      stationTitle.current?.scrollIntoView({ block: "start" });
    });
  }

  function answer(taskId: string, itemId: string, conceptId: Concept, result: string, correct: boolean): EventInput {
    return {
      type: "answer", taskId, itemId, conceptId, result, correct, attempt: records(itemId).length + 1,
      hintUsed: current.some(event => event.type === "hint" && event.itemId === itemId),
    };
  }
  function answerChoice(taskId: string, choice: Choice, value: number) {
    commit([answer(taskId, choice.id, choice.concept, String(value), value === choice.answer)]);
  }
  function openHintCard(stationId: string, clueId: string, conceptId: Concept) {
    const seen = current.some(event => event.taskId === stationId && event.itemId === clueId &&
      (event.type === "resource_open" || event.type === "resource_revisit"));
    setActive(stationId);
    setRequestedClue({ id: clueId });
    commit([{ type: seen ? "resource_revisit" : "resource_open", taskId: stationId, itemId: clueId, conceptId }]);
  }

  const checkpointTitle = mode === "pre" ? "先備知識小檢測" : "單元概念挑戰";
  return <>
    <section className="u4-panel u4-missions" id="u4-missions" aria-labelledby="u4-missions-title" tabIndex={-1}>
      <div className="u4-missions-heading">
        <div><p className="u4-kicker">{modeName[mode]}</p><h2 id="u4-missions-title">任務地圖</h2></div>
        <a className="u4-checkpoint-link" href="#u4-checkpoint">
          <span>{checkpointDone ? "✓ 已完成" : "先從這裡開始"}</span><b>{checkpointTitle} <span aria-hidden="true">↓</span></b>
        </a>
      </div>
      <nav className="u4-route" aria-label="三站探索任務">
        {stations.map((item, i) => {
          const locked = !checkpointDone || (mode === "pre" && !done(item.id) && item.id !== next);
          return <button key={item.id} type="button" data-terrain={item.id} aria-current={!locked && stationId === item.id ? "step" : undefined}
            disabled={locked} onClick={() => goToStation(item.id)}>
            <span className="u4-route-art" aria-hidden="true" />
            <span className="u4-route-copy">
              <span>第 {i + 1} 站</span><b>{item.title}</b>
              <small>{done(item.id) ? "已完成" : locked ? "待解鎖" : stationId === item.id ? "目前任務" : "可前往"}</small>
            </span>
          </button>;
        })}
      </nav>
    </section>
    {mode === "pre" && <section className="u4-panel" id="u4-checkpoint" aria-labelledby="u4-warmup" tabIndex={-1}>
      <h2 id="u4-warmup">先備知識小檢測</h2>
      <p>用三題回想之前學過的知識。答錯可以看提示再試，這一部分不計分。</p>
      <div className="u4-choice-grid">
        {warmups.map(choice => <ChoiceBlock key={choice.id} question={choice} retryFeedback={choice.hint} records={records(choice.id)}
          onAnswer={value => answerChoice("warmup", choice, value)} />)}
      </div>
      {!checkpointDone && <p className="u4-note">完成三題即可開始第一站。</p>}
      {checkpointDone && <button type="button" className="u4-button u4-secondary" onClick={() => goToStation(stationId)}>前往目前任務</button>}
    </section>}
    {mode === "post" && <section className="u4-panel" id="u4-checkpoint" aria-labelledby="u4-quiz" tabIndex={-1}>
      <h2 id="u4-quiz">單元概念挑戰</h2>
      {!checkpointDone ? <>
        <p>先自己完成八題，送出後就能回看資料，再做各站的理解檢核和情境題。</p>
        <IndependentChallenge studentKey={studentKey} existing={current}
          submit={(entries) => commit(entries.map(([choice, value]) => answer("challenge", choice.id, choice.concept, String(value), value === choice.answer)))} />
      </> : <>
        <p role="status">首次結果已保存。可開始探索，也可以稍後回來修正概念題。</p>
        <div className="u4-actions">
          <button type="button" className="u4-button" onClick={() => goToStation(stationId)}>前往目前任務</button>
          <button type="button" className="u4-button u4-secondary" aria-expanded={showCorrections}
            onClick={() => setShowCorrections(!showCorrections)}>{showCorrections ? "收起概念修正" : "查看與修正概念題"}</button>
        </div>
        {showCorrections && <div className="u4-choice-grid">
          {challenge.map(choice => {
            const related = stations.find(item => item.clues.some(clue => clue.id === choice.clue))!;
            const card = related.clues.find(clue => clue.id === choice.clue)!;
            return <ChoiceBlock key={choice.id} question={choice} records={records(choice.id)}
              onAnswer={value => answerChoice("challenge", choice, value)}
              hinted={current.some(event => event.type === "hint" && event.itemId === choice.id)}
              onHint={() => commit([{ type: "hint", taskId: "challenge", conceptId: choice.concept, itemId: choice.id, result: card.id }])}
              hintLink={<HintCardLink title={card.title} onOpen={() => openHintCard(related.id, card.id, choice.concept)} />} />;
          })}
        </div>}
      </>}
    </section>}
    {checkpointDone && (
      <StationView key={station.id} station={station} titleRef={stationTitle}
        mode={mode} studentKey={studentKey} events={current} commit={commit} answer={answer}
        requestedClue={requestedClue}
        onOpenHintCard={(clueId, conceptId) => openHintCard(station.id, clueId, conceptId)}
        onNext={mode === "pre" && !following && showReview ? undefined : () => {
          if (following) {
            goToStation(following.id);
          } else {
            if (mode === "pre") {
              setPreReviewOpen(true);
              saveDraft(reviewKey, true);
            }
            requestAnimationFrame(() => {
              reviewTitle.current?.focus({ preventScroll: true });
              reviewTitle.current?.scrollIntoView({ block: "start" });
            });
          }
        }} />
    )}
    {showReview && <section className="u4-panel u4-review" aria-labelledby="u4-review">
      <h2 id="u4-review" ref={reviewTitle} tabIndex={-1}>我的{mode === "pre" ? "預習回顧" : "學習回顧"}</h2>
      {mode === "pre" && !stageCompletion && <div className="u4-actions">
        <label htmlFor="u4-unclear">我想在課堂再釐清</label>
        <select id="u4-unclear" value={unclear} onChange={(event) => setUnclear(event.target.value)}>
          <option value="">請選一項</option>
          {conceptEntries.map(([id, text]) => <option value={id} key={id}>{text}</option>)}
          <option value="none">目前沒有特別想追問的概念</option>
        </select>
        <button type="button" className="u4-button" disabled={!unclear}
          onClick={() => commit([{ type: "stage_complete", taskId: "unit", result: unclear,
            conceptId: unclear !== "none" ? unclear as Concept : undefined }])}>完成課前探索</button>
      </div>}
      {(mode === "post" || stageCompletion) && <Review mode={mode} current={current} events={events} completion={stageCompletion} />}
      {certificateReady && stageCompletion && <section className="u4-certificate" id="u4-finish" aria-labelledby="u4-finish-title" tabIndex={-1}>
        <div className="u4-certificate-art" aria-hidden="true" />
        <p className="u4-kicker">115 社會自主學習網</p>
        <h3 id="u4-finish-title">第四單元學習證書</h3>
        <p>你已完成〈土地的利用與變遷〉的概念挑戰與三個新情境。</p>
        <label htmlFor="u4-certificate-name">證書姓名</label>
        <input id="u4-certificate-name" value={name} maxLength={20} autoComplete="off" onChange={event => setName(event.target.value)} />
        <button type="button" className="u4-button u4-gold" disabled={!name.trim()} onClick={() => {
          setCertificateError("");
          downloadCertificate(name.trim(), stageCompletion).catch(() => setCertificateError("圖片暫時無法產生，請再試一次。"));
        }}>下載 PNG 圖片證書</button>
        <small>姓名只用來產生圖片。</small>
        {certificateError && <p role="alert">{certificateError}</p>}
      </section>}
    </section>}
  </>;
}

function IndependentChallenge({ studentKey, existing, submit }: {
  studentKey: string; existing: LearningEvent[]; submit: (answers: [Choice, number][]) => void;
}) {
  const draftKey = studentKey + ":post:challenge";
  const [draft, setDraft] = useState(() => readDraft<Record<string, number>>(draftKey, {}));
  const values: Record<string, number> = { ...draft };
  existing.filter(event => event.taskId === "challenge" && event.type === "answer").forEach(event => {
    if (event.itemId && event.attempt === 1) values[event.itemId] = Number(event.result);
  });
  const answered = challenge.filter(choice => Number.isInteger(values[choice.id])).length;
  return <form onSubmit={(event) => {
    event.preventDefault();
    if (answered === challenge.length) submit(challenge.filter(choice => !existing.some(entry =>
      entry.taskId === "challenge" && entry.itemId === choice.id && entry.type === "answer")).map(choice => [choice, values[choice.id]]));
  }}>
    <div className="u4-choice-grid">
      {challenge.map((choice, i) => <fieldset className="u4-choice" key={choice.id}>
        <legend>{i + 1}. {choice.text}</legend>
        <div className="u4-options">
          {choice.options.map((option, index) => <label key={option} className={values[choice.id] === index ? "u4-selected" : ""}>
            <input type="radio" name={choice.id} checked={values[choice.id] === index}
              onChange={() => { const next = { ...values, [choice.id]: index }; setDraft(next); saveDraft(draftKey, next); }} />
            <b aria-hidden="true">{String.fromCharCode(65 + index)}.</b> {option}
          </label>)}
        </div>
      </fieldset>)}
    </div>
    <div className="u4-actions"><button type="submit" className="u4-button" disabled={answered !== challenge.length}>送出首次檢核</button>
      <span role="status">已選 {answered}／{challenge.length} 題</span></div>
  </form>;
}

function StationView({ station, mode, studentKey, events, commit, answer, onNext, titleRef, requestedClue, onOpenHintCard }: WorkProps & {
  station: Station; answer: (task: string, item: string, concept: Concept, result: string, correct: boolean) => EventInput;
  onNext?: () => void; titleRef: React.RefObject<HTMLHeadingElement | null>;
  requestedClue: ClueRequest | null;
  onOpenHintCard: (clueId: string, conceptId: Concept) => void;
}) {
  const clueKey = studentKey + mode + ":clue:" + station.id;
  const [clueId, setClueId] = useState(() => readDraft(clueKey, ""));
  const [highlight, setHighlight] = useState("");
  const focusedRequest = useRef<ClueRequest | null>(null);
  const evidence = useRef<HTMLElement>(null);
  const evidenceTitle = useRef<HTMLHeadingElement>(null);
  const records = (id: string) => events.filter(event => event.itemId === id && event.type === "answer");
  const toolPassed = (tool: Tool) => records(tool.id).at(-1)?.correct === true;
  const isCoast = station.id === "coast";
  const required = mode === "pre"
    ? [...station.tools, ...(isCoast ? names : [])]
    : [...station.checks, station.post];
  const submitted = required.filter(item => records(item.id).length > 0).length;
  const ready = submitted === required.length;
  const finished = events.some(event => event.type === "task_complete" && event.taskId === station.id);
  const hasResource = events.some(event => event.taskId === station.id &&
    (event.type === "resource_open" || event.type === "resource_revisit"));

  useEffect(() => {
    if (!requestedClue || !station.clues.some(clue => clue.id === requestedClue.id)) return;
    setClueId(requestedClue.id);
    setHighlight(requestedClue.id);
    saveDraft(clueKey, requestedClue.id);
  }, [requestedClue, station.clues, clueKey]);

  useEffect(() => {
    if (!requestedClue || focusedRequest.current === requestedClue ||
      clueId !== requestedClue.id || highlight !== requestedClue.id || !evidence.current) return;
    focusedRequest.current = requestedClue;
    evidenceTitle.current?.focus({ preventScroll: true });
    evidence.current.scrollIntoView({ block: "start" });
  }, [requestedClue, clueId, highlight]);

  function openClue(clue: Clue, conceptId = station.checks.find(choice => choice.clue === clue.id)?.concept ?? clue.concept ?? station.checks[0].concept) {
    const seen = events.some(event => event.taskId === station.id && event.itemId === clue.id &&
      (event.type === "resource_open" || event.type === "resource_revisit"));
    commit([{ type: seen ? "resource_revisit" : "resource_open", taskId: station.id, itemId: clue.id, conceptId }]);
    setClueId(clue.id);
    if (highlight !== clue.id) setHighlight("");
    saveDraft(clueKey, clue.id);
  }

  function hint(itemId: string, conceptId: Concept, target: string) {
    setHighlight(target);
    commit([{ type: "hint", taskId: station.id, conceptId, itemId, result: target }]);
  }
  const hinted = (itemId: string) => events.some(event => event.type === "hint" && event.itemId === itemId);
  function hintLink(clueId: string, conceptId: Concept) {
    const card = station.clues.find(clue => clue.id === clueId);
    return card && <HintCardLink title={card.title} onOpen={() => onOpenHintCard(card.id, conceptId)} />;
  }
  function renderChoice(choice: Choice, supplement?: React.ReactNode) {
    const clue = choice.clue;
    return <ChoiceBlock key={choice.id} question={choice} records={records(choice.id)}
      hinted={hinted(choice.id)} onHint={clue ? () => hint(choice.id, choice.concept, clue) : undefined}
      hintLink={clue ? hintLink(clue, choice.concept) : undefined}
      onAnswer={value => submitAnswer(choice.id, choice.concept, String(value), value === choice.answer)}>
      {supplement}
    </ChoiceBlock>;
  }
  function completionEvents(conceptId: Concept): EventInput[] {
    const inputs: EventInput[] = [{ type: "task_complete", taskId: station.id, conceptId }];
    if (mode === "post" && stations.every(item => item.id === station.id ||
      events.some(event => event.type === "task_complete" && event.taskId === item.id))) {
      inputs.push({ type: "stage_complete", taskId: "unit" });
    }
    return inputs;
  }
  function submitAnswer(itemId: string, conceptId: Concept, result: string, correct: boolean) {
    const inputs = [answer(station.id, itemId, conceptId, result, correct)];
    if (!finished && required.every(item => item.id === itemId || records(item.id).length > 0)) {
      inputs.push(...completionEvents(conceptId));
    }
    commit(inputs);
    setHighlight("");
  }
  const clue = station.clues.find(item => item.id === clueId);
  return <section className="u4-panel u4-station" aria-labelledby="u4-station-title" data-terrain={station.id}>
    <header className="u4-station-header">
      <p className="u4-kicker">遇見問題</p>
      <h2 id="u4-station-title" ref={titleRef} tabIndex={-1}>{station.title}</h2>
      <p className="u4-question">{station.question}</p>
    </header>
    <h3>尋找線索</h3>
    {station.id === "coast" && <TerrainDiagram kind="coast" />}
    <div className="u4-clue-list">
      {station.clues.map(item => <button key={item.id} type="button"
        className={highlight === item.id ? "u4-highlight" : ""}
        aria-pressed={clueId === item.id} onClick={() => openClue(item)}>
        {item.title}{highlight === item.id && <small> · 相關提示</small>}
      </button>)}
    </div>
    {clue && <article className={"u4-evidence" + (highlight === clue.id ? " u4-evidence-hint" : "")}
      ref={evidence} aria-labelledby="u4-evidence-title">
      <div>
        <h4 ref={evidenceTitle} id="u4-evidence-title" tabIndex={-1}>{clue.title}</h4>
        {highlight === clue.id && <small className="u4-evidence-label">相關提示</small>}
        <ul>{clue.facts.map(fact => <li key={fact}>{fact}</li>)}</ul>
        {clue.caption && <small>{clue.caption}</small>}
      </div>
      {clue.art && (["sand", "bay", "cliff", "reef"].includes(clue.art)
        ? <Picture art={clue.art} alt={clue.title + "教學示意"} /> : <TerrainDiagram kind={clue.art} />)}
      {mode === "post" && clue.id === "cliff" && <EastCoastComparison />}
    </article>}
    {mode === "pre" && (hasResource ? <>
      <h3>整理概念</h3>
      <p className="u4-note">完成工具操作就能繼續。需要時可以看提示再修正。</p>
      {station.tools.map(tool => <CardTool key={tool.id} tool={tool} recordKey={studentKey + mode + tool.id}
        records={records(tool.id)}
        hintTarget={events.filter(event => event.type === "hint" && event.itemId === tool.id).at(-1)?.result}
        hintLink={target => hintLink(target, tool.concept)}
        onHint={target => hint(tool.id, tool.concept, target)}
        onCheck={(placement, correct) => submitAnswer(tool.id, tool.concept, JSON.stringify(placement), correct)} />)}
      {isCoast && toolPassed(station.tools[0]) && <div className="u4-subsection">
        <h4>根據共同特徵為四組命名</h4>
        <div className="u4-choice-grid">{names.map(choice => renderChoice(choice))}</div>
      </div>}
    </> : <p className="u4-note">先開啟至少一張線索卡，就能開始操作。</p>)}
    {mode === "post" && <section className="u4-subsection" aria-labelledby="u4-check-title">
      <h3 id="u4-check-title">檢查理解</h3>
      <p className="u4-note">先試著作答。需要時可以展開提示，再送出修正。</p>
      <div className="u4-choice-grid">{station.checks.map(choice => renderChoice(choice))}</div>
    </section>}
    {mode === "post" && <section className="u4-subsection" aria-labelledby="u4-scenario-title">
      <h3 id="u4-scenario-title">新情境應用</h3>
      {isCoast && renderChoice(station.pre, <EastCoastComparison />)}
      {renderChoice(station.post, isCoast ?
        <Picture art="coast-scenario" alt="新海岸情境示意。長條沙洲內側是平靜淺水區，外側有明顯浪花。" /> : undefined)}
    </section>}
    {mode === "pre" && hasResource && !finished && !ready && <p className="u4-note" role="status">
      已送出 {submitted}／{required.length} 項整理。送出本站所有項目後，就能繼續學習。
    </p>}
    {(finished || ready) && <div className="u4-actions"><b>這一站已完成</b>
      {onNext && <button type="button" className="u4-button" onClick={() => {
        if (!finished && !commit(completionEvents(required.at(-1)!.concept))) return;
        onNext();
      }}>繼續學習</button>}
    </div>}
  </section>;
}

function Review({ mode, current, events, completion }: {
  mode: Mode; current: LearningEvent[]; events: LearningEvent[]; completion?: LearningEvent;
}) {
  const latest = challenge.map(choice => ({ choice, record: current.filter(event =>
    event.type === "answer" && event.itemId === choice.id).at(-1) }));
  const passed = latest.filter(item => item.record?.correct).map(item => concepts[item.choice.concept]);
  const needs = latest.filter(item => item.record && !item.record.correct).map(item => concepts[item.choice.concept]);
  const changes = conceptEntries.flatMap(([concept, label]) => {
    const before = events.find(event => event.stage === "pre" && event.itemId === preChecks.find(q => q.concept === concept)?.id && event.attempt === 1);
    const after = events.find(event => event.stage === "post" && event.itemId === challenge.find(q => q.concept === concept)?.id && event.attempt === 1);
    if (!before || !after) return [];
    return [{ label, result: before.correct === after.correct ? (after.correct ? "兩次答對" : "兩次皆待複習") : after.correct ? "由未答對到答對" : "課後這題可再練習" }];
  });
  const tools = stations.flatMap(station => station.tools).filter(tool =>
    current.some(event => event.type === "answer" && event.itemId === tool.id)).map(tool => tool.title);
  const hints = current.filter(event => event.type === "hint");
  const scenarios = stations.map(station => ({ station, record: current.filter(event =>
    event.type === "answer" && event.itemId === station.post.id).at(-1) }));
  return <>
    <p>已完成 {stations.filter(station => current.some(event => event.type === "task_complete" && event.taskId === station.id)).length} 站探索。</p>
    {mode === "pre" && tools.length > 0 && <p>操作過的探究工具：{[...new Set(tools)].join("、")}。</p>}
    <p>提示使用 {hints.length} 次。</p>
    {mode === "pre" && completion && <p>我想在課堂再釐清：{completion.conceptId ? concepts[completion.conceptId] : "目前沒有特別想追問的概念"}。帶著你的觀察和問題去上課吧！</p>}
    {mode === "post" && <>
      <div className="u4-review-grid">
        <div><h3>檢核通過的概念</h3><p>{passed.length ? passed.join("、") : "完成修正後，這裡會更新。"}</p></div>
        <div><h3>還需要加強的概念</h3><p>{needs.length ? needs.join("、") : "目前作答的概念題皆已通過。"}</p></div>
      </div>
      {changes.length > 0 && <details className="u4-comparison"><summary>比較課前與課後首次作答</summary>
        <ul>{changes.map(item => <li key={item.label}>{item.label} · {item.result}</li>)}</ul>
        <small>課前題在看過線索後作答，課後題是在回看資料前獨立作答。</small>
      </details>}
      <p>新情境中還可以練習：{scenarios.some(item => item.record && !item.record.correct)
        ? scenarios.filter(item => item.record && !item.record.correct).map(item => item.station.title).join("、")
        : "三站的新情境題目前皆已通過。"}</p>
    </>}
  </>;
}

async function downloadCertificate(name: string, completion: LearningEvent) {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1100;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");
  context.fillStyle = "#fffaf0";
  context.fillRect(0, 0, 1600, 1100);
  context.strokeStyle = "#115b51";
  context.lineWidth = 28;
  context.strokeRect(35, 35, 1530, 1030);
  context.strokeStyle = "#d9a844";
  context.lineWidth = 5;
  context.strokeRect(70, 70, 1460, 960);
  context.textAlign = "center";
  const line = (text: string, y: number, size: number, color: string, weight = 600) => {
    context.fillStyle = color;
    context.font = `${weight} ${size}px sans-serif`;
    context.fillText(text, 800, y, 1320);
  };
  line("115 社會自主學習網・五年級", 188, 40, "#115b51");
  line("第四單元學習證書", 320, 82, "#083344", 900);
  line(name, 510, 78, "#083344", 900);
  line("完成〈土地的利用與變遷〉自主挑戰", 655, 44, "#115b51");
  line("用證據解釋土地利用，並比較不同做法的影響", 742, 36, "#314849");
  line("完成日期 " + new Intl.DateTimeFormat("zh-TW", { dateStyle: "long", timeZone: "Asia/Taipei" }).format(new Date(completion.at)), 859, 32, "#314849");
  line("證書編號 G5U4-" + completion.id.slice(0, 12).toUpperCase(), 922, 26, "#314849");
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((image) =>
    image ? resolve(image) : reject(new Error("PNG generation failed")), "image/png"));
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "五年級第四單元學習證書.png";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
