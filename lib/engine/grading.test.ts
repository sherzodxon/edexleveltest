import { describe, expect, it } from "vitest";
import { getSubject } from "@/lib/data";
import type { Subject } from "@/lib/data/schema";
import { buildResult, grade, resolveBand } from "./grading";
import type { Answers, TestQuestion } from "./types";

function subject(id: string): Subject {
  const s = getSubject(id);
  if (!s) throw new Error(`no subject ${id}`);
  return s;
}

/** n questions, correct option always 0; the first `correct` are answered right, rest wrong. */
function sheet(n: number, correct: number, topic?: (i: number) => string | undefined) {
  const questions: TestQuestion[] = Array.from({ length: n }, (_, i) => ({
    id: `q${i}`,
    type: "single",
    text: `Q${i}`,
    options: ["a", "b"],
    answer: 0,
    optionOrder: [0, 1],
    topic: topic?.(i),
  }));
  const answers: Answers = Object.fromEntries(questions.map((q, i) => [q.id, i < correct ? 0 : 1]));
  return { questions, answers };
}

const code = (s: Subject, percent: number) => resolveBand(s.bands, percent).band.code;

describe("resolveBand — bands from data/subjects.json", () => {
  it.each([
    [0, "A1"],
    [49, "A1"],
    [49.99, "A1"],
    [50, "A2"],
    [79, "A2"],
    [79.99, "A2"],
    [80, "B1"],
    [100, "B1"],
  ])("russian %s -> %s", (p, expected) => expect(code(subject("russian"), p)).toBe(expected));

  it.each([
    [0, "A1"],
    [19, "A1"],
    [20, "A2"],
    [39, "A2"],
    [40, "B1"],
    [59, "B1"],
    [60, "B2"],
    [79, "B2"],
    [80, "C1"],
    [100, "C1"],
  ])("arabic %s -> %s", (p, expected) => {
    expect(code(subject("arabic"), p)).toBe(expected);
  });

  // German key (40 questions): 0-10 A1, 11-20 A2, 21-30 B1, 31-40 B2.
  it.each([
    [0, "A1"],
    [10, "A1"],
    [11, "A2"],
    [20, "A2"],
    [21, "B1"],
    [30, "B1"],
    [31, "B2"],
    [40, "B2"],
  ])("german 40 questions, %s correct -> %s", (c, expected) => {
    const { questions, answers } = sheet(40, c);
    expect(buildResult(subject("german"), questions, answers, { startedAt: 0, finishedAt: 0 }).band.code).toBe(expected);
  });

  // Russian academy key (20 questions): 0-9 A1, 10-15 A2, 16-20 B1.
  it.each([
    [0, "A1"],
    [9, "A1"],
    [10, "A2"],
    [15, "A2"],
    [16, "B1"],
    [20, "B1"],
  ])("russian 20 questions, %s correct -> %s", (c, expected) => {
    const { questions, answers } = sheet(20, c);
    expect(buildResult(subject("russian"), questions, answers, { startedAt: 0, finishedAt: 0 }).band.code).toBe(expected);
  });

  // English follows the PDF score guide: 0-10 A1, 11-20 A2, 21-30 B1, 31-40 B2, 41-50 C1 (of 50).
  it.each([
    [0, "A1"],
    [10, "A1"],
    [11, "A2"],
    [20, "A2"],
    [21, "B1"],
    [30, "B1"],
    [31, "B2"],
    [40, "B2"],
    [41, "C1"],
    [50, "C1"],
  ])("english 50 questions, %s correct -> %s", (c, expected) => {
    const { questions, answers } = sheet(50, c);
    expect(buildResult(subject("english"), questions, answers, { startedAt: 0, finishedAt: 0 }).band.code).toBe(expected);
  });

  it.each([
    [0, "BASIC"],
    [49, "BASIC"],
    [50, "MID"],
    [79, "MID"],
    [80, "HIGH"],
    [100, "HIGH"],
  ])("uzbek %s -> %s", (p, expected) => expect(code(subject("uzbek"), p)).toBe(expected));

  it.each([
    [0, "LOW"],
    [39, "LOW"],
    [39.99, "LOW"],
    [40, "MID"],
    [49, "MID"],
    [50, "MID"],
    [69, "MID"],
    [70, "HIGH"],
    [79, "HIGH"],
    [80, "HIGH"],
    [100, "HIGH"],
  ])("tech %s -> %s", (p, expected) => {
    for (const id of ["math", "programming", "cybersecurity", "computer-literacy"]) {
      expect(code(subject(id), p)).toBe(expected);
    }
  });

  it("does not depend on band order", () => {
    const bands = [...subject("russian").bands].reverse();
    expect(resolveBand(bands, 50).band.code).toBe("A2");
    expect(resolveBand(bands, 50).index).toBe(1);
  });

  it("throws on empty bands", () => {
    expect(() => resolveBand([], 10)).toThrow();
  });
});

describe("grade", () => {
  it("counts correct answers and percent", () => {
    const { questions, answers } = sheet(50, 25);
    expect(grade(questions, answers)).toMatchObject({ correct: 25, total: 50, percent: 50 });
  });

  it("unanswered counts as wrong", () => {
    const { questions } = sheet(4, 0);
    expect(grade(questions, { q0: 0 }).correct).toBe(1);
  });

  it("is exact at float-hostile boundaries", () => {
    // (29 / 100) * 100 === 28.999999999999996 in JS
    for (const c of [29, 49, 57, 69, 79]) {
      const { questions, answers } = sheet(100, c);
      expect(grade(questions, answers).percent).toBe(c);
    }
  });

  it("empty test is 0%", () => {
    expect(grade([], {})).toMatchObject({ correct: 0, total: 0, percent: 0 });
  });

  it("groups by topic and skips questions without one", () => {
    const { questions, answers } = sheet(6, 3, (i) => (i < 2 ? "Algebra" : i < 4 ? "Geometriya" : undefined));
    expect(grade(questions, answers).byTopic).toEqual([
      { topic: "Algebra", correct: 2, total: 2, percent: 100 },
      { topic: "Geometriya", correct: 1, total: 2, percent: 50 },
    ]);
  });
});

describe("buildResult", () => {
  const time = { startedAt: 1_000_000, finishedAt: 1_000_000 + 12 * 60_000 + 30_400 };

  it.each([
    [0, "A1"],
    [24, "A1"], // 48%
    [25, "A2"], // 50%
    [39, "A2"], // 78%
    [40, "B1"], // 80%
    [50, "B1"], // 100%
  ])("russian 50 questions, %s correct -> %s", (c, expected) => {
    const { questions, answers } = sheet(50, c);
    expect(buildResult(subject("russian"), questions, answers, time).band.code).toBe(expected);
  });

  it("reports next band and the gap to it", () => {
    const { questions, answers } = sheet(50, 30); // 60%
    const r = buildResult(subject("russian"), questions, answers, time);
    expect(r.band.code).toBe("A2");
    expect(r.nextBand?.code).toBe("B1");
    expect(r.toNext).toBe(20);
  });

  it("top band has no next", () => {
    const { questions, answers } = sheet(10, 10);
    const r = buildResult(subject("russian"), questions, answers, time);
    expect(r.nextBand).toBeNull();
    expect(r.toNext).toBe(0);
  });

  it("counts unanswered and duration", () => {
    const { questions } = sheet(5, 0);
    const r = buildResult(subject("math"), questions, { q0: 0, q1: 1 }, time);
    expect(r.unanswered).toBe(3);
    expect(r.durationSec).toBe(750);
    expect(r).toMatchObject({ subjectId: "math", mode: "TECH", correct: 1, total: 5, percent: 20 });
  });

  it("topic breakdown only in TECH mode", () => {
    const { questions, answers } = sheet(4, 2, () => "Grammar");
    expect(buildResult(subject("english"), questions, answers, time).byTopic).toEqual([]);
    expect(buildResult(subject("math"), questions, answers, time).byTopic).toHaveLength(1);
  });
});
