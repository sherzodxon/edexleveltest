/**
 * Grading. Pure and self-contained so it can move to a server route unchanged:
 * the client would send { subjectId, questionIds + optionOrder, answers } and the server
 * would rebuild TestQuestion[] from the bank and call buildResult.
 */
import type { Band, Subject } from "@/lib/data/schema";
import type { Answers, Grade, TestQuestion, TestResult, TopicScore } from "./types";

// Multiply first: (29 / 100) * 100 = 28.999…, which would drop a band at the boundary.
const pct = (correct: number, total: number) => (total === 0 ? 0 : (correct * 100) / total);

export function grade(questions: readonly TestQuestion[], answers: Answers, withTopics = true): Grade {
  let correct = 0;
  const topics = new Map<string, { correct: number; total: number }>();

  for (const q of questions) {
    const ok = answers[q.id] === q.answer;
    if (ok) correct++;
    if (withTopics && q.topic) {
      const t = topics.get(q.topic) ?? { correct: 0, total: 0 };
      t.total++;
      if (ok) t.correct++;
      topics.set(q.topic, t);
    }
  }

  const byTopic: TopicScore[] = [...topics].map(([topic, t]) => ({ topic, ...t, percent: pct(t.correct, t.total) }));
  return { correct, total: questions.length, percent: pct(correct, questions.length), byTopic };
}

/** Highest band whose `min` <= percent. Bands need not be sorted. */
export function resolveBand(bands: readonly Band[], percent: number): { band: Band; index: number } {
  if (bands.length === 0) throw new Error("resolveBand: no bands");
  const sorted = bands.map((band, index) => ({ band, index })).sort((a, b) => a.band.min - b.band.min);
  let hit = sorted[0];
  for (const b of sorted) if (percent >= b.band.min) hit = b;
  return hit;
}

export function buildResult(
  subject: Pick<Subject, "id" | "mode" | "bands">,
  questions: readonly TestQuestion[],
  answers: Answers,
  time: { startedAt: number; finishedAt: number },
): TestResult {
  // Topic breakdown is a TECH-only feature; empty when no question has a topic.
  const g = grade(questions, answers, subject.mode === "TECH");
  const { band, index } = resolveBand(subject.bands, g.percent);
  const sorted = [...subject.bands].sort((a, b) => a.min - b.min);
  const nextBand = sorted.find((b) => b.min > band.min) ?? null;

  return {
    ...g,
    subjectId: subject.id,
    mode: subject.mode,
    band,
    bandIndex: index,
    nextBand,
    toNext: nextBand ? Math.max(0, nextBand.min - g.percent) : 0,
    unanswered: questions.filter((q) => answers[q.id] === undefined).length,
    startedAt: time.startedAt,
    finishedAt: time.finishedAt,
    durationSec: Math.max(0, Math.round((time.finishedAt - time.startedAt) / 1000)),
  };
}
