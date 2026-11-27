import { getSubject } from "@/lib/data";
import { SubmitSchema } from "@/lib/submit/schema";
import { checkPayload, formatMessage, parseChatIds } from "@/lib/submit/telegram";

/**
 * POST /api/submit — forwards one finished result to every configured Telegram chat.
 * Responses: 200 delivered to at least one chat · 400 bad payload (client drops it)
 * · 503 not configured / 502 no chat reached (client retries).
 * A chat that fails while others succeed is logged, not retried: retrying would duplicate
 * the message for everyone who already got it.
 * Token and chat ids are server-only env vars and never reach the browser.
 */
export async function POST(req: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatIds = parseChatIds(process.env.TELEGRAM_CHAT_ID);
  if (!token || chatIds.length === 0) return Response.json({ error: "not_configured" }, { status: 503 });

  const raw = await req.text();
  if (raw.length > 16_000) return Response.json({ error: "too_large" }, { status: 413 });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const parsed = SubmitSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "invalid_payload" }, { status: 400 });

  const p = parsed.data;
  const subject = getSubject(p.subjectId);
  if (!subject) return Response.json({ error: "unknown_subject" }, { status: 400 });
  const problem = checkPayload(p, subject);
  if (problem) return Response.json({ error: "inconsistent", detail: problem }, { status: 400 });

  const text = formatMessage(p, subject);
  const results = await Promise.all(
    chatIds.map(async (chatId) => {
      try {
        const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
          signal: AbortSignal.timeout(10_000),
        });
        return { chatId, ok: res.ok, status: res.status };
      } catch {
        return { chatId, ok: false, status: 0 };
      }
    }),
  );

  const failed = results.filter((r) => !r.ok);
  // Chat ids only (never the token) so Vercel logs show which admin is not receiving.
  for (const f of failed) console.error(`[submit] chat ${f.chatId} failed (status ${f.status || "network"})`);
  if (failed.length === results.length) return Response.json({ error: "telegram_failed" }, { status: 502 });
  return Response.json({ ok: true, id: p.id, delivered: results.length - failed.length, failed: failed.length });
}
