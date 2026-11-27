import type { Band, Passage, Question } from "@/lib/data/schema";

/** A question as served in one test: options shuffled, `answer` remapped to the new order. */
export type TestQuestion = Question & {
  /** optionOrder[newIndex] = index in the source file. Lets a server re-grade against the bank. */
  optionOrder: number[];
};

export type PickedTest = {
  questions: TestQuestion[];
  /** Only the passages the picked reading questions use. */
  passages: Passage[];
};

/** questionId -> chosen option index (in the shuffled order). Missing = unanswered. */
export type Answers = Record<string, number>;

export type TopicScore = { topic: string; correct: number; total: number; percent: number };

export type Grade = {
  correct: number;
  total: number;
  /** Exact, unrounded. Round only for display. */
  percent: number;
  byTopic: TopicScore[];
};

export type TestResult = Grade & {
  subjectId: string;
  mode: "LANGUAGE" | "TECH";
  band: Band;
  bandIndex: number;
  /** Next band up, or null at the top. */
  nextBand: Band | null;
  /** Percentage points still needed to reach nextBand. 0 at the top. */
  toNext: number;
  unanswered: number;
  startedAt: number;
  finishedAt: number;
  durationSec: number;
};
