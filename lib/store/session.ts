"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Passage, QuestionBank, Subject } from "@/lib/data/schema";
import { buildResult, pickQuestions, type Answers, type Rng, type TestQuestion, type TestResult } from "@/lib/engine";
import type { SubmitPayload } from "@/lib/submit/schema";

export type Candidate = { fullName: string; phone: string; age?: number };

export type HistoryEntry = { id: string; candidate: Candidate; subjectName: Subject["name"]; result: TestResult };

/** Snapshot taken at start so a resumed test grades the same way even if JSON changed. */
export type ActiveTest = {
  subject: Subject;
  questions: TestQuestion[];
  passages: Passage[];
  startedAt: number;
  /** Epoch ms. Time keeps running while the tablet is off or the page reloads. */
  deadline: number;
};

export const HISTORY_LIMIT = 20;
/** Unsent results kept for retry; oldest dropped past this. */
export const OUTBOX_LIMIT = 200;

type State = {
  candidate: Candidate | null;
  subjectId: string | null;
  test: ActiveTest | null;
  answers: Answers;
  current: number;
  result: TestResult | null;
  history: HistoryEntry[];
  /** Results waiting to be sent to /api/submit. Survives reset. */
  outbox: SubmitPayload[];
};

type Actions = {
  setCandidate: (c: Candidate) => void;
  selectSubject: (id: string) => void;
  /** Starts a test; if one is already running for this subject, keeps it (resume). */
  startTest: (subject: Subject, bank: QuestionBank, now?: number, rng?: Rng) => void;
  answer: (questionId: string, optionIndex: number) => void;
  goTo: (index: number) => void;
  /** Grades and archives. Time past the deadline is not counted. */
  finish: (now?: number) => void;
  /** New candidate: wipes everything except history. */
  reset: () => void;
  clearHistory: () => void;
  /** Removes a delivered (or permanently rejected) payload. */
  dequeue: (id: string) => void;
};

const empty: Omit<State, "history" | "outbox"> = {
  candidate: null,
  subjectId: null,
  test: null,
  answers: {},
  current: 0,
  result: null,
};

export const useSession = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...empty,
      history: [],
      outbox: [],

      setCandidate: (candidate) => set({ candidate }),
      selectSubject: (subjectId) => set({ subjectId }),

      startTest: (subject, bank, now = Date.now(), rng) => {
        const { test, result } = get();
        if (test && test.subject.id === subject.id && !result) return;
        const picked = pickQuestions(bank, subject.questionCount, rng);
        set({
          subjectId: subject.id,
          test: { subject, ...picked, startedAt: now, deadline: now + subject.timeMin * 60_000 },
          answers: {},
          current: 0,
          result: null,
        });
      },

      answer: (questionId, optionIndex) => {
        const { test, result, answers } = get();
        if (!test || result) return;
        set({ answers: { ...answers, [questionId]: optionIndex } });
      },

      goTo: (index) => {
        const { test } = get();
        if (!test) return;
        set({ current: Math.min(Math.max(0, index), test.questions.length - 1) });
      },

      finish: (now = Date.now()) => {
        const { test, answers, result, candidate, history, outbox } = get();
        if (!test || result) return;
        const r = buildResult(test.subject, test.questions, answers, {
          startedAt: test.startedAt,
          finishedAt: Math.min(now, test.deadline),
        });
        const entry: HistoryEntry = {
          id: `${r.finishedAt}-${test.subject.id}`,
          candidate: candidate ?? { fullName: "—", phone: "" },
          subjectName: test.subject.name,
          result: r,
        };
        const payload: SubmitPayload = {
          id: entry.id,
          candidate: entry.candidate,
          subjectId: test.subject.id,
          correct: r.correct,
          total: r.total,
          bandCode: r.band.code,
          durationSec: r.durationSec,
          finishedAt: r.finishedAt,
          byTopic: r.byTopic.map(({ topic, correct, total }) => ({ topic, correct, total })),
        };
        set({
          result: r,
          history: [entry, ...history].slice(0, HISTORY_LIMIT),
          outbox: [...outbox, payload].slice(-OUTBOX_LIMIT),
        });
      },

      reset: () => set({ ...empty }),
      clearHistory: () => set({ history: [] }),
      dequeue: (id) => set((s) => ({ outbox: s.outbox.filter((p) => p.id !== id) })),
    }),
    {
      name: "edex-session",
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

/** Derived helpers (pure, take state as input). */
export const remainingMs = (test: ActiveTest | null, now = Date.now()) =>
  test ? Math.max(0, test.deadline - now) : 0;

export const isInProgress = (s: Pick<State, "test" | "result">) => s.test !== null && s.result === null;
