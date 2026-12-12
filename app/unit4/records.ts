import type { Concept } from "./content";

export type Mode = "pre" | "post";
export type EventType = "resource_open" | "resource_revisit" | "answer" | "hint" | "task_complete" | "stage_complete";
export type LearningEvent = {
  id: string;
  unitId: "G5U4";
  studentKey: string;
  stage: Mode;
  taskId: string;
  conceptId?: Concept;
  type: EventType;
  itemId?: string;
  result?: string;
  correct?: boolean;
  attempt?: number;
  hintUsed?: boolean;
  at: string;
};
export type EventInput = Omit<LearningEvent, "id" | "unitId" | "studentKey" | "stage" | "at">;
const eventPrefix = "115social:G5U4:event:";
const receiptPrefix = "115social:G5U4:receipt:";
const draftPrefix = "115social:G5U4:draft:";
const syncEndpoint: string = "https://script.google.com/macros/s/AKfycbyNs2y4gw1eUBnccf26ZiWjnuK4zjKKlOUnX6j0QfZZiQsDCFO8oRDhgEixxnsxeSeESQ/exec";
export const syncConfigured = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(syncEndpoint);
export const unitStorageEvent = "g5u4-storage-change";

export function readEvents(studentKey?: string): LearningEvent[] {
  const prefix = eventPrefix + (studentKey ? studentKey + ":" : "");
  const result: LearningEvent[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(prefix)) continue;
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null") as LearningEvent | LearningEvent[] | null;
      for (const event of Array.isArray(saved) ? saved : [saved]) {
        if (event?.unitId === "G5U4") result.push(event);
      }
    } catch { /* A damaged entry does not prevent reading the others. */ }
  }
  return result.sort((a, b) => a.at.localeCompare(b.at) || (a.attempt ?? 0) - (b.attempt ?? 0) || a.id.localeCompare(b.id));
}

export function saveEvents(studentKey: string, stage: Mode, inputs: EventInput[]) {
  if (!inputs.length) return;
  // One submission shares an ID prefix and each answer has an independent ID.
  const submission = crypto.randomUUID();
  const at = new Date().toISOString();
  const entries = inputs.map((input, i): LearningEvent => {
    const id = `${submission}-${String(i).padStart(2, "0")}`;
    return { ...input, id, studentKey, stage, unitId: "G5U4", at };
  });
  localStorage.setItem(eventPrefix + studentKey + ":" + submission, JSON.stringify(entries));
  window.dispatchEvent(new Event(unitStorageEvent));
}

export function readDraft<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(draftPrefix + key) ?? "null") as T ?? fallback; }
  catch { return fallback; }
}

export function saveDraft<T>(key: string, value: T) {
  try { localStorage.setItem(draftPrefix + key, JSON.stringify(value)); }
  catch { /* An unsent draft remains usable in memory. Confirmed answers use saveEvents. */ }
}

export function pendingEvents(studentKey?: string) {
  return readEvents(studentKey).filter((entry) => localStorage.getItem(receiptPrefix + entry.id) !== "1");
}

function allowedReceiptOrigin(origin: string) {
  return /^https:\/\/(?:script\.google\.com|script\.googleusercontent\.com|[a-z0-9-]+-script\.googleusercontent\.com)$/.test(origin);
}

function sendBatch(events: LearningEvent[]) {
  return new Promise<string[]>((resolve, reject) => {
    const nonce = crypto.randomUUID();
    const frame = document.createElement("iframe");
    const form = document.createElement("form");
    const field = document.createElement("input");
    const expected = new Set(events.map((event) => event.id));
    frame.name = "g5u4-" + nonce;
    frame.title = "第四單元同步回執";
    frame.hidden = true;
    form.hidden = true;
    form.action = syncEndpoint;
    form.method = "POST";
    form.target = frame.name;
    field.type = "hidden";
    field.name = "payload";
    field.value = JSON.stringify({ version: 1, origin: window.location.origin, nonce, events });
    form.append(field);
    function cleanup() {
      window.clearTimeout(timeout);
      window.removeEventListener("message", receive);
      form.remove();
      frame.remove();
    }
    function receive(message: MessageEvent) {
      const data = message.data;
      if (!allowedReceiptOrigin(message.origin) || data?.kind !== "g5u4-receipt" || data.nonce !== nonce) return;
      cleanup();
      if (data.ok === true && Array.isArray(data.ids) && data.ids.length === expected.size &&
        new Set(data.ids).size === expected.size && data.ids.every((id: string) => expected.has(id))) resolve(data.ids);
      else reject(new Error("寫入未取得完整回執"));
    }
    const timeout = window.setTimeout(() => { cleanup(); reject(new Error("等待回執逾時")); }, 18000);
    window.addEventListener("message", receive);
    document.body.append(frame, form);
    form.submit();
  });
}

let busy = false;
export async function flushEvents() {
  if (!syncConfigured || busy || !navigator.onLine) return;
  busy = true;
  try {
    let batch: LearningEvent[];
    while ((batch = pendingEvents().slice(0, 20)).length > 0) {
      const ids = await sendBatch(batch);
      ids.forEach((id) => localStorage.setItem(receiptPrefix + id, "1"));
      window.dispatchEvent(new Event(unitStorageEvent));
    }
  } finally {
    busy = false;
  }
}
