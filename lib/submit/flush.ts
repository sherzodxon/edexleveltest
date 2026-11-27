import type { SubmitPayload } from "./schema";

export type SendOutcome = "sent" | "rejected" | "retry";

/** One POST. 2xx sent · 400/413 rejected (never succeeds, drop it) · anything else retry later. */
export async function send(p: SubmitPayload, fetchImpl: typeof fetch = fetch): Promise<SendOutcome> {
  try {
    const res = await fetchImpl("/api/submit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(p),
    });
    if (res.ok) return "sent";
    return res.status === 400 || res.status === 413 ? "rejected" : "retry";
  } catch {
    return "retry";
  }
}

/** Sends queued payloads oldest-first; stops at the first retryable failure to keep order. */
export async function flush(
  queue: readonly SubmitPayload[],
  dequeue: (id: string) => void,
  fetchImpl: typeof fetch = fetch,
): Promise<number> {
  let delivered = 0;
  for (const p of queue) {
    const outcome = await send(p, fetchImpl);
    if (outcome === "retry") break;
    if (outcome === "rejected") console.warn("[outbox] dropped rejected result", p.id);
    else delivered++;
    dequeue(p.id);
  }
  return delivered;
}
