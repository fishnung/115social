import { createUnitRecords } from "../../unit4/records";
import type { EventInput as UnitEventInput, LearningEvent as UnitLearningEvent } from "../../unit4/records";
import type { Concept } from "./content";

export type { Mode } from "../../unit4/records";
export type EventInput = UnitEventInput<Concept>;
export type LearningEvent = UnitLearningEvent<"G6U4", Concept>;

const endpoint = process.env.NEXT_PUBLIC_G6U4_SHEETS_ENDPOINT ?? "";
const sheetsEnabled = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint);
export const {
  readEvents, saveEvents, readDraft, saveDraft, pendingEvents, flushEvents, syncConfigured, unitStorageEvent,
} = createUnitRecords<"G6U4", Concept>("G6U4",
  sheetsEnabled ? endpoint : "", sheetsEnabled ? "G6U4-four-stations" : "G6U4-four-stations-preview");
