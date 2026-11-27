import { beforeEach, describe, expect, it, vi } from "vitest";

// In-memory localStorage so persist runs in node exactly as in the browser.
const mem = vi.hoisted(() => {
  const m = new Map<string, string>();
  const ls = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  };
  (globalThis as { localStorage?: unknown }).localStorage = ls;
  return m;
});

import { getQuestionBank, getSubject } from "@/lib/data";
import { seededRng } from "@/lib/engine";
import { HISTORY_LIMIT, isInProgress, remainingMs, useSession } from "./session";

const russian = getSubject("russian")!;
const bank = getQuestionBank("russian")!;
const T0 = 1_700_000_000_000;
const s = () => useSession.getState();

beforeEach(() => {
  s().reset();
  s().clearHistory();
});

describe("session store", () => {
  it("starts a test with a deadline from timeMin", () => {
    s().setCandidate({ fullName: "Ali Valiyev", phone: "+998901234567" });
    s().startTest(russian, bank, T0, seededRng(1));
    const { test } = s();
    expect(test?.questions).toHaveLength(Math.min(russian.questionCount, bank.questions.length));
    expect(test?.deadline).toBe(T0 + russian.timeMin * 60_000);
    expect(isInProgress(s())).toBe(true);
    expect(remainingMs(test, T0 + 60_000)).toBe(russian.timeMin * 60_000 - 60_000);
  });

  it("resumes instead of re-picking when started again", () => {
    s().startTest(russian, bank, T0, seededRng(1));
    const first = s().test!.questions.map((q) => q.id);
    s().answer(first[0], 2);
    s().startTest(russian, bank, T0 + 5000, seededRng(99));
    expect(s().test!.questions.map((q) => q.id)).toEqual(first);
    expect(s().answers[first[0]]).toBe(2);
  });

  it("clamps navigation", () => {
    s().startTest(russian, bank, T0, seededRng(1));
    s().goTo(-3);
    expect(s().current).toBe(0);
    s().goTo(999);
    expect(s().current).toBe(s().test!.questions.length - 1);
  });

  it("finish grades, caps time at deadline, archives, then locks answers", () => {
    s().startTest(russian, bank, T0, seededRng(1));
    const qs = s().test!.questions;
    qs.forEach((q) => s().answer(q.id, q.answer)); // all correct
    s().finish(T0 + 10 * 60 * 60_000); // long after deadline
    const r = s().result!;
    expect(r.percent).toBe(100);
    expect(r.band.code).toBe("B1");
    expect(r.durationSec).toBe(russian.timeMin * 60);
    expect(s().history).toHaveLength(1);

    s().answer(qs[0].id, (qs[0].answer + 1) % qs[0].options.length);
    expect(s().answers[qs[0].id]).toBe(qs[0].answer);
    s().finish(T0 + 1);
    expect(s().history).toHaveLength(1);
  });

  it(`keeps only the last ${HISTORY_LIMIT} results, newest first`, () => {
    for (let i = 0; i < HISTORY_LIMIT + 5; i++) {
      s().reset();
      s().startTest(russian, bank, T0 + i * 1000, seededRng(i));
      s().finish(T0 + i * 1000 + 500);
    }
    const h = s().history;
    expect(h).toHaveLength(HISTORY_LIMIT);
    expect(h[0].result.finishedAt).toBeGreaterThan(h[1].result.finishedAt);
  });

  it("finish queues a payload the server will accept; reset keeps the queue", async () => {
    const { SubmitSchema } = await import("@/lib/submit/schema");
    useSession.setState({ outbox: [] });
    s().setCandidate({ fullName: "Ali Valiyev", phone: "+998901234567" });
    s().startTest(russian, bank, T0, seededRng(2));
    s().finish(T0 + 61_000);
    expect(s().outbox).toHaveLength(1);
    const p = s().outbox[0];
    expect(SubmitSchema.safeParse(p).success).toBe(true);
    expect(p).toMatchObject({ subjectId: "russian", bandCode: s().result!.band.code, durationSec: 61 });
    s().reset();
    expect(s().outbox).toHaveLength(1);
    s().dequeue(p.id);
    expect(s().outbox).toHaveLength(0);
  });

  it("reset wipes the session but keeps history", () => {
    s().setCandidate({ fullName: "A", phone: "1" });
    s().startTest(russian, bank, T0, seededRng(1));
    s().finish(T0 + 1000);
    s().reset();
    expect(s()).toMatchObject({ candidate: null, test: null, result: null, answers: {}, current: 0 });
    expect(s().history).toHaveLength(1);
  });

  it("survives a reload: same questions, answers and position", async () => {
    s().startTest(russian, bank, T0, seededRng(4));
    const ids = s().test!.questions.map((q) => q.id);
    s().answer(ids[1], 3);
    s().goTo(5);
    const saved = mem.get("edex-session")!;

    // Simulate a fresh page: wipe memory state, put the saved blob back, rehydrate.
    useSession.setState({ test: null, answers: {}, current: 0 });
    mem.set("edex-session", saved);
    await useSession.persist.rehydrate();

    expect(s().test!.questions.map((q) => q.id)).toEqual(ids);
    expect(s().answers[ids[1]]).toBe(3);
    expect(s().current).toBe(5);
  });
});
