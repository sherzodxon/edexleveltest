"use client";

import { motion, useReducedMotion } from "motion/react";
import type { Band } from "@/lib/data/schema";
import type { Locale } from "@/lib/i18n";
import { isCodedBand, localized } from "@/lib/i18n/format";

/** All bands of the subject on one 0–100 axis, with the candidate's marker. */
export function BandScale({ bands, percent, activeIndex, locale, delay = 0.3 }: {
  bands: Band[];
  percent: number;
  activeIndex: number;
  locale: Locale;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const sorted = bands.map((b, i) => ({ b, i })).sort((x, y) => x.b.min - y.b.min);

  return (
    <div className="pt-12">
      <div className="relative">
        <div className="flex h-3 gap-1 overflow-hidden rounded-full">
          {sorted.map(({ b, i }, k) => {
            const end = sorted[k + 1]?.b.min ?? 100;
            const passed = i === activeIndex || b.min < bands[activeIndex].min;
            return (
              <div
                key={b.code}
                style={{ width: `${end - b.min}%` }}
                className={`h-full ${i === activeIndex ? "bg-brand-500" : passed ? "bg-brand-200" : "bg-sand-200"}`}
              />
            );
          })}
        </div>

        <motion.div
          className="absolute top-0 -translate-x-1/2"
          initial={{ left: reduce ? `${percent}%` : "0%" }}
          animate={{ left: `${percent}%` }}
          transition={{ delay, duration: reduce ? 0 : 1.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1 text-sm font-semibold whitespace-nowrap text-white tabular-nums">
            {Math.round(percent)}%
          </div>
          <div className="-mt-1.5 size-6 rounded-full border-4 border-white bg-ink shadow-md print:shadow-none" />
        </motion.div>
      </div>

      <div className="mt-3 flex gap-1">
        {sorted.map(({ b, i }, k) => {
          const end = sorted[k + 1]?.b.min ?? 100;
          return (
            <div key={b.code} style={{ width: `${end - b.min}%` }} className="min-w-0">
              <p className={`truncate text-base font-semibold ${i === activeIndex ? "text-brand-700" : "text-ink-soft"}`}>
                {isCodedBand(b) ? b.code : localized(b.label, locale)}
              </p>
              <p className="text-sm text-sand-500 tabular-nums">{b.min}%</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
