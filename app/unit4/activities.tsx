import { useState } from "react";
import type { ReactNode } from "react";
import type { Choice, Tool } from "./content";
import type { LearningEvent } from "./records";
import { readDraft, saveDraft } from "./records";

export function ChoiceBlock({ question, records, retryFeedback, onAnswer, onHint, hinted, children }: {
  question: Choice; records: LearningEvent[]; retryFeedback?: string;
  onAnswer: (answer: number) => void; onHint?: () => void; hinted?: boolean; children?: ReactNode;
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
    {hinted && !correct && <p className="u4-hint">{question.hint}</p>}
  </fieldset>;
}

export function Picture({ art, alt, eager = false }: { art: string; alt: string; eager?: boolean }) {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return <img className="u4-picture" src={base + "/unit4/" + art + ".jpg"} alt={alt}
    loading={eager ? "eager" : "lazy"} width="840" height="530" />;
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

export function CardTool({ tool, recordKey, records, hinted, onHint, onCheck, allowRepeat }: {
  tool: Tool; recordKey: string; records: LearningEvent[]; hinted: boolean;
  allowRepeat?: boolean;
  onHint: (clueId: string) => void; onCheck: (placements: Record<string, string>, correct: boolean) => void;
}) {
  const [draft, setDraft] = useState(() => readDraft(recordKey, { placements: {} as Record<string, string>, base: "" }));
  const placements = draft.placements;
  const [selected, setSelected] = useState("");
  const last = records.at(-1);
  const locked = Boolean(last?.correct && (!allowRepeat || draft.base !== last.id));
  const checked: Record<string, string> = last ? JSON.parse(last.result ?? "{}") : {};
  const wrongCard = tool.cards.find((card) => (checked[card.id] ?? "") !== card.slot);
  const reviewed = Boolean(last && !last.correct);
  const ready = tool.slots.every((slot) => Object.values(placements).filter(value => value === slot.id).length === slot.count);
  const changed = tool.cards.some(card => placements[card.id] !== checked[card.id]);

  function update(next: Record<string, string>, base = draft.base) {
    const value = { placements: next, base };
    setDraft(value);
    saveDraft(recordKey, value);
  }
  function place(id: string, slotId: string) {
    if (!id || locked || !tool.cards.some((card) => card.id === id)) return;
    const slot = tool.slots.find((item) => item.id === slotId);
    if (!slot) return;
    const next = { ...placements };
    const existing = Object.entries(next).filter(([card, dest]) => card !== id && dest === slotId);
    if (existing.length >= slot.count) delete next[existing[0][0]];
    next[id] = slotId;
    update(next);
    setSelected("");
  }

  function remove(cardId: string) {
    const next = { ...placements };
    delete next[cardId];
    update(next);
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
        {tool.cards.filter((card) => placements[card.id] === slot.id).map((card) =>
          <div className="u4-taken" key={card.id}>
            {card.art && <Picture art={card.art} alt={card.text + "的地貌示意"} />}
            <span>{card.text}</span>
            {!locked && <button type="button" onClick={() => remove(card.id)} aria-label={`將 ${card.text} 移回詞庫`}>移回</button>}
          </div>)}
        {!locked && <button type="button" className="u4-drop" disabled={!selected}
          onClick={() => place(selected, slot.id)} aria-label={`放入${tool.kind === "group" ? `第 ${i + 1} 組` : slot.label}`}>放入這裡</button>}
      </div>)}
    </div>
    <div className="u4-actions">
      {!locked && <button type="button" className="u4-button u4-gold" disabled={!ready || (reviewed && !changed)}
        onClick={() => onCheck(placements, tool.cards.every(card => (placements[card.id] ?? "") === card.slot))}>
        {reviewed ? "送出修正" : "檢查配置"}
      </button>}
      {reviewed && <button type="button" className="u4-button u4-tool-quiet" disabled={!Object.keys(placements).length}
        onClick={() => { update({}); setSelected(""); }}>清空配置重做</button>}
      {locked && last && allowRepeat && <button type="button" className="u4-button u4-tool-quiet" onClick={() => update({}, last.id)}>再做一次</button>}
      {reviewed && wrongCard && <button type="button" className="u4-button u4-tool-quiet" onClick={() => onHint(wrongCard.clue)}>找提示線索</button>}
    </div>
    {last && (locked || reviewed) && <p role="status" className="u4-tool-feedback">
      <strong>第 {last.attempt ?? records.length} 次 · {locked ? "配置正確" : "再試一次"}</strong>
      {!locked && <><br />想一想哪張卡需要換位置。你可以移回個別卡片，或清空後重做，再送出修正。</>}
    </p>}
    {hinted && reviewed && <p className="u4-tool-feedback">{tool.hint}</p>}
  </section>;
}
