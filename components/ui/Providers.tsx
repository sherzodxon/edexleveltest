"use client";

import { MotionConfig } from "motion/react";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useLocaleStore } from "@/lib/store/locale";
import { useSession } from "@/lib/store/session";
import { IdleReset } from "./IdleReset";
import { OutboxSync } from "./OutboxSync";

const subscribeHydration = (cb: () => void) => {
  const a = useSession.persist.onFinishHydration(cb);
  const b = useLocaleStore.persist.onFinishHydration(cb);
  return () => (a(), b());
};
const hydrated = () => useSession.persist.hasHydrated() && useLocaleStore.persist.hasHydrated();

export function Providers({ children }: { children: ReactNode }) {
  // Server and first client render show an empty shell; persisted state then renders once.
  // Avoids hydration mismatches for locale and the resumed test.
  const ready = useSyncExternalStore(subscribeHydration, hydrated, () => false);
  const locale = useLocaleStore((s) => s.locale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      {ready ? (
        <>
          {children}
          <IdleReset />
          <OutboxSync />
        </>
      ) : null}
    </MotionConfig>
  );
}
