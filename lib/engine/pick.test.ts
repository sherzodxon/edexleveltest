import { describe, expect, it } from "vitest";
import { getQuestionBank, getSubjects } from "@/lib/data";
import type { Question, QuestionBank } from "@/lib/data/schema";
import { pickQuestions } from "./pick";
import { seededRng } from "./random";
import type { TestQuestion } from "./types";

const single = (id: string, difficulty?: 1 | 2 | 3): Question => ({
  id,
  type: "single",
  text: id,
  options: ["w", "x", "y", "z"],
  answer: 2,
  ...(difficulty ? { difficulty } : {}),
});
const reading = (id: string, passageId: string, difficulty?: 1 | 2 | 3): Question => ({
  ...single(id, difficulty),
  type: "reading",
  passageId,
});

function bank(questions: Question[]): QuestionBank {
  const ids = [...new Set(questions.flatMap((q) => (q.type === "reading" ? [q.passageId] : [])))];
  return { passages: ids.map((id) => ({ id, text: id })), questions };
}

/** The chosen option text must be the one the source file marked correct. */
function expectAnswersRemapped(picked: TestQuestion[], source: Question[]) {
  for (const q of picked) {
    const orig = source.find((s) => s.id === q.id)!;
    expect([...q.optionOrder].sort()).toEqual(orig.options.map((_, i) => i));
    expect(q.options).toEqual(q.optionOrder.map((i) => orig.options[i]));
    expect(q.options[q.answer]).toBe(orig.options[orig.answer]);
  }
}

function expectGroupsAdjacent(picked: TestQuestion[]) {
  const seen = new Set<string>();
  let prev: string | null = null;
  for (const q of picked) {
    const pid = q.type === "reading" ? q.passageId : null;
    if (pid && pid !== prev) {
      expect(seen.has(pid), `passage ${pid} split`).toBe(false);
      seen.add(pid);
    }
    prev = pid;
  }
}

const pool = Array.from({ length: 30 }, (_, i) => single(`s${i}`));

describe("pickQuestions", () => {
  it("picks exactly count, no duplicates", () => {
    const { questions } = pickQuestions(bank(pool), 12, seededRng(1));
    expect(questions).toHaveLength(12);
    expect(new Set(questions.map((q) => q.id)).size).toBe(12);
  });

  it("takes the whole pool when it is smaller than count", () => {
    expect(pickQuestions(bank(pool), 50, seededRng(1)).questions).toHaveLength(30);
  });

  it("is reproducible with the same seed and varies across seeds", () => {
    const ids = (seed: number) => pickQuestions(bank(pool), 10, seededRng(seed)).questions.map((q) => q.id);
    expect(ids(7)).toEqual(ids(7));
    expect(ids(7)).not.toEqual(ids(8));
  });

  it("shuffles options and remaps answer", () => {
    const { questions } = pickQuestions(bank(pool), 30, seededRng(3));
    expectAnswersRemapped(questions, pool);
    expect(questions.some((q) => q.answer !== 2)).toBe(true);
  });

  it("keeps reading questions with their passage, adjacent", () => {
    const qs = [
      ...pool.slice(0, 6),
      reading("a1", "A"),
      reading("a2", "A"),
      reading("a3", "A"),
      reading("b1", "B"),
      reading("b2", "B"),
    ];
    for (let seed = 0; seed < 50; seed++) {
      const { questions, passages } = pickQuestions(bank(qs), 11, seededRng(seed));
      expectGroupsAdjacent(questions);
      const used = new Set(questions.flatMap((q) => (q.type === "reading" ? [q.passageId] : [])));
      expect(passages.map((p) => p.id).sort()).toEqual([...used].sort());
    }
  });

  it("hits the exact count even when a passage group does not fit the gap", () => {
    const qs = [single("s1"), single("s2"), reading("a1", "A"), reading("a2", "A"), reading("a3", "A")];
    for (let seed = 0; seed < 50; seed++) {
      const { questions } = pickQuestions(bank(qs), 4, seededRng(seed));
      expect(questions).toHaveLength(4);
      expectGroupsAdjacent(questions);
    }
  });

  it("orders easy -> hard when difficulty is present (missing counts as 2)", () => {
    const qs = [single("h", 3), single("e", 1), single("m"), single("e2", 1), single("h2", 3), single("m2", 2)];
    for (let seed = 0; seed < 20; seed++) {
      const levels = pickQuestions(bank(qs), 6, seededRng(seed)).questions.map((q) => q.difficulty ?? 2);
      expect(levels).toEqual([...levels].sort());
    }
  });

  it("orders passage groups by their mean difficulty and sorts inside them", () => {
    const qs = [single("e", 1), single("h", 3), reading("r3", "R", 3), reading("r1", "R", 1)];
    const ids = pickQuestions(bank(qs), 4, seededRng(5)).questions.map((q) => q.id);
    expect(ids).toEqual(["e", "r1", "r3", "h"]);
  });

  it("works on every real bank", () => {
    for (const s of getSubjects()) {
      const b = getQuestionBank(s.id)!;
      const { questions } = pickQuestions(b, s.questionCount, seededRng(42));
      expect(questions).toHaveLength(Math.min(s.questionCount, b.questions.length));
      expectAnswersRemapped(questions, b.questions);
      expectGroupsAdjacent(questions);
    }
  });
});
