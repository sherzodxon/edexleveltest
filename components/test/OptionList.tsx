"use client";

import { motion } from "motion/react";
import { RichText } from "./RichText";

const LATIN = ["A", "B", "C", "D", "E", "F", "G", "H"];
const ARABIC = ["أ", "ب", "ج", "د", "هـ", "و", "ز", "ح"];

type Props = {
  options: string[];
  selected: number | undefined;
  onSelect: (index: number) => void;
  rtl: boolean;
  /** Render $…$ as LaTeX. */
  math?: boolean;
};

export function OptionList({ options, selected, onSelect, rtl, math }: Props) {
  const letters = rtl ? ARABIC : LATIN;
  return (
    <div role="radiogroup" className="flex flex-col gap-3">
      {options.map((opt, i) => {
        const active = selected === i;
        return (
          <motion.button
            key={i}
            role="radio"
            aria-checked={active}
            onClick={() => onSelect(i)}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.12 }}
            className={`flex min-h-16 w-full items-center gap-4 rounded-2xl px-4 py-3 text-start ring-1 transition-[background-color,box-shadow,color] duration-200 ${
              active ? "bg-brand-50 ring-2 ring-brand-500" : "bg-white ring-sand-200 active:bg-sand-50"
            }`}
          >
            <span
              className={`grid size-11 shrink-0 place-items-center rounded-xl text-lg font-semibold transition-colors duration-200 ${
                active ? "bg-brand-600 text-white" : "bg-sand-100 text-ink-soft"
              } ${rtl ? "font-arabic text-xl" : ""}`}
            >
              {letters[i] ?? i + 1}
            </span>
            <RichText
              text={opt}
              math={math}
              className={rtl ? "font-arabic text-2xl leading-relaxed" : "text-xl leading-snug text-ink"}
            />
          </motion.button>
        );
      })}
    </div>
  );
}
