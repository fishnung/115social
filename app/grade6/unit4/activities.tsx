import { useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";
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
  const submitInFlight = useRef(false);
  const drag = useRef<{ word: string; x: number; y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [floating, setFloating] = useState<{ word: string; x: number; y: number }>();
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

  function returnWord(wordId: string) {
    if (locked || !placement[wordId]) return;
    const next = { ...placement };
    delete next[wordId];
    update(next);
  }

  function wordControls(word: string) {
    return {
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (event.button !== 0) return;
        suppressClick.current = false;
        drag.current = { word, x: event.clientX, y: event.clientY, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        const state = drag.current;
        if (!state || state.word !== word || (!state.moved && Math.hypot(event.clientX - state.x, event.clientY - state.y) < 7)) return;
        state.moved = true;
        setFloating({ word, x: event.clientX, y: event.clientY });
      },
      onPointerUp(event: PointerEvent<HTMLButtonElement>) {
        const state = drag.current;
        drag.current = null;
        setFloating(undefined);
        if (!state || (!state.moved && Math.hypot(event.clientX - state.x, event.clientY - state.y) < 7)) return;
        suppressClick.current = true;
        const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-civ-drop]");
        if (target?.dataset.civTool !== tool.id) return;
        if (target.dataset.civDrop === "bank") returnWord(word);
        else if (target.dataset.civDrop) place(word, target.dataset.civDrop);
      },
      onPointerCancel() { drag.current = null; setFloating(undefined); },
      onClick() {
        if (suppressClick.current) { suppressClick.current = false; return; }
        setPicked(picked === word ? "" : word);
        setNotice("");
      },
    };
  }

  function renderSlot(slot: Tool["slots"][number]) {
    return <div className="civ-slot" data-civ-tool={tool.id} data-civ-drop={slot.id}>
      <b>{slot.label}</b>
      {tool.words.filter(word => placement[word.id] === slot.id).map(word => {
        const wrong = last && !locked && checked[word.id] === slot.id && word.target !== slot.id;
        const source = word.source;
        return <div className={"civ-placed" + (wrong ? " civ-misplaced" : "")} key={word.id}>
          {locked ? <span>{word.text}</span> : <button type="button" className="civ-move-word"
            aria-pressed={picked === word.id} {...wordControls(word.id)}>{word.text}</button>}
          {wrong && source && <div className="civ-tool-hint">
            <button className="u4-text-button" type="button" onClick={() => {
              onHint(word.id, 2, source);
              openCard(source);
            }}>{cardTitle(source)}</button>
          </div>}
          {!locked && <button type="button" aria-label={`移回「${word.text}」`} onClick={() => returnWord(word.id)}>移回</button>}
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
      <div className="civ-gov-topic">行人安全問題</div>
      <div className="civ-gov-row">{tool.slots.slice(0, 2).map(slot => <div key={slot.id}>{renderSlot(slot)}</div>)}</div>
      <p className="civ-cooperate"><span aria-hidden="true">↔</span> 中央與地方分工合作、協調推動</p>
      <div className="civ-gov-row">{tool.slots.slice(2).map(slot => <div key={slot.id}>
        {renderSlot(slot)}
        {slot.id === "legislature" && <small>立法院監督中央施政；地方議會監督地方施政。</small>}
      </div>)}</div>
      <div className="civ-destination"><b>另外一項職能｜司法審判</b><small>遇到須由法院審理的具體案件，法院依法審判。道路改善則由權責行政機關執行。</small></div>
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
    {!locked && <p>點選詞卡後放入或移回，也可以拖到另一格或拖回詞庫。{tool.end && "三張用不到的詞卡可留在詞庫。"}</p>}
    {!locked && <div className="civ-bank" role="group" aria-label="詞卡庫" data-civ-tool={tool.id} data-civ-drop="bank">
      {tool.words.filter(word => !placement[word.id]).map(word => <button type="button" className="civ-move-word"
        key={word.id} aria-pressed={picked === word.id} {...wordControls(word.id)}>{word.text}</button>)}
      {Object.keys(placement).length > 0 && <button type="button" className="civ-return" disabled={!picked || !placement[picked]}
        onClick={() => returnWord(picked)}>移回詞庫</button>}
    </div>}
    {diagram}
    {floating && <div className="civ-floating" aria-hidden="true" style={{ left: floating.x, top: floating.y }}>
      {tool.words.find(word => word.id === floating.word)?.text}
    </div>}
    <div className="u4-actions">
      {!locked && <button className="u4-button" type="button" disabled={!ready || Boolean(last && !changed)}
        onClick={() => {
          if (submitInFlight.current) return;
          submitInFlight.current = true;
          const correct = tool.words.every(word => placement[word.id] === word.target);
          onSubmit(placement, correct);
          queueMicrotask(() => { submitInFlight.current = false; });
        }}>{last ? "檢查修正結果" : "檢查我的整理"}</button>}
      {notice && <p role="status">{notice}</p>}
    </div>
    {last && <p className={locked ? "u4-feedback u4-ok" : "u4-feedback"} role="status">
      第 {last.attempt} 次 · {locked ? "整理正確" : tool.id === "rights-venn"
        ? "標示的詞卡可以再想一想。點資料卡標題回看線索，修正後就能閱讀路燈案例。"
        : "標示的詞卡可以再想一想。你可以回看資料後修正，也可以先繼續。"}
    </p>}
  </section>;
}
