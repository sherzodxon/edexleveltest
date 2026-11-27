"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useSession } from "@/lib/store/session";

export const IDLE_MS = 3 * 60_000;
const EVENTS = ["pointerdown", "keydown", "input", "scroll", "wheel"] as const;

/**
 * Abandoned before a test started: after IDLE_MS without input, drop the half-filled
 * session and show the welcome screen. Never runs during a test or on a result.
 */
export function IdleReset() {
  const router = useRouter();
  const pathname = usePathname();
  const busy = useSession((s) => s.test !== null || s.result !== null);
  const dirty = useSession((s) => s.candidate !== null || s.subjectId !== null);
  const armed = !busy && (dirty || pathname !== "/");

  // Reset only once the welcome route is showing; resetting earlier makes the
  // current screen's flow guard redirect to /register first.
  const pending = useRef(false);
  useEffect(() => {
    if (pending.current && pathname === "/") {
      pending.current = false;
      useSession.getState().reset();
    }
  }, [pathname]);

  useEffect(() => {
    if (!armed) return;
    let timer = setTimeout(fire, IDLE_MS);
    function fire() {
      if (pathname === "/") return useSession.getState().reset();
      pending.current = true;
      router.replace("/");
    }
    const bump = () => {
      clearTimeout(timer);
      timer = setTimeout(fire, IDLE_MS);
    };
    EVENTS.forEach((e) => window.addEventListener(e, bump, { passive: true, capture: true }));
    return () => {
      clearTimeout(timer);
      EVENTS.forEach((e) => window.removeEventListener(e, bump, { capture: true }));
    };
  }, [armed, router, pathname]);

  return null;
}
