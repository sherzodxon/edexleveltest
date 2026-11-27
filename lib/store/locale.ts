"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { messages, type Locale } from "@/lib/i18n";

type LocaleState = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
};

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: "uz",
      setLocale: (locale) => set({ locale }),
    }),
    { name: "edex-locale" },
  ),
);

export function useMessages() {
  return messages[useLocaleStore((s) => s.locale)];
}

export const useLocale = () => useLocaleStore((s) => s.locale);
