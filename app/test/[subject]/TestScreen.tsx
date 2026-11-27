"use client";

import { ChevronLeft, ChevronRight, Clock, LayoutGrid } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { BrandBackdrop } from "@/components/brand/BrandBackdrop";
import { QuestionView } from "@/components/test/QuestionView";
import { Button } from "@/components/ui/Button";
import { Overlay } from "@/components/ui/Sheet";
import { useFlowGuard } from "@/lib/flow";
import { clock, t as fill } from "@/lib/i18n/format";
import { useLocale, useMessages } from "@/lib/store/locale";
import { remainingMs, useSession } from "@/lib/store/session";
import { useNow } from "@/lib/useNow";

const WARN_MS = 2 * 60_000;
const ease = [0.22, 1, 0.36, 1] as const;

export function TestScreen({ subjectId }: { subjectId: string }) {
  const ok = useFlowGuard("test", subjectId);
  if (!ok) return null;
  return <RunningTest />;
}

function RunningTest() {
  const m = useMessages();
  const locale = useLocale();
  const test = useSession((s) => s.test)!;
  const answers = useSession((s) => s.answers);
  const current = useSession((s) => s.current);
  const { answer, goTo, finish } = useSession.getState();

  const [mapOpen, setMapOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const now = useNow();
  const left = remainingMs(test, now);

  // Slide direction follows navigation.
  const [nav, setNav] = useState({ at: current, dir: 1 });
  if (nav.at !== current) setNav({ at: current, dir: current > nav.at ? 1 : -1 });
  const dirSign = nav.dir;

  // Time is up: grade. The flow guard then moves to /result.
  useEffect(() => {
    if (left === 0) finish();
  }, [left, finish]);

  // Back gesture/button is swallowed while the test runs.
  useEffect(() => {
    history.pushState(null, "", location.href);
    const stay = () => history.pushState(null, "", location.href);
    window.addEventListener("popstate", stay);
    return () => window.removeEventListener("popstate", stay);
  }, []);

  const total = test.questions.length;
  const q = test.questions[current];
  const passage = q.type === "reading" ? test.passages.find((p) => p.id === q.passageId) : undefined;
  const answeredCount = test.questions.filter((x) => answers[x.id] !== undefined).length;
  const unanswered = total - answeredCount;
  const warn = left <= WARN_MS;
  const isLast = current === total - 1;

  return (
    <main className="relative flex h-dvh flex-col overflow-hidden">
      <BrandBackdrop />

      {/* Top bar */}
      <header className="shrink-0 px-5 sm:px-8 pt-[max(env(safe-area-inset-top),1rem)]">
        <div className="mx-auto w-full max-w-6xl">
        <div className="flex min-h-16 items-center gap-2 sm:gap-4">
          <div className="min-w-fit flex-1 sm:min-w-0">
            <p className="hidden truncate text-lg font-semibold tracking-tight sm:block">{test.subject.name[locale]}</p>
            <p className="text-lg font-semibold whitespace-nowrap tabular-nums sm:text-base sm:font-normal sm:text-sand-500">
              {current + 1} / {total}
            </p>
          </div>

          <div
            role="timer"
            aria-live={warn ? "polite" : "off"}
            className={`flex min-h-12 items-center gap-2 rounded-full px-3 text-lg font-semibold sm:px-4 sm:text-xl tabular-nums transition-colors duration-500 ${
              warn ? "bg-alert-50 text-alert-600" : "bg-white text-ink ring-1 ring-sand-200"
            }`}
          >
            <Clock className={`hidden size-5 sm:block ${warn ? "animate-pulse" : "text-sand-500"}`} strokeWidth={1.75} />
            {clock(left)}
            {warn && <span className="sr-only">{m.test.timeLow}</span>}
          </div>

          <Button variant="ghost" className="min-h-14 px-3.5! text-base whitespace-nowrap sm:px-6! sm:text-lg" onClick={() => setConfirmOpen(true)}>
            {m.test.finish}
          </Button>
        </div>

        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sand-200" aria-hidden>
          <motion.div
            className="h-full rounded-full bg-brand-500"
            initial={false}
            animate={{ width: `${(answeredCount / total) * 100}%` }}
            transition={{ duration: 0.5, ease }}
          />
        </div>
        </div>
      </header>

      {/* Question */}
      <section className="relative min-h-0 flex-1 overflow-hidden">
        <AnimatePresence mode="wait" initial={false} custom={dirSign}>
          <motion.div
            key={q.id}
            custom={dirSign}
            variants={{
              enter: (d: number) => ({ opacity: 0, x: 24 * d }),
              center: { opacity: 1, x: 0 },
              exit: (d: number) => ({ opacity: 0, x: -24 * d }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.24, ease }}
            className={`h-full px-5 sm:px-8 py-6 sm:py-8 ${passage ? "" : "overflow-y-auto"}`}
          >
            <QuestionView
              question={q}
              passage={passage}
              passageLabel={m.test.passage}
              dir={test.subject.dir}
              lang={test.subject.dir === "rtl" ? "ar" : undefined}
              selected={answers[q.id]}
              onSelect={(i) => answer(q.id, i)}
            />
          </motion.div>
        </AnimatePresence>
      </section>

      {/* Bottom bar */}
      <footer className="shrink-0 border-t border-sand-200 bg-sand-50/90 px-5 sm:px-8 pt-4 pb-[max(env(safe-area-inset-bottom),1rem)] backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-2 sm:gap-4">
        <Button variant="ghost" onClick={() => goTo(current - 1)} disabled={current === 0} className="min-w-16 px-4! disabled:opacity-40 sm:min-w-40 sm:px-10!" aria-label={m.test.prev}>
          <ChevronLeft className="size-6" strokeWidth={1.75} />
          <span className="hidden sm:inline">{m.test.prev}</span>
        </Button>

        <button
          onClick={() => setMapOpen(true)}
          className="mx-auto flex min-h-14 items-center gap-3 rounded-2xl px-3 sm:px-5 text-lg font-medium text-ink-soft active:bg-sand-100"
        >
          <LayoutGrid className="size-5" strokeWidth={1.75} />
          <span className="hidden sm:inline">{m.test.map}</span>
          <span className="text-sand-500 tabular-nums">
            {answeredCount}/{total}
          </span>
        </button>

        {isLast ? (
          <Button onClick={() => setConfirmOpen(true)} className="min-w-28 px-6! sm:min-w-40 sm:px-10!">
            {m.test.finish}
          </Button>
        ) : (
          <Button onClick={() => goTo(current + 1)} className="min-w-28 px-6! sm:min-w-40 sm:px-10!">
            {m.test.next}
            <ChevronRight className="size-6" strokeWidth={1.75} />
          </Button>
        )}
        </div>
      </footer>

      <Overlay open={mapOpen} onClose={() => setMapOpen(false)} label={m.test.mapTitle}>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold">{m.test.mapTitle}</h2>
          <div className="flex gap-5 text-base text-ink-muted">
            <Legend className="bg-brand-100 ring-brand-500" label={m.test.answered} />
            <Legend className="bg-white ring-sand-300" label={m.test.unanswered} />
          </div>
        </div>
        <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(3.75rem,1fr))] gap-3">
          {test.questions.map((x, i) => {
            const done = answers[x.id] !== undefined;
            return (
              <button
                key={x.id}
                onClick={() => {
                  goTo(i);
                  setMapOpen(false);
                }}
                aria-current={i === current}
                className={`grid min-h-14 place-items-center rounded-xl text-lg font-semibold tabular-nums ring-1 transition-colors ${
                  done ? "bg-brand-100 text-brand-800 ring-brand-500" : "bg-white text-ink-soft ring-sand-300"
                } ${i === current ? "outline-2 outline-offset-2 outline-ink" : ""}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </Overlay>

      <Overlay open={confirmOpen} onClose={() => setConfirmOpen(false)} variant="dialog" label={m.test.confirmTitle}>
        <h2 className="text-3xl font-semibold tracking-tight">{m.test.confirmTitle}</h2>
        <p className="mt-3 text-xl text-ink-muted">{m.test.confirmBody}</p>
        <p className={`mt-5 rounded-2xl px-5 py-4 text-xl font-medium ${unanswered ? "bg-sand-100 text-ink" : "bg-brand-50 text-brand-800"}`}>
          {unanswered ? fill(m.test.confirmUnanswered, { n: unanswered }) : m.test.confirmAll}
        </p>
        <div className="mt-8 flex flex-col gap-3">
          <Button onClick={() => finish()}>{m.test.confirmFinish}</Button>
          <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
            {m.test.confirmStay}
          </Button>
        </div>
      </Overlay>
    </main>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className={`size-4 rounded ring-1 ${className}`} />
      {label}
    </span>
  );
}
