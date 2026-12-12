import { useRef, useState } from "react";
import type { DragEvent, ReactNode } from "react";
import type { Tool } from "./content";
import type { LearningEvent } from "./records";
import { readDraft, saveDraft } from "./records";

type Placement = Record<string, string>;

export function ConceptTool({ tool, recordKey, attempts, onSubmit, onHint, openCard, cardTitle }: {
  tool: Tool; recordKey: string; attempts: LearningEvent[];
  onSubmit: (placement: Placement, correct: boolean) => boolean;
  onHint: (wordId: string, level: number, source: string) => void;
  openCard: (id: string) => void;
  cardTitle: (id: string) => string | undefined;
}) {
  const last = attempts.at(-1);
  const checked: Placement = last ? JSON.parse(last.result ?? "{}") : {};
  const [placement, setPlacement] = useState<Placement>(() => readDraft(recordKey, checked));
  const [picked, setPicked] = useState("");
  const [notice, setNotice] = useState("");
  const [hints, setHints] = useState<Record<string, number>>({});
  const submitInFlight = useRef(false);
  const locked = last?.correct === true;
  const ready = tool.kind === "venn" ? tool.words.every(word => placement[word.id])
    : tool.slots.every(slot => Object.values(placement).includes(slot.id));
  const changed = tool.words.some(word => placement[word.id] !== checked[word.id]);

  function update(next: Placement) {
    setPlacement(next);
    saveDraft(recordKey, next);
    setPicked("");
    setNotice("");
  }

  function place(wordId: string, slotId: string) {
    if (locked || !tool.words.some(word => word.id === wordId) || !tool.slots.some(slot => slot.id === slotId)) return;
    const occupied = Object.entries(placement).some(([id, target]) => id !== wordId && target === slotId);
    if (tool.kind !== "venn" && occupied) {
      setNotice("這格已有詞卡。先移回原本的詞卡，再放入新的詞卡。");
      return;
    }
    update({ ...placement, [wordId]: slotId });
  }

  function setNextHint(wordId: string, source: string) {
    const level = Math.min((hints[wordId] ?? 0) + 1, 3);
    setHints({ ...hints, [wordId]: level });
    onHint(wordId, level, source);
  }

  function renderSlot(slot: Tool["slots"][number]) {
    const acceptDrop = (event: DragEvent) => { event.preventDefault(); place(event.dataTransfer.getData("text/plain"), slot.id); };
    return <div className="civ-slot" onDragOver={event => { if (!locked) event.preventDefault(); }} onDrop={acceptDrop}>
      <b>{slot.label}</b>
      {tool.words.filter(word => placement[word.id] === slot.id).map(word => {
        const wrong = last && !locked && checked[word.id] === slot.id && word.target !== slot.id;
        const level = hints[word.id] ?? 0;
        const source = word.source;
        return <div className={"civ-placed" + (wrong ? " civ-misplaced" : "")} key={word.id}>
          <span>{word.text}</span>
          {wrong && source && <div className="civ-tool-hint">
            <b>這張卡再想一想</b>
            {level >= 1 && <p>{tool.kind === "venn" ? "比較這項線索適用於哪一側，或是否屬於共同點。" : "先讀這一格的意思和箭頭方向，再檢查詞卡能否接得上。"}</p>}
            {level >= 2 && <button type="button" onClick={() => openCard(source)}>回看「{cardTitle(source)}」</button>}
            {level >= 3 && word.hint && <p>{word.hint}</p>}
            {level < 3 && <button type="button" onClick={() => setNextHint(word.id, source)}>
              {["看思考提示", "找相關資料卡", "看更明確的線索"][level]}
            </button>}
          </div>}
          {!locked && <button type="button" aria-label={`移回「${word.text}」`} onClick={() => {
            const next = { ...placement };
            delete next[word.id];
            update(next);
          }}>移回</button>}
        </div>;
      })}
      {!locked && <button type="button" className="civ-drop" disabled={!picked} aria-label={"放入" + slot.label}
        onClick={() => place(picked, slot.id)}>放入這裡</button>}
    </div>;
  }

  let diagram: ReactNode;
  if (tool.kind === "venn") {
    diagram = <div className="civ-venn" aria-label={tool.title}>
      <span className="civ-circle civ-left" aria-hidden="true" /><span className="civ-circle civ-right" aria-hidden="true" />
      {tool.slots.map(slot => <div className={"civ-venn-" + slot.id} key={slot.id}>{renderSlot(slot)}</div>)}
    </div>;
  } else if (tool.kind === "government") {
    diagram = <div className="civ-government">
      {tool.slots.map((slot, index) => <div className="civ-government-link" key={slot.id}>
        {renderSlot(slot)}
        <span className="civ-arrow" aria-label="關聯對象">→</span>
        <div className="civ-destination">{slot.relation}{index === 2 && <small>立法院對中央施政；市議會對地方施政</small>}</div>
      </div>)}
      <p className="civ-cooperate"><b>中央與地方行政機關</b><span aria-hidden="true">↔</span> 分工合作</p>
    </div>;
  } else {
    diagram = <div className="civ-flow">
      {tool.slots.map(slot => <div key={slot.id}>
        {renderSlot(slot)}
        {slot.relation && <div className="civ-flow-link"><span aria-hidden="true">↓</span>{slot.relation}</div>}
      </div>)}
      {tool.end && <div className="civ-destination">{tool.end}</div>}
    </div>;
  }

  return <section className={"civ-tool civ-tool-" + tool.kind} aria-label={tool.title}>
    <h3>{tool.title}</h3>
    <p>選一張詞卡，再選位置。也可以拖曳。{tool.end && "三張用不到的詞卡可留在詞庫。"}</p>
    {!locked && <div className="civ-bank" role="group" aria-label="詞卡庫">
      {tool.words.filter(word => !placement[word.id]).map(word => <button type="button" key={word.id} draggable
        onDragStart={event => event.dataTransfer.setData("text/plain", word.id)} aria-pressed={picked === word.id}
        onClick={() => { setPicked(word.id === picked ? "" : word.id); setNotice(""); }}>{word.text}</button>)}
    </div>}
    {diagram}
    <div className="u4-actions">
      {!locked && <button className="u4-button" type="button" disabled={!ready || Boolean(last && !changed)}
        onClick={() => {
          if (submitInFlight.current) return;
          submitInFlight.current = true;
          const correct = tool.words.every(word => placement[word.id] === word.target);
          if (onSubmit(placement, correct)) setHints({});
          queueMicrotask(() => { submitInFlight.current = false; });
        }}>{last ? "檢查修正結果" : "檢查我的整理"}</button>}
      {notice && <p role="status">{notice}</p>}
    </div>
    {last && <p className={locked ? "u4-feedback u4-ok" : "u4-feedback"} role="status">
      第 {last.attempt} 次 · {locked ? "整理正確" : "標示的詞卡可以再想一想。你可以回看資料後修正，也可以先繼續。"}
    </p>}
  </section>;
}
