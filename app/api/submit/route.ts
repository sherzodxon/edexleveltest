import { getSubject } from "@/lib/data";
import { SubmitSchema } from "@/lib/submit/schema";
import { checkPayload, formatMessage } from "@/lib/submit/telegram";

/**
 * POST /api/submit — forwards one finished result to a Telegram chat.
 * Responses: 200 sent · 400 bad payload (client drops it) · 503 not configured / 502 Telegram failed (client retries).
 * Token and chat id are server-only env vars and never reach the browser.
 */
export async function POST(req: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return Response.json({ error: "not_configured" }, { status: 503 });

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

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: formatMessage(p, subject), parse_mode: "HTML", disable_web_page_preview: true }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return Response.json({ error: "telegram_failed", status: res.status }, { status: 502 });
  } catch {
    return Response.json({ error: "telegram_unreachable" }, { status: 502 });
  }
  return Response.json({ ok: true, id: p.id });
}
