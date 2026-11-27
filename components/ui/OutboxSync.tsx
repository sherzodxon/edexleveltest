"use client";

import { useEffect, useRef } from "react";
import { flush } from "@/lib/submit/flush";
import { useSession } from "@/lib/store/session";

const RETRY_MS = 60_000;

/** Delivers queued results: on start, when a result is queued, when back online, and every minute. */
export function OutboxSync() {
  const size = useSession((s) => s.outbox.length);
  const running = useRef(false);

  useEffect(() => {
    const run = async () => {
      if (running.current || !navigator.onLine) return;
      const { outbox, dequeue } = useSession.getState();
      if (!outbox.length) return;
      running.current = true;
      try {
        await flush(outbox, dequeue);
      } finally {
        running.current = false;
      }
    };
    run();
    const id = setInterval(run, RETRY_MS);
    window.addEventListener("online", run);
    return () => {
      clearInterval(id);
      window.removeEventListener("online", run);
    };
  }, [size]);

  return null;
}
