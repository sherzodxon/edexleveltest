"use client";

import { Delete } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Overlay } from "@/components/ui/Sheet";
import { bandTitle, dateTime, formatPhone, phoneDigits, t as fill } from "@/lib/i18n/format";
import { useLocale, useMessages } from "@/lib/store/locale";
import { useSession } from "@/lib/store/session";

// Kiosk deterrent only: NEXT_PUBLIC_* is readable in the bundle. Not a security boundary.
const PIN = process.env.NEXT_PUBLIC_RESET_PIN ?? "";

export function AdminMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [unlocked, setUnlocked] = useState(false);
  const close = () => {
    setUnlocked(false);
    onClose();
  };
  const m = useMessages();
  return (
    <Overlay open={open} onClose={close} variant="dialog" label={m.admin.pinTitle} wide={unlocked}>
      {unlocked ? <Menu onClose={close} /> : <PinPad onUnlock={() => setUnlocked(true)} />}
    </Overlay>
  );
}

function PinPad({ onUnlock }: { onUnlock: () => void }) {
  const m = useMessages();
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState(false);
  const len = Math.max(PIN.length, 4);

  const press = (d: string) => {
    if (!PIN) return;
    const next = (code + d).slice(0, len);
    setWrong(false);
    if (next.length < len) return setCode(next);
    if (next === PIN) onUnlock();
    else setWrong(true);
    setCode("");
  };

  return (
    <div className="flex flex-col items-center">
      <h2 className="text-2xl font-semibold">{m.admin.pinTitle}</h2>
      <p className={`mt-2 text-lg ${wrong || !PIN ? "text-alert-600" : "text-ink-muted"}`}>
        {!PIN ? m.admin.pinMissing : wrong ? m.admin.pinWrong : m.admin.pinBody}
      </p>
      <div className="mt-6 flex gap-3" aria-hidden>
        {Array.from({ length: len }, (_, i) => (
          <span key={i} className={`size-4 rounded-full transition-colors ${i < code.length ? "bg-ink" : "bg-sand-200"}`} />
        ))}
      </div>
      <div className="mt-8 grid w-full max-w-xs grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <Key key={d} onClick={() => press(d)}>
            {d}
          </Key>
        ))}
        <span />
        <Key onClick={() => press("0")}>0</Key>
        <Key onClick={() => setCode((c) => c.slice(0, -1))} label={m.admin.erase}>
          <Delete className="size-6" strokeWidth={1.75} />
        </Key>
      </div>
    </div>
  );
}

function Key({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label?: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="grid min-h-16 place-items-center rounded-2xl bg-sand-100 text-2xl font-semibold tabular-nums active:bg-sand-200"
    >
      {children}
    </button>
  );
}

function Menu({ onClose }: { onClose: () => void }) {
  const m = useMessages();
  const locale = useLocale();
  const router = useRouter();
  const history = useSession((s) => s.history);
  const pending = useSession((s) => s.outbox.length);
  const { reset, clearHistory } = useSession.getState();
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="flex max-h-[80dvh] flex-col">
      <h2 className="text-2xl font-semibold">{m.admin.menuTitle}</h2>

      <Button
        className="mt-6"
        onClick={() => {
          reset();
          onClose();
          router.replace("/");
        }}
      >
        {m.admin.newCandidate}
      </Button>
      <p className="mt-2 text-center text-base text-sand-500">{m.admin.newCandidateHint}</p>

      <h3 className="mt-8 flex justify-between text-sm font-semibold tracking-[0.2em] text-sand-500 uppercase">
        {m.admin.history}
        {pending > 0 && <span className="tracking-normal normal-case">{fill(m.admin.pending, { n: pending })}</span>}
      </h3>
      <ul className="mt-3 min-h-0 flex-1 divide-y divide-sand-200 overflow-y-auto">
        {history.length === 0 && <li className="py-4 text-lg text-ink-muted">{m.admin.empty}</li>}
        {history.map((h) => (
          <li key={h.id} className="flex items-start justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-lg font-medium">{h.candidate.fullName}</p>
              <p className="text-base text-sand-500 tabular-nums">
                {formatPhone(phoneDigits(h.candidate.phone))} · {dateTime(h.result.finishedAt)}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-lg font-semibold">{bandTitle(h.result.band, locale, m.result.level)}</p>
              <p className="text-base text-sand-500 tabular-nums">
                {h.subjectName[locale]} · {Math.round(h.result.percent)}%
              </p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex gap-3">
        {history.length > 0 && (
          <Button
            variant="ghost"
            className="flex-1 px-4 text-lg"
            onClick={() => (confirmClear ? (clearHistory(), setConfirmClear(false)) : setConfirmClear(true))}
          >
            {confirmClear ? m.admin.clearConfirm : m.admin.clearHistory}
          </Button>
        )}
        <Button variant="ghost" className="flex-1 px-4 text-lg" onClick={onClose}>
          {m.admin.close}
        </Button>
      </div>
    </div>
  );
}
