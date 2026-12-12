import { useState } from "react";
import type { ReactNode } from "react";
import { shores } from "./content";
import type { Choice, Tool } from "./content";
import type { LearningEvent } from "./records";
import { readDraft, saveDraft } from "./records";

export function HintCardLink({ title, onOpen }: { title: string; onOpen: () => void }) {
  return <button type="button" className="u4-text-button" onClick={onOpen}>查看資訊卡「{title}」</button>;
}

export function ChoiceBlock({ question, records, retryFeedback, onAnswer, onHint, hinted, hintLink, children }: {
  question: Omit<Choice, "concept">; records: AnswerRecord[]; retryFeedback?: string;
  onAnswer: (answer: number) => void; onHint?: () => void; hinted?: boolean; hintLink?: ReactNode; children?: ReactNode;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const last = records.at(-1);
  const correct = Boolean(last?.correct);
  const shown = selected ?? (correct ? Number(last?.result) : null);
  return <fieldset className="u4-choice">
    <legend>{question.text}</legend>
    {children}
    <div className="u4-options">
      {question.options.map((option, i) => <label className={shown === i ? "u4-selected" : ""} key={option}>
        <input name={question.id} type="radio" checked={shown === i} disabled={correct}
          onChange={() => setSelected(i)} />
        <b aria-hidden="true">{String.fromCharCode(65 + i)}.</b> {option}
      </label>)}
    </div>
    {!correct && <div className="u4-actions">
      <button className="u4-button" type="button" disabled={selected === null}
        onClick={() => { if (selected !== null) { onAnswer(selected); setSelected(null); } }}>
        {last ? "送出修正" : "檢查答案"}
      </button>
      {last && onHint && <button type="button" className="u4-button u4-secondary" onClick={onHint}>找提示線索</button>}
    </div>}
    {last && <p className={"u4-feedback " + (correct ? "u4-ok" : "")} role="status">
      <strong>第 {last.attempt ?? records.length} 次 · {correct ? "答對了" : "再試一次"}</strong>
      <br />{correct ? question.why : retryFeedback ?? "這次還有一個條件需要再想一想。"}
    </p>}
    {hinted && !correct && <div className="u4-hint" aria-live="polite">{question.hint}{hintLink}</div>}
  </fieldset>;
}

type AnswerRecord = Pick<LearningEvent, "id" | "result" | "correct" | "attempt">;

export function Picture({ art, alt, eager = false }: { art: string; alt: string; eager?: boolean }) {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return <img className="u4-picture" src={base + "/unit4/" + art + ".jpg"} alt={alt}
    loading={eager ? "eager" : "lazy"} width="840" height="530" />;
}

export function EastCoastComparison() {
  return <figure className="u4-coast-comparison">
    <div className="u4-coast-profiles">
      <div>
        <b>陡壁｜清水斷崖</b>
        <svg viewBox="0 0 280 138" role="img" aria-label="山地邊緣是一大片陡斜的岩壁，幾乎直接落到海面。">
          <rect width="280" height="138" fill="#dceff3" />
          <path d="M0 50 35 48 73 26 110 35 140 29 148 39 165 109 179 120V138H0Z" fill="#a77959" />
          <path d="M0 50 35 48 73 26 110 35 140 29 148 39 131 43 112 44 75 36 36 57 0 59Z" fill="#427956" />
          <path d="m151 53 5 24m1-10 9 36m-25-50 12 38m-12-9 7 26" stroke="#785743" strokeWidth="2.5" />
          <path d="M164 106H280V138H173Z" fill="#5eb4c5" />
          <path d="M177 112h23m20 0h35m-52 11h29m13 0h23" stroke="#d6f7f7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      <div>
        <b>海岸階地｜豐濱新社</b>
        <svg viewBox="0 0 280 138" role="img" aria-label="靠海的土地有高低不同的階面，階面上有一段段較平的地面。">
          <rect width="280" height="138" fill="#dceff3" />
          <path d="M0 35 34 25 66 44h40l15 19h42l15 21h42l11 38v16H0Z" fill="#a77959" />
          <path d="M0 35 34 25 66 44h40m15 19h42m15 21h42" stroke="#427956" strokeWidth="6" strokeLinejoin="round" />
          <path d="M225 106H280V138H231Z" fill="#5eb4c5" />
          <path d="M235 112h32m-22 12h27" stroke="#d6f7f7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    </div>
    <figcaption>東部海岸兩種地貌的剖面示意，非實際比例。</figcaption>
  </figure>;
}

export function TerrainDiagram({ kind }: { kind: string }) {
  if (kind === "coast") return <figure className="u4-coast-map">
    <div role="img" aria-label="臺灣海岸方位示意：北部深澳、西部七股、東部清水斷崖、南部墾丁。">
      <span className="u4-island" />
      <b className="u4-map-north">北部 · 深澳</b><b className="u4-map-west">西部 · 七股</b>
      <b className="u4-map-east">東部 · 清水斷崖</b><b className="u4-map-south">南部 · 墾丁</b>
    </div>
    <figcaption>海岸方位示意圖</figcaption>
  </figure>;
  if (kind === "profile") return <div className="u4-schematic" role="img" aria-label="由山地經丘陵、台地與平原，河水向海流。台地頂部高於周圍。">
    <div className="u4-profile" />
    <div className="u4-graphic-labels"><b>山地</b><b>丘陵</b><b>台地</b><b>平原</b><b>海洋</b></div>
    <p>山區河段 → 河谷與平地 → 河口</p>
  </div>;
  if (kind === "pond") return <div className="u4-schematic" role="img" aria-label="台地上有農田與蓄雨水的埤塘，河面位在較低處。">
    <div className="u4-pond-art"><span>雨水</span><span>田地 · 埤塘</span><span>較低的河面</span></div>
  </div>;
  if (kind === "slope") return <div className="u4-schematic u4-evidence-bands">
    <span><b>河谷</b>溪流與旅館</span><span><b>豪雨後</b>溪水暴漲，溫泉區受損</span><span><b>調查後</b>辨認滑動區域</span>
  </div>;
  return <div className="u4-schematic u4-evidence-bands">
    <span><b>地下水的補充</b>部分雨水向下滲入土層</span><span><b>地下水的去向</b>農漁業以水井抽取地下水</span>
  </div>;
}

export function CardTool({ tool, recordKey, records, hintTarget, hintLink, onHint, onCheck,
  loadDraft = readDraft, persistDraft = saveDraft, cardHints }: {
  tool: Omit<Tool, "concept">; recordKey: string; records: AnswerRecord[]; hintTarget?: string;
  hintLink: (clueId: string) => ReactNode;
  onHint: (clueId: string) => void; onCheck: (placements: Record<string, string>, correct: boolean) => void;
  loadDraft?: typeof readDraft; persistDraft?: typeof saveDraft;
  cardHints?: Record<string, { hint: string; contrast?: string }>;
}) {
  const [draft, setDraft] = useState(() => loadDraft(recordKey, { placements: {} as Record<string, string> }));
  const placements = draft.placements;
  const [selected, setSelected] = useState("");
  const [placementNote, setPlacementNote] = useState("");
  const last = records.at(-1);
  const locked = Boolean(last?.correct);
  const checked: Record<string, string> = last ? JSON.parse(last.result ?? "{}") : {};
  const previous = records.at(-2);
  const individualHints = tool.kind === "group" || Boolean(cardHints);
  const prior: Record<string, string> = individualHints && previous ? JSON.parse(previous.result ?? "{}") : {};
  const [cardHelp, setCardHelp] = useState<{ attempt: string; card: string }>();
  const wrongCard = tool.cards.find((card) => (checked[card.id] ?? "") !== card.slot);
  const reviewed = Boolean(last && !last.correct);
  const ready = tool.slots.every((slot) => Object.values(placements).filter(value => value === slot.id).length === slot.count);
  const changed = tool.cards.some(card => placements[card.id] !== checked[card.id]);

  function update(next: Record<string, string>) {
    const value = { placements: next };
    setDraft(value);
    persistDraft(recordKey, value);
  }
  function place(id: string, slotId: string) {
    if (!id || locked || !tool.cards.some((card) => card.id === id)) return;
    const slot = tool.slots.find((item) => item.id === slotId);
    if (!slot) return;
    const next = { ...placements };
    const existing = Object.entries(next).filter(([card, dest]) => card !== id && dest === slotId);
    if (individualHints && existing.length >= slot.count) {
      setPlacementNote("這組已放滿。先把需要更換的卡片移回詞庫，再放入新卡。");
      return;
    }
    if (existing.length >= slot.count) delete next[existing[0][0]];
    next[id] = slotId;
    update(next);
    setSelected("");
    setPlacementNote("");
  }

  function remove(cardId: string) {
    const next = { ...placements };
    delete next[cardId];
    update(next);
    setPlacementNote("");
  }

  return <section className="u4-tool" aria-label={tool.title}>
    <h4>{tool.title}</h4>
    <p>{tool.instruction}</p>
    <p className="u4-tool-instruction">可拖曳，或先點詞卡，再點要放入的位置。</p>
    <div className="u4-bank" aria-label="待放入的卡片">
      {tool.cards.filter(card => !placements[card.id]).map(card => <button type="button" key={card.id}
        draggable={!locked} aria-pressed={card.id === selected} disabled={locked}
        onClick={() => setSelected(card.id === selected ? "" : card.id)}
        onDragStart={(e) => e.dataTransfer.setData("text/plain", card.id)}>
        {card.art && <Picture art={card.art} alt={card.text + "的地貌示意"} />}
        {card.text}
      </button>)}
    </div>
    <div className={tool.kind === "chain" ? "u4-slots u4-chain" : "u4-slots"}>
      {tool.slots.map((slot, i) => <div key={slot.id} className="u4-slot"
        onDragOver={(e) => { if (!locked) e.preventDefault(); }}
        onDrop={(e) => { e.preventDefault(); place(e.dataTransfer.getData("text/plain"), slot.id); }}>
        <strong>{tool.kind === "group" ? `第 ${i + 1} 組` : slot.label}</strong>
        {tool.kind === "group" && <small>{slot.label}</small>}
        {tool.cards.filter((card) => placements[card.id] === slot.id).map((card) => {
          const needsReview = individualHints && reviewed && checked[card.id] === slot.id && card.slot !== slot.id;
          const guidance = needsReview && (cardHints?.[card.clue] ?? shores.find(item => item.id === card.clue));
          const showHelp = guidance && last && cardHelp?.attempt === last.id && cardHelp?.card === card.id;
          return <div className={"u4-taken" + (needsReview ? " u4-card-review" : "")} key={card.id}>
            {card.art && <Picture art={card.art} alt={card.text + "的地貌示意"} />}
            <span>{card.text}</span>
            {guidance && last && <div className="u4-card-feedback">
              <small>這張卡再看一下</small>
              <button type="button" aria-expanded={Boolean(showHelp)} onClick={() => {
                setCardHelp(showHelp ? undefined : { attempt: last.id, card: card.id });
                if (!showHelp) onHint(card.clue);
              }}>看這張卡的提示</button>
              {showHelp && <div aria-live="polite">
                <p>{guidance.hint}{guidance.contrast && prior[card.id] && prior[card.id] !== card.slot && <><br />{guidance.contrast}</>}</p>
                {hintLink(card.clue)}
              </div>}
            </div>}
            {!locked && <button type="button" onClick={() => remove(card.id)} aria-label={`將 ${card.text} 移回詞庫`}>移回</button>}
          </div>;
        })}
        {!locked && <button type="button" className="u4-drop" disabled={!selected}
          onClick={() => place(selected, slot.id)} aria-label={`放入${tool.kind === "group" ? `第 ${i + 1} 組` : slot.label}`}>放入這裡</button>}
      </div>)}
    </div>
    {placementNote && <p role="status" className="u4-tool-feedback">{placementNote}</p>}
    <div className="u4-actions">
      {!locked && <button type="button" className="u4-button u4-gold" disabled={!ready || (reviewed && !changed)}
        onClick={() => onCheck(placements, tool.cards.every(card => (placements[card.id] ?? "") === card.slot))}>
        {reviewed ? "送出修正" : "檢查配置"}
      </button>}
      {reviewed && <button type="button" className="u4-button u4-tool-quiet" disabled={!Object.keys(placements).length}
        onClick={() => { update({}); setSelected(""); setPlacementNote(""); }}>清空配置重做</button>}
      {!individualHints && reviewed && wrongCard && <button type="button" className="u4-button u4-tool-quiet" onClick={() => onHint(wrongCard.clue)}>找提示線索</button>}
    </div>
    {last && (locked || reviewed) && <p role="status" className="u4-tool-feedback">
      <strong>第 {last.attempt ?? records.length} 次 · {locked ? "配置正確" : "再試一次"}</strong>
      {!locked && <><br />{individualHints ? "標了「這張卡再看一下」的卡片可以先點提示。其他卡片原位保留，調整後再送出。" : "想一想哪張卡需要換位置。你可以移回個別卡片，或清空後重做，再送出修正。"}</>}
    </p>}
    {!individualHints && hintTarget && reviewed && <div className="u4-hint" aria-live="polite">{tool.hint}{hintLink(hintTarget)}</div>}
  </section>;
}
