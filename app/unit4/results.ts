import { challenge, names, stations } from "./content.ts";
import type { LearningEvent, Mode } from "./records.ts";

export const passingScore = 80;
export const checkCount = stations.reduce((total, station) => total + station.checks.length, 0);

export function formatScore(score: number) {
  return score.toLocaleString("zh-TW", { maximumFractionDigits: 2 });
}

export function learningResults(events: LearningEvent[], mode: Mode) {
  const latest = new Map<string, LearningEvent>();
  const attempts = new Map<string, { correct: number; total: number }>();
  for (const event of events) {
    if (event.stage !== mode || event.type !== "answer" || !event.itemId) continue;
    latest.set(event.itemId, event);
    const count = attempts.get(event.itemId) ?? { correct: 0, total: 0 };
    count.total++;
    if (event.correct === true) count.correct++;
    attempts.set(event.itemId, count);
  }
  const correctCount = (items: { id: string }[]) => items.filter(item => latest.get(item.id)?.correct === true).length;
  const stationsResults = stations.map((station, index) => {
    const checks = station.checks;
    const concepts = new Set(checks.map(choice => choice.concept));
    const items = mode === "pre"
      ? [...station.tools, ...(station.id === "coast" ? names : [])]
      : [...challenge.filter(choice => concepts.has(choice.concept)), ...checks];
    const counts = items.map(item => attempts.get(item.id));
    return {
      id: station.id, label: station.title, number: index + 1,
      correct: counts.reduce((total, count) => total + (count?.correct ?? 0), 0),
      total: counts.reduce((total, count) => total + (count?.total ?? 0), 0),
    };
  });
  const challengeCorrect = correctCount(challenge);
  const checksCorrect = correctCount(stations.flatMap(station => station.checks));
  const score = 100 * (challengeCorrect + checksCorrect) / (challenge.length + checkCount);
  return { stations: stationsResults, score, passed: score >= passingScore, challengeCorrect, checksCorrect };
}

export type LearningResults = ReturnType<typeof learningResults>;
