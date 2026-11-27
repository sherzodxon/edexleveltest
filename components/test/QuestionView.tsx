"use client";

import type { Passage } from "@/lib/data/schema";
import type { TestQuestion } from "@/lib/engine";
import { CodeBlock } from "./CodeBlock";
import { OptionList } from "./OptionList";
import { RichText } from "./RichText";

type Props = {
  question: TestQuestion;
  passage?: Passage;
  passageLabel: string;
  dir: "ltr" | "rtl";
  lang?: string;
  selected: number | undefined;
  onSelect: (index: number) => void;
};

/** One question. Content follows the subject's direction; the app shell stays LTR. */
export function QuestionView({ question: q, passage, passageLabel, dir, lang, selected, onSelect }: Props) {
  const rtl = dir === "rtl";
  const math = q.type === "math";
  const body = (
    <div className="flex flex-col gap-6">
      <h2 className={rtl ? "font-arabic text-[30px] leading-[1.7] font-medium" : "text-2xl leading-snug font-medium tracking-[-0.01em] md:text-[26px]"}>
        <RichText text={q.text} math={math} />
      </h2>

      {q.type === "code" && <CodeBlock code={q.code} language={q.language} />}
      {q.type === "image" && (
        // eslint-disable-next-line @next/next/no-img-element -- static asset, cached by the service worker
        <img src={q.image} alt="" className="max-h-[34dvh] w-auto self-start rounded-2xl bg-white object-contain p-4 ring-1 ring-sand-200" draggable={false} />
      )}
      {q.type === "audio" && <audio src={q.audio} controls preload="auto" className="w-full" />}

      <OptionList options={q.options} selected={selected} onSelect={onSelect} rtl={rtl} math={math} />
    </div>
  );

  if (!passage) {
    return (
      <div dir={dir} lang={lang} className="mx-auto w-full max-w-3xl">
        {body}
      </div>
    );
  }

  return (
    <div dir={dir} lang={lang} className="mx-auto grid h-full w-full max-w-6xl gap-6 landscape:grid-cols-2 landscape:gap-10 portrait:grid-rows-[auto_1fr]">
      <article className="min-h-0 overflow-y-auto rounded-[var(--radius-card)] bg-white p-7 ring-1 ring-sand-200 portrait:max-h-[36dvh] landscape:max-h-full">
        <p dir="ltr" className="mb-3 text-sm font-semibold tracking-[0.2em] text-sand-500 uppercase">{passageLabel}</p>
        {passage.title && <h3 className={`mb-3 font-semibold ${rtl ? "font-arabic text-2xl" : "text-xl"}`}>{passage.title}</h3>}
        <p className={`whitespace-pre-line text-ink-soft ${rtl ? "font-arabic text-2xl leading-[1.9]" : "text-xl leading-relaxed"}`}>
          {passage.text}
        </p>
      </article>
      <div className="min-h-0 overflow-y-auto">{body}</div>
    </div>
  );
}
