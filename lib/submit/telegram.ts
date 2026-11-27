import type { Subject } from "@/lib/data/schema";
import { resolveBand } from "@/lib/engine";
import { bandTitle, formatPhone, phoneDigits } from "@/lib/i18n/format";
import type { SubmitSchema } from "./schema";
import type { z } from "zod";

type Payload = z.output<typeof SubmitSchema>;

/** TELEGRAM_CHAT_ID may list several chats: "111,222" (commas and/or spaces). */
export const parseChatIds = (v: string | undefined) => [...new Set((v ?? "").split(/[\s,]+/).filter(Boolean))];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const pct = (c: number, t: number) => Math.round((c * 100) / t);

/** Tashkent wall-clock time, independent of the server's timezone. */
export function tashkentTime(ms: number) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(new Date(ms))
    .replace(/\//g, ".");
}

/**
 * Checks the payload against the subject's bands. Returns an error string or null.
 * The client grades today; this stops a tampered or buggy payload from posting a wrong level.
 */
export function checkPayload(p: Payload, subject: Subject): string | null {
  if (p.correct > p.total) return "correct > total";
  const sum = p.byTopic.reduce((a, t) => a + t.total, 0);
  if (sum > p.total) return "topic totals exceed total";
  const band = resolveBand(subject.bands, (p.correct * 100) / p.total).band;
  if (band.code !== p.bandCode) return `band mismatch: expected ${band.code}`;
  return null;
}

export function formatMessage(p: Payload, subject: Subject): string {
  const band = resolveBand(subject.bands, (p.correct * 100) / p.total).band;
  const lines = [
    "<b>EdEx Academy · Kirish testi</b>",
    "",
    `Abiturient: <b>${esc(p.candidate.fullName)}</b>`,
    `Telefon: ${formatPhone(phoneDigits(p.candidate.phone))}`,
    ...(p.candidate.age ? [`Yosh: ${p.candidate.age}`] : []),
    `Fan: ${esc(subject.name.uz)}`,
    "",
    `Daraja: <b>${esc(bandTitle(band, "uz", "daraja"))}</b>`,
    `Natija: ${p.correct}/${p.total} (${pct(p.correct, p.total)}%)`,
  ];
  if (subject.mode === "TECH" && p.byTopic.length) {
    lines.push("", "Mavzular:");
    for (const t of p.byTopic) lines.push(`• ${esc(t.topic)}: ${t.correct}/${t.total} (${pct(t.correct, t.total)}%)`);
  }
  const m = Math.floor(p.durationSec / 60);
  lines.push("", `Vaqt: ${m} daq ${String(p.durationSec % 60).padStart(2, "0")} son`, `Sana: ${tashkentTime(p.finishedAt)}`);
  return lines.join("\n");
}
