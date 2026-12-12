import { createUnitRecords, unit4SheetsEndpoint } from "../../unit4/records";
import type { EventInput as UnitEventInput, LearningEvent as UnitLearningEvent } from "../../unit4/records";
import type { Concept } from "./content";

export type { Mode } from "../../unit4/records";
export type EventInput = UnitEventInput<Concept>;
export type LearningEvent = UnitLearningEvent<"G6U4", Concept>;

const sheetsEnabled = process.env.NEXT_PUBLIC_G6U4_SHEETS_SYNC === "1";
export const {
  readEvents, saveEvents, readDraft, saveDraft, pendingEvents, flushEvents, syncConfigured, unitStorageEvent,
} = createUnitRecords<"G6U4", Concept>("G6U4",
  sheetsEnabled ? unit4SheetsEndpoint : "", sheetsEnabled ? "G6U4" : "G6U4-preview");
