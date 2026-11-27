"use client";

import { motion } from "motion/react";
import { localeLabels, locales } from "@/lib/i18n";
import { useLocaleStore } from "@/lib/store/locale";

export function LanguageSwitch({ label }: { label: string }) {
  const { locale, setLocale } = useLocaleStore();
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-2xl bg-white/80 p-1.5 ring-1 ring-sand-200 backdrop-blur">
      {locales.map((l) => {
        const active = l === locale;
        return (
          <button
            key={l}
            role="radio"
            aria-checked={active}
            onClick={() => setLocale(l)}
            className={`relative min-h-14 min-w-32 rounded-xl px-5 text-base font-medium transition-colors duration-200 ${active ? "text-ink" : "text-sand-500"}`}
          >
            {active && (
              <motion.span
                layoutId="lang-pill"
                className="absolute inset-0 rounded-xl bg-sand-100 ring-1 ring-sand-200"
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
            <span className="relative">{localeLabels[l]}</span>
          </button>
        );
      })}
    </div>
  );
}
