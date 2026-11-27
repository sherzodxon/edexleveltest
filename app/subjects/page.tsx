"use client";

import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { Screen, StepLabel } from "@/components/ui/Screen";
import { SubjectIcon } from "@/components/subject/SubjectIcon";
import { getSubjects, type Subject } from "@/lib/data";
import { servedCount } from "@/lib/data/count";
import { useFlowGuard } from "@/lib/flow";
import { t as fill } from "@/lib/i18n/format";
import { useLocale, useMessages } from "@/lib/store/locale";
import { useSession } from "@/lib/store/session";

const groups = ["languages", "technical"] as const;

export default function SubjectsPage() {
  const ok = useFlowGuard("subjects");
  const m = useMessages();
  const router = useRouter();
  const selectSubject = useSession((s) => s.selectSubject);
  const subjects = getSubjects();

  if (!ok) return null;

  const open = (s: Subject) => {
    selectSubject(s.id);
    router.push(`/intro/${s.id}`);
  };

  return (
    <Screen onBack={() => router.push("/register")} backLabel={m.common.back} right={<StepLabel>{fill(m.common.step, { n: 2 })}</StepLabel>}>
      <div className="mx-auto w-full max-w-5xl pt-4 landscape:pt-0">
        <h1 className="text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">{m.subjects.title}</h1>
        <p className="mt-3 text-xl text-ink-muted">{m.subjects.subtitle}</p>

        {groups.map((g, gi) => (
          <section key={g} className="mt-10 landscape:mt-8">
            <h2 className="mb-4 text-sm font-semibold tracking-[0.2em] text-sand-500 uppercase">
              {m.subjects[g]}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {subjects
                .filter((s) => s.group === g)
                .map((s, i) => (
                  <motion.div
                    key={s.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 + (gi * 5 + i) * 0.035, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <SubjectCard subject={s} onSelect={() => open(s)} />
                  </motion.div>
                ))}
            </div>
          </section>
        ))}
      </div>
    </Screen>
  );
}

function SubjectCard({ subject: s, onSelect }: { subject: Subject; onSelect: () => void }) {
  const locale = useLocale();
  const m = useMessages();
  const native = s.name.native && s.name.native !== s.name[locale] ? s.name.native : null;

  return (
    <motion.button
      onClick={onSelect}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.12 }}
      className="flex min-h-36 w-full flex-col items-start gap-4 rounded-[var(--radius-card)] bg-white p-6 text-left ring-1 ring-sand-200 transition-shadow duration-200 active:ring-brand-500"
    >
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
        <SubjectIcon id={s.id} className="size-6" />
      </span>
      <span className="flex w-full flex-1 flex-col gap-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-2xl font-semibold tracking-tight">{s.name[locale]}</span>
          {native && (
            <span dir={s.dir} lang={s.id === "arabic" ? "ar" : undefined} className={`text-lg text-sand-500 ${s.dir === "rtl" ? "font-arabic text-xl" : ""}`}>
              {native}
            </span>
          )}
        </span>
        <span className="text-base text-ink-muted tabular-nums">
          {servedCount(s)} {m.common.questions} · {s.timeMin} {m.common.minutes}
        </span>
      </span>
    </motion.button>
  );
}
