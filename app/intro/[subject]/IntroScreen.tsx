"use client";

import { Check, Clock, ListChecks } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Screen, StepLabel } from "@/components/ui/Screen";
import { SubjectIcon } from "@/components/subject/SubjectIcon";
import { getQuestionBank, getSubject } from "@/lib/data";
import { servedCount } from "@/lib/data/count";
import { useFlowGuard } from "@/lib/flow";
import { t as fill } from "@/lib/i18n/format";
import { useLocale, useMessages } from "@/lib/store/locale";
import { useSession } from "@/lib/store/session";

export function IntroScreen({ subjectId }: { subjectId: string }) {
  const ok = useFlowGuard("intro", subjectId);
  const m = useMessages();
  const locale = useLocale();
  const router = useRouter();
  const startTest = useSession((s) => s.startTest);
  const subject = getSubject(subjectId)!;

  if (!ok) return null;

  const start = () => {
    startTest(subject, getQuestionBank(subjectId)!);
    router.replace(`/test/${subjectId}`);
  };

  const rules = [m.intro.rule1, m.intro.rule2, m.intro.rule3, m.intro.rule4];

  return (
    <Screen onBack={() => router.push("/subjects")} backLabel={m.common.back} right={<StepLabel>{fill(m.common.step, { n: 3 })}</StepLabel>}>
      <div className="mx-auto grid w-full max-w-5xl gap-10 pt-4 landscape:grid-cols-[1fr_1.15fr] landscape:gap-14 landscape:pt-0">
        <div>
          <span className="grid size-16 place-items-center rounded-3xl bg-brand-50 text-brand-700">
            <SubjectIcon id={subjectId} className="size-8" />
          </span>
          <p className="mt-6 text-lg font-medium text-sand-500">{m.intro.title}</p>
          <h1 className="mt-1 text-4xl font-semibold sm:text-5xl tracking-[-0.025em]">{subject.name[locale]}</h1>

          <div className="mt-8 grid grid-cols-2 gap-4">
            <Stat icon={<ListChecks className="size-6" strokeWidth={1.5} />} label={m.intro.questions} value={String(servedCount(subject))} />
            <Stat icon={<Clock className="size-6" strokeWidth={1.5} />} label={m.intro.time} value={`${subject.timeMin} ${m.common.minutes}`} />
          </div>
        </div>

        <div className="flex flex-col">
          <h2 className="text-sm font-semibold tracking-[0.2em] text-sand-500 uppercase">{m.intro.rules}</h2>
          <ol className="mt-4 flex flex-col gap-3">
            {rules.map((r, i) => (
              <li key={i} className="flex items-start gap-4 rounded-2xl bg-white p-5 ring-1 ring-sand-200">
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-brand-600 text-white">
                  <Check className="size-4" strokeWidth={2.5} />
                </span>
                <span className="text-xl leading-snug text-ink-soft">{r}</span>
              </li>
            ))}
          </ol>
          <Button onClick={start} className="mt-8 self-stretch landscape:self-start">
            {m.intro.ready}
          </Button>
        </div>
      </div>
    </Screen>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-sand-200">
      <div className="flex items-center gap-2 text-sand-500">
        {icon}
        <span className="text-base font-medium">{label}</span>
      </div>
      <div className="mt-2 text-2xl font-semibold whitespace-nowrap tabular-nums sm:text-3xl">{value}</div>
    </div>
  );
}
