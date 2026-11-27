import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/submit/route";
import { getSubject } from "@/lib/data";
import { flush } from "./flush";
import { SubmitSchema, type SubmitPayload } from "./schema";
import { checkPayload, formatMessage, parseChatIds, tashkentTime } from "./telegram";

const base: SubmitPayload = {
  id: "1700000000000-english",
  candidate: { fullName: "Aziza <Karimova> & Co", phone: "+998901234567", age: 18 },
  subjectId: "english",
  correct: 25,
  total: 50,
  bandCode: "B1", // 50% -> B1 (english mins 0/21/41/61/81)
  durationSec: 750,
  finishedAt: Date.UTC(2026, 10, 27, 9, 30), // 14:30 in Tashkent
  byTopic: [],
};
const parse = (p: SubmitPayload) => SubmitSchema.parse(p);
const english = getSubject("english")!;
const math = getSubject("math")!;

describe("payload checks and message", () => {
  it("accepts a consistent payload", () => {
    expect(checkPayload(parse(base), english)).toBeNull();
  });

  it("rejects a band that does not match the score", () => {
    expect(checkPayload(parse({ ...base, bandCode: "C1" }), english)).toMatch(/band mismatch/);
  });

  it("rejects correct > total", () => {
    expect(checkPayload(parse({ ...base, correct: 51 }), english)).toBe("correct > total");
  });

  it("escapes HTML and formats Tashkent time", () => {
    const text = formatMessage(parse(base), english);
    expect(text).toContain("Aziza &lt;Karimova&gt; &amp; Co");
    expect(text).toContain("+998 90 123 45 67");
    expect(text).toContain("B1 · Intermediate");
    expect(text).toContain("25/50 (50%)");
    expect(text).toContain("12 daq 30 son");
    expect(tashkentTime(base.finishedAt)).toBe("27.11.2026, 14:30");
  });

  it("lists topics only for TECH subjects", () => {
    const p = parse({ ...base, subjectId: "math", total: 10, correct: 5, bandCode: "MID", byTopic: [{ topic: "Algebra", correct: 3, total: 4 }] });
    expect(formatMessage(p, math)).toContain("• Algebra: 3/4 (75%)");
    expect(formatMessage(parse({ ...base, byTopic: [{ topic: "Grammar", correct: 1, total: 2 }] }), english)).not.toContain("Mavzular");
  });
});

describe("POST /api/submit", () => {
  const telegram = vi.fn<typeof fetch>();
  const req = (body: unknown) => new Request("http://x/api/submit", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });

  beforeEach(() => {
    process.env.TELEGRAM_BOT_TOKEN = "123:abc";
    process.env.TELEGRAM_CHAT_ID = "-100";
    telegram.mockReset().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", telegram);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.TELEGRAM_CHAT_ID;
  });

  it("503 when not configured", async () => {
    delete process.env.TELEGRAM_BOT_TOKEN;
    expect((await POST(req(base))).status).toBe(503);
    expect(telegram).not.toHaveBeenCalled();
  });

  it("400 on bad JSON, bad shape, unknown subject, inconsistent band", async () => {
    expect((await POST(req("{nope"))).status).toBe(400);
    expect((await POST(req({ ...base, candidate: { fullName: "A", phone: "123" } }))).status).toBe(400);
    expect((await POST(req({ ...base, subjectId: "chemistry" }))).status).toBe(400);
    expect((await POST(req({ ...base, bandCode: "A1" }))).status).toBe(400);
    expect(telegram).not.toHaveBeenCalled();
  });

  it("sends to Telegram and returns 200", async () => {
    const res = await POST(req(base));
    expect(res.status).toBe(200);
    const [url, init] = telegram.mock.calls[0];
    expect(url).toBe("https://api.telegram.org/bot123:abc/sendMessage");
    const sent = JSON.parse(String(init?.body));
    expect(sent).toMatchObject({ chat_id: "-100", parse_mode: "HTML" });
    expect(sent.text).toContain("Aziza");
  });

  it("parses several chat ids", () => {
    expect(parseChatIds("111, 222 ,333")).toEqual(["111", "222", "333"]);
    expect(parseChatIds("111 222\n111")).toEqual(["111", "222"]); // spaces, newline, duplicate
    expect(parseChatIds(" , ")).toEqual([]);
    expect(parseChatIds(undefined)).toEqual([]);
  });

  it("503 when TELEGRAM_CHAT_ID holds no ids", async () => {
    process.env.TELEGRAM_CHAT_ID = " , ";
    expect((await POST(req(base))).status).toBe(503);
  });

  it("sends the same message to every chat id", async () => {
    process.env.TELEGRAM_CHAT_ID = "111,222";
    const res = await POST(req(base));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ delivered: 2, failed: 0 });
    const ids = telegram.mock.calls.map(([, init]) => JSON.parse(String(init?.body)).chat_id);
    expect(ids.sort()).toEqual(["111", "222"]);
  });

  it("200 when at least one chat got it (no retry, so nobody gets a duplicate); logs the failed id", async () => {
    process.env.TELEGRAM_CHAT_ID = "111,222";
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    telegram.mockImplementation(async (_u, init) =>
      new Response("{}", { status: JSON.parse(String(init?.body)).chat_id === "222" ? 400 : 200 }),
    );
    const res = await POST(req(base));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ delivered: 1, failed: 1 });
    expect(err).toHaveBeenCalledWith(expect.stringContaining("chat 222 failed"));
    expect(String(err.mock.calls)).not.toContain("123:abc"); // token never logged
    err.mockRestore();
  });

  it("502 when every chat fails", async () => {
    process.env.TELEGRAM_CHAT_ID = "111,222";
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    telegram.mockResolvedValue(new Response("{}", { status: 403 }));
    expect((await POST(req(base))).status).toBe(502);
    err.mockRestore();
  });

  it("502 when Telegram fails or is unreachable", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    telegram.mockResolvedValueOnce(new Response("{}", { status: 500 }));
    expect((await POST(req(base))).status).toBe(502);
    telegram.mockRejectedValueOnce(new TypeError("network"));
    expect((await POST(req(base))).status).toBe(502);
    err.mockRestore();
  });
});

describe("outbox flush", () => {
  const q = (id: string): SubmitPayload => ({ ...base, id });

  it("sends in order, drops rejected, stops at the first retryable failure", async () => {
    const statuses = [200, 400, 503, 200];
    const calls: string[] = [];
    const fake = vi.fn(async (_u: RequestInfo | URL, init?: RequestInit) => {
      calls.push(JSON.parse(String(init?.body)).id);
      return new Response("{}", { status: statuses.shift()! });
    }) as unknown as typeof fetch;
    const removed: string[] = [];
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const delivered = await flush([q("a"), q("b"), q("c"), q("d")], (id) => removed.push(id), fake);
    expect(delivered).toBe(1);
    expect(calls).toEqual(["a", "b", "c"]);
    expect(removed).toEqual(["a", "b"]); // c stays for retry, d not tried
    warn.mockRestore();
  });

  it("keeps everything when offline", async () => {
    const fake = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch;
    const removed: string[] = [];
    expect(await flush([q("a"), q("b")], (id) => removed.push(id), fake)).toBe(0);
    expect(removed).toEqual([]);
  });
});
