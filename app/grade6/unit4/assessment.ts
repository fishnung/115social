import type { Concept, Question, Station } from "./content";
import type { LearningEvent } from "./records";

export type Round = {
  number: number;
  core: string[];
  scenario: string[];
  options: Record<string, number[]>;
  values: Record<string, number>;
};

export const passingScore = 80;

export function meetsPassingScore(points: number, total: number) {
  return points * 100 >= passingScore * total;
}

export function scorePercent(points: number, total: number) {
  return Math.round(points * 100 / total);
}

function reorder<T>(order: T[]) {
  const result = [...order];
  for (let index = result.length - 1; index > 0; index--) {
    const selected = Math.floor(Math.random() * (index + 1));
    [result[index], result[selected]] = [result[selected], result[index]];
  }
  if (result.length > 1 && result.every((value, index) => value === order[index])) result.push(result.shift()!);
  return result;
}

export function createRound(number: number, core: Question[], scenario: Question[], previous?: Round): Round {
  const order = (items: Question[], last?: string[]) => number > 1
    ? reorder(last ?? items.map(item => item.id)) : items.map(item => item.id);
  return {
    number, core: order(core, previous?.core), scenario: order(scenario, previous?.scenario),
    options: Object.fromEntries([...core, ...scenario].map(question => [question.id,
      number > 1 ? reorder(previous?.options[question.id] ?? [0, 1, 2]) : [0, 1, 2]])),
    values: {},
  };
}

export function getRoundResults(events: LearningEvent[], questions: Question[]) {
  const ids = new Set(questions.map(question => question.id));
  const byRound = new Map<number, Map<string, LearningEvent>>();
  for (const event of events) {
    if (event.type !== "answer" || !event.attempt || !event.itemId || !ids.has(event.itemId) ||
      (event.taskId !== "core" && event.taskId !== "scenario")) continue;
    const answers = byRound.get(event.attempt) ?? new Map<string, LearningEvent>();
    if (!answers.has(event.itemId)) answers.set(event.itemId, event);
    byRound.set(event.attempt, answers);
  }
  const results = [...byRound].sort(([left], [right]) => left - right)
    .filter(([, answers]) => answers.size === questions.length)
    .map(([number, answers]) => ({
      number, answers, points: [...answers.values()].filter(answer => answer.correct).length,
      date: [...answers.values()].at(-1)!.at,
    }));
  return {
    results,
    firstPassingRound: results.find(round => meetsPassingScore(round.points, questions.length)),
    bestPoints: results.reduce((best, round) => Math.max(best, round.points), 0),
    lastRecorded: Math.max(0, ...byRound.keys()), firstAnswers: byRound.get(1),
  };
}

export function stationResult(results: ReturnType<typeof getRoundResults>["results"], questions: Question[], concept: Concept) {
  const items = questions.filter(question => question.concept === concept);
  const points = results.reduce((total, round) => total + items.filter(item => round.answers.get(item.id)?.correct).length, 0);
  return { points, total: items.length * results.length };
}

export function explorationResult(events: LearningEvent[], station: Station) {
  const tools = new Set(station.tools.map(tool => tool.id));
  // Include submissions made before the public services tool was removed.
  if (station.id === "duties") tools.add("service-flow");
  const attempts = events.filter(event => event.stage === "pre" && event.type === "answer" &&
    event.taskId === station.id && event.itemId && tools.has(event.itemId));
  return { points: attempts.filter(event => event.correct === true).length, total: attempts.length };
}
