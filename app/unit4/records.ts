import type { Concept } from "./content";

export type Mode = "pre" | "post";
export type EventType = "resource_open" | "resource_revisit" | "answer" | "hint" | "task_complete" | "stage_complete";
export type LearningEvent<Unit extends string = "G5U4", Topic extends string = Concept> = {
  id: string;
  unitId: Unit;
  studentKey: string;
  stage: Mode;
  taskId: string;
  conceptId?: Topic;
  type: EventType;
  itemId?: string;
  result?: string;
  correct?: boolean;
  attempt?: number;
  hintUsed?: boolean;
  at: string;
};
export type EventInput<Topic extends string = Concept> = Omit<LearningEvent<string, Topic>, "id" | "unitId" | "studentKey" | "stage" | "at">;
const syncEndpoint: string = "https://script.google.com/macros/s/AKfycbyNs2y4gw1eUBnccf26ZiWjnuK4zjKKlOUnX6j0QfZZiQsDCFO8oRDhgEixxnsxeSeESQ/exec";
export const unit4SheetsEndpoint = syncEndpoint;

export function createUnitRecords<Unit extends string, Topic extends string>(unitId: Unit, endpoint: string, storageKey: string = unitId) {
  const eventPrefix = `115social:${storageKey}:event:`;
  const receiptPrefix = `115social:${storageKey}:receipt:`;
  const draftPrefix = `115social:${storageKey}:draft:`;
  const syncConfigured = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint);
  const unitStorageEvent = unitId.toLowerCase() + "-storage-change";
  type StoredEvent = LearningEvent<Unit, Topic>;

  function readEvents(studentKey?: string): StoredEvent[] {
    const prefix = eventPrefix + (studentKey ? studentKey + ":" : "");
    const result: StoredEvent[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(prefix)) continue;
      try {
        const saved = JSON.parse(localStorage.getItem(key) ?? "null") as StoredEvent | StoredEvent[] | null;
        for (const event of Array.isArray(saved) ? saved : [saved]) {
          if (event?.unitId === unitId) result.push(event);
        }
      } catch { /* A damaged entry does not prevent reading the others. */ }
    }
    return result.sort((a, b) => a.at.localeCompare(b.at) || (a.attempt ?? 0) - (b.attempt ?? 0) || a.id.localeCompare(b.id));
  }

  function saveEvents(studentKey: string, stage: Mode, inputs: EventInput<Topic>[]) {
    if (!inputs.length) return;
    // One submission shares an ID prefix and each answer has an independent ID.
    const submission = crypto.randomUUID();
    const at = new Date().toISOString();
    const entries = inputs.map((input, i): StoredEvent => {
      const id = `${submission}-${String(i).padStart(2, "0")}`;
      return { ...input, id, studentKey, stage, unitId, at };
    });
    localStorage.setItem(eventPrefix + studentKey + ":" + submission, JSON.stringify(entries));
    window.dispatchEvent(new Event(unitStorageEvent));
  }

  function readDraft<T>(key: string, fallback: T): T {
    try { return JSON.parse(localStorage.getItem(draftPrefix + key) ?? "null") as T ?? fallback; }
    catch { return fallback; }
  }

  function saveDraft<T>(key: string, value: T) {
    try { localStorage.setItem(draftPrefix + key, JSON.stringify(value)); }
    catch { /* An unsent draft remains usable in memory. Confirmed answers use saveEvents. */ }
  }

  function pendingEvents(studentKey?: string) {
    return readEvents(studentKey).filter((entry) => localStorage.getItem(receiptPrefix + entry.id) !== "1");
  }

  function allowedReceiptOrigin(origin: string) {
    return /^https:\/\/(?:script\.google\.com|script\.googleusercontent\.com|[a-z0-9-]+-script\.googleusercontent\.com)$/.test(origin);
  }

  function sendBatch(events: StoredEvent[]) {
    return new Promise<string[]>((resolve, reject) => {
      const nonce = crypto.randomUUID();
      const frame = document.createElement("iframe");
      const form = document.createElement("form");
      const field = document.createElement("input");
      const expected = new Set(events.map((event) => event.id));
      frame.name = unitId.toLowerCase() + "-" + nonce;
      frame.title = "第四單元同步回執";
      frame.hidden = true;
      form.hidden = true;
      form.action = endpoint;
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
  async function flushEvents() {
    if (!syncConfigured || busy || !navigator.onLine) return;
    busy = true;
    try {
      let batch: StoredEvent[];
      while ((batch = pendingEvents().slice(0, 20)).length > 0) {
        const ids = await sendBatch(batch);
        ids.forEach((id) => localStorage.setItem(receiptPrefix + id, "1"));
        window.dispatchEvent(new Event(unitStorageEvent));
      }
    } finally {
      busy = false;
    }
  }
  return { readEvents, saveEvents, readDraft, saveDraft, pendingEvents, flushEvents, syncConfigured, unitStorageEvent };
}

export const { readEvents, saveEvents, readDraft, saveDraft, pendingEvents, flushEvents, syncConfigured, unitStorageEvent } =
  createUnitRecords<"G5U4", Concept>("G5U4", syncEndpoint);

export function clearLocalTestRecords() {
  const student = "501-99";
  const prefix = "115social:G5U4:";
  const eventKeys = `${prefix}event:${student}:`;
  const draftKeys = [`${prefix}draft:${student}:`, `${prefix}draft:${student}pre`, `${prefix}draft:${student}post`];
  const receipts = new Set(readEvents(student).map(event => `${prefix}receipt:${event.id}`));
  const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index));
  for (const key of keys) {
    if (key && (key.startsWith(eventKeys) || draftKeys.some(start => key.startsWith(start)) || receipts.has(key))) {
      localStorage.removeItem(key);
    }
  }
}
