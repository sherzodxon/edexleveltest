"use client";

import { CalendarDays, CheckCheck, Phone, Printer, Timer, UserRound } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/LogoMark";
import { BandScale } from "@/components/result/BandScale";
import { CountUp } from "@/components/result/CountUp";
import { Button } from "@/components/ui/Button";
import { Screen } from "@/components/ui/Screen";
import { useFlowGuard } from "@/lib/flow";
import { dateTime, duration, formatPhone, isCodedBand, localized, phoneDigits, t as fill } from "@/lib/i18n/format";
import { useLocale, useMessages } from "@/lib/store/locale";
import { useSession } from "@/lib/store/session";
import { SITE_HOST } from "@/lib/site";

const ease = [0.22, 1, 0.36, 1] as const;

export default function ResultPage() {
  const ok = useFlowGuard("result");
  if (!ok) return null;
  return <Result />;
}

function Result() {
  const m = useMessages();
  const locale = useLocale();
  const reduce = useReducedMotion();
  const result = useSession((s) => s.result)!;
  const candidate = useSession((s) => s.candidate);
  const subject = useSession((s) => s.test?.subject);
  const [done, setDone] = useState(false);

  const band = result.band;
  const coded = isCodedBand(band);
  // Badge lands after the count-up and marker settle.
  const badgeDelay = reduce ? 0 : 1.45;

  return (
    <Screen adminLogo>
      {/* Print-only letterhead */}
      <div className="mb-6 hidden items-center justify-between border-b border-sand-300 pb-4 print:flex">
        <div className="flex items-center gap-3">
          <LogoMark size={36} />
          <div>
            <p className="text-xl font-semibold">EdEx Academy</p>
            <p className="text-sm text-ink-muted">{m.result.printTitle}</p>
          </div>
        </div>
        <p className="text-sm text-ink-muted tabular-nums">{dateTime(result.finishedAt)}</p>
      </div>

      <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 pt-2 landscape:grid-cols-[1fr_1.2fr] landscape:gap-12 print:max-w-none print:grid-cols-[1fr_1.15fr] print:gap-6 print:pt-0">
        {/* Left: level */}
        <section className="flex flex-col">
          <p className="text-sm font-semibold tracking-[0.2em] text-sand-500 uppercase">{m.result.yourLevel}</p>

          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: badgeDelay, duration: 0.5, ease }}
            className="mt-4 rounded-[2rem] border-2 border-transparent bg-ink p-6 text-white sm:p-8 print:border-brand-500 print:bg-white print:p-6 print:text-ink"
          >
            <div className="flex items-center gap-5 sm:gap-6">
              {coded ? (
                <span className="text-6xl leading-none font-semibold sm:text-7xl tracking-[-0.03em] text-brand-400 print:text-brand-700">{band.code}</span>
              ) : (
                <span className="grid size-20 place-items-center rounded-3xl bg-brand-500/15">
                  <LogoMark size={40} />
                </span>
              )}
              <div>
                <p className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
                  {coded ? (band.label as string) : `${localized(band.label, locale)} ${m.result.level}`}
                </p>
                <p className="mt-1 text-lg text-white/60 print:text-ink-muted">{subject?.name[locale]}</p>
              </div>
            </div>
            <p className="mt-6 text-lg leading-relaxed text-white/75 print:text-ink-soft">
              {result.mode === "TECH" ? m.result.noteTech : m.result.noteLanguage}
            </p>
          </motion.div>

          <div className="mt-6 grid grid-cols-2 gap-4">
            <Stat label={m.result.score} value={<CountUp to={result.percent} delay={0.3} format={(n) => `${Math.round(n)}%`} />} big />
            <Stat
              label={m.result.correct}
              value={
                <>
                  <CountUp to={result.correct} delay={0.3} />
                  <span className="text-sand-400"> / {result.total}</span>
                </>
              }
              big
            />
          </div>
        </section>

        {/* Right: scale, topics, meta */}
        <section className="flex flex-col gap-6">
          <div className="rounded-[var(--radius-card)] bg-white p-6 ring-1 ring-sand-200 sm:p-7">
            <p className="text-sm font-semibold tracking-[0.2em] text-sand-500 uppercase">{m.result.scale}</p>
            <BandScale bands={subject?.bands ?? [band]} percent={result.percent} activeIndex={result.bandIndex} locale={locale} />
            <p className="mt-5 text-lg text-ink-soft">
              {result.nextBand ? fill(m.result.toNext, { n: Math.ceil(result.toNext) }) : m.result.top}
            </p>
          </div>

          {result.mode === "TECH" && result.byTopic.length > 0 && (
            <div className="rounded-[var(--radius-card)] bg-white p-7 ring-1 ring-sand-200">
              <p className="text-sm font-semibold tracking-[0.2em] text-sand-500 uppercase">{m.result.topics}</p>
              <ul className="mt-5 flex flex-col gap-4">
                {result.byTopic.map((t, i) => (
                  <li key={t.topic}>
                    <div className="flex justify-between text-lg">
                      <span className="font-medium">{t.topic}</span>
                      <span className="text-ink-muted tabular-nums">
                        {t.correct}/{t.total} · {Math.round(t.percent)}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-sand-200">
                      <motion.div
                        className="h-full rounded-full bg-brand-500"
                        initial={{ width: reduce ? `${t.percent}%` : 0 }}
                        animate={{ width: `${t.percent}%` }}
                        transition={{ delay: reduce ? 0 : 0.5 + i * 0.08, duration: reduce ? 0 : 0.8, ease }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <dl className="grid gap-x-6 gap-y-5 rounded-[var(--radius-card)] bg-white p-6 sm:grid-cols-2 sm:p-7 print:grid-cols-2 print:gap-x-4 print:p-6 ring-1 ring-sand-200">
            <Meta icon={<UserRound />} label={m.result.candidate} value={candidate?.fullName ?? "—"} />
            <Meta icon={<CheckCheck />} label={m.result.subject} value={subject?.name[locale] ?? "—"} />
            <Meta icon={<CalendarDays />} label={m.result.date} value={dateTime(result.finishedAt)} />
            <Meta icon={<Timer />} label={m.result.time} value={duration(result.durationSec, m.result.min, m.result.sec)} />
            {candidate?.phone && <Meta icon={<Phone />} label={m.result.phone} value={formatPhone(phoneDigits(candidate.phone))} />}
          </dl>

          <div className="flex gap-3 self-stretch landscape:self-end print:hidden">
            <Button variant="ghost" onClick={() => window.print()} className="flex-1 px-5! whitespace-nowrap sm:px-10! landscape:flex-none">
              <Printer className="size-6" strokeWidth={1.75} />
              {m.result.print}
            </Button>
            <Button onClick={() => setDone(true)} className="flex-1 px-5! whitespace-nowrap sm:px-10! landscape:min-w-64 landscape:flex-none">
              {m.result.done}
            </Button>
          </div>
        </section>
      </div>

      {/* Print-only footer: replaces the browser header/footer, which @page margin 0 removes. */}
      <div className="mt-8 hidden justify-between border-t border-sand-300 pt-3 text-sm text-ink-muted print:flex">
        <span>EdEx Academy · {m.result.printTitle}</span>
        <span>{SITE_HOST}</span>
      </div>

      <AnimatePresence>
        {done && (
          <motion.div
            className="fixed inset-0 z-50 grid place-items-center bg-sand-50 p-8 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="flex flex-col items-center">
              <LogoMark size={64} />
              <h2 className="mt-8 text-5xl font-semibold tracking-[-0.02em]">{m.result.doneTitle}</h2>
              <p className="mt-4 max-w-[30ch] text-xl text-ink-muted">{m.result.doneBody}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Screen>
  );
}

function Stat({ label, value, big }: { label: string; value: ReactNode; big?: boolean }) {
  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-sand-200">
      <p className="text-base font-medium text-sand-500">{label}</p>
      <p className={`mt-1 font-semibold tracking-tight tabular-nums ${big ? "text-4xl" : "text-2xl"}`}>{value}</p>
    </div>
  );
}

function Meta({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <span className="mt-0.5 text-sand-400 [&>svg]:size-5 [&>svg]:stroke-[1.75]">{icon}</span>
      <div className="min-w-0">
        <dt className="text-sm text-sand-500">{label}</dt>
        <dd className="text-lg font-medium break-words print:text-base print:whitespace-nowrap">{value}</dd>
      </div>
    </div>
  );
}
