import type { Band, Localized } from "@/lib/data/schema";
import type { Locale } from "./index";

export const t = (template: string, vars: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

export const localized = (v: Localized | string, locale: Locale) => (typeof v === "string" ? v : v[locale]);

/** CEFR-style bands have a plain international label; show the code as the headline then. */
export const isCodedBand = (b: Band) => typeof b.label === "string";

export function bandTitle(b: Band, locale: Locale, levelWord: string) {
  return isCodedBand(b) ? `${b.code} · ${b.label as string}` : `${localized(b.label, locale)} ${levelWord}`;
}

export const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export const duration = (sec: number, minWord: string, secWord: string) =>
  `${Math.floor(sec / 60)} ${minWord} ${String(sec % 60).padStart(2, "0")} ${secWord}`;

export function dateTime(ms: number) {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}, ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** "901234567" -> "+998 90 123 45 67" (partial input formats partially). */
export function formatPhone(digits: string) {
  const d = digits.slice(0, 9);
  const parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean);
  return parts.length ? `+998 ${parts.join(" ")}` : "+998 ";
}

/**
 * Any typed/pasted value -> up to 9 national digits.
 * The masked field always shows "+998 ", and a tap may put the caret before it,
 * so the prefix is removed wherever it sits; a bare leading 998 (paste) is dropped too.
 */
export function phoneDigits(input: string) {
  const i = input.indexOf("+998");
  let d = (i >= 0 ? input.slice(0, i) + input.slice(i + 4) : input).replace(/\D/g, "");
  if (i < 0 && d.startsWith("998") && d.length > 9) d = d.slice(3);
  return d.slice(0, 9);
}
