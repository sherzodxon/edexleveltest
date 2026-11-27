import { expect, test, type Page } from "@playwright/test";

const PIN = process.env.NEXT_PUBLIC_RESET_PIN ?? "";
const shot = (page: Page, name: string) =>
  page.screenshot({ path: `screenshots/${test.info().project.name}/${name}.png` });

const candidate = { fullName: "Aziza Karimova", phone: "+998901234567" };
/** Seeds a registered candidate, as if the form was already filled. */
async function seedCandidate(page: Page) {
  await page.goto("/");
  await page.evaluate((c) => {
    localStorage.clear();
    localStorage.setItem(
      "edex-session",
      JSON.stringify({ state: { candidate: c, subjectId: null, test: null, answers: {}, current: 0, result: null, history: [] }, version: 1 }),
    );
  }, candidate);
}

/** Jumps to a question index by editing the persisted session (same path a reload takes). */
async function jumpTo(page: Page, pick: string) {
  await page.evaluate((src) => {
    const o = JSON.parse(localStorage.getItem("edex-session")!);
    const qs = o.state.test.questions as { type: string }[];
    o.state.current = new Function("qs", `return qs.findIndex(${src})`)(qs);
    localStorage.setItem("edex-session", JSON.stringify(o));
  }, pick);
  await page.reload();
  await page.waitForTimeout(700);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
});

test("full flow: welcome → register → subjects → intro → test → result", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(3200); // logo draw-in
  await shot(page, "01-welcome");

  await page.getByRole("button", { name: "Boshlash" }).click();
  await expect(page).toHaveURL(/\/register$/);
  await page.getByRole("button", { name: "Davom etish" }).click();
  await expect(page.getByText("Ism va familiyani toʻliq kiriting")).toBeVisible();

  await page.locator("input[name=fullName]").fill("Aziza Karimova");
  await page.locator("input[name=phone]").pressSequentially("901234567");
  await expect(page.locator("input[name=phone]")).toHaveValue("+998 90 123 45 67");
  await page.locator("input[name=age]").fill("18");
  await page.waitForTimeout(300);
  await shot(page, "02-register");
  await page.getByRole("button", { name: "Davom etish" }).click();

  await expect(page).toHaveURL(/\/subjects$/);
  await page.waitForTimeout(700);
  await shot(page, "03-subjects");
  await page.getByRole("button", { name: /Ingliz tili/ }).click();

  await expect(page).toHaveURL(/\/intro\/english$/);
  await page.waitForTimeout(500);
  await shot(page, "04-intro");
  await page.getByRole("button", { name: "Tayyorman" }).click();

  await expect(page).toHaveURL(/\/test\/english$/);
  await page.getByRole("radio").first().click();
  await page.waitForTimeout(400);
  await shot(page, "05-test");

  // Reload keeps the same questions and answer.
  const before = await page.locator("h2").first().textContent();
  await page.reload();
  await expect(page.locator("h2").first()).toHaveText(before!);
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(1);

  await jumpTo(page, "(q) => q.type === 'reading'");
  await shot(page, "06-reading");

  await page.getByRole("button", { name: "Savollar" }).click();
  await page.waitForTimeout(500);
  await shot(page, "07-question-map");
  await page.mouse.click(10, 10); // backdrop closes the sheet
  await page.waitForTimeout(500);

  await page.getByRole("button", { name: "Testni yakunlash" }).first().click();
  await page.waitForTimeout(400);
  await shot(page, "08-confirm");
  await page.getByRole("button", { name: "Yakunlash", exact: true }).click();

  await expect(page).toHaveURL(/\/result$/);
  await page.waitForTimeout(2600); // count-up, marker, badge
  await shot(page, "09-result");

  await page.emulateMedia({ media: "print" });
  await page.pdf({ path: `screenshots/${test.info().project.name}/result-print.pdf`, format: "A4", printBackground: true });
  await page.emulateMedia({ media: "screen" });
});

test("arabic is RTL inside an LTR shell", async ({ page }) => {
  await seedCandidate(page);
  await page.goto("/intro/arabic");
  await page.getByRole("button", { name: "Tayyorman" }).click();
  await expect(page).toHaveURL(/\/test\/arabic$/);
  await page.waitForTimeout(500);

  expect(await page.evaluate(() => getComputedStyle(document.querySelector("header")!).direction)).toBe("ltr");
  const block = page.locator("[dir=rtl]").first();
  await expect(block).toBeVisible();
  // Option letter sits to the right of the option text.
  const option = page.getByRole("radio").first();
  const [badge, text] = [option.locator("span").first(), option.locator("span").nth(1)];
  expect((await badge.boundingBox())!.x).toBeGreaterThan((await text.boundingBox())!.x);
  await shot(page, "10-arabic");

  await jumpTo(page, "(q) => q.type === 'reading'");
  await shot(page, "11-arabic-reading");
});

test("math, image and code render", async ({ page }) => {
  await seedCandidate(page);
  await page.goto("/intro/math");
  await page.getByRole("button", { name: "Tayyorman" }).click();
  await expect(page.locator(".katex").first()).toBeVisible();
  await jumpTo(page, "(q) => q.type === 'image'");
  await expect(page.locator("main img")).toBeVisible();
  await shot(page, "12-math-image");

  await seedCandidate(page);
  await page.goto("/intro/programming");
  await page.getByRole("button", { name: "Tayyorman" }).click();
  await jumpTo(page, "(q) => q.type === 'code'");
  await expect(page.locator(".code-block .shiki")).toBeVisible();
  await shot(page, "13-code");
});

test("hidden admin menu: hold logo 3 s, PIN, history, reset", async ({ page }) => {
  test.skip(!PIN, "set NEXT_PUBLIC_RESET_PIN at build and test time");
  await seedCandidate(page);
  await page.goto("/intro/russian");
  await page.getByRole("button", { name: "Tayyorman" }).click();
  await page.getByRole("button", { name: "Testni yakunlash" }).first().click();
  await page.getByRole("button", { name: "Yakunlash", exact: true }).click();
  await expect(page).toHaveURL(/\/result$/);

  const logo = page.getByText("EdEx Academy").first();
  const box = (await logo.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(3200);
  await page.mouse.up();

  await expect(page.getByText("PIN kodni kiriting")).toBeVisible();
  for (const d of "0000".slice(0, PIN.length)) await page.getByRole("button", { name: d, exact: true }).click();
  await expect(page.getByText("PIN notoʻgʻri")).toBeVisible();
  for (const d of PIN) await page.getByRole("button", { name: d, exact: true }).click();
  await expect(page.getByText("Boshqaruv")).toBeVisible();
  await expect(page.getByText("Aziza Karimova").last()).toBeVisible();
  await page.waitForTimeout(300);
  await shot(page, "14-admin");

  await page.getByRole("button", { name: "Yangi abiturient" }).click();
  await expect(page).toHaveURL(/\/$/);
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem("edex-session")!).state);
  expect(s.result).toBeNull();
  expect(s.candidate).toBeNull();
  expect(s.history).toHaveLength(1);
});

test("idle: back to welcome before a test, never during one", async ({ page }) => {
  await page.clock.install();
  await seedCandidate(page);
  await page.goto("/subjects");
  await expect(page).toHaveURL(/\/subjects$/);
  await page.clock.fastForward("03:05");
  await expect(page).toHaveURL(/\/$/);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("edex-session")!).state.candidate)).toBeNull();

  await seedCandidate(page);
  await page.goto("/intro/english");
  await page.getByRole("button", { name: "Tayyorman" }).click();
  await expect(page).toHaveURL(/\/test\/english$/);
  await page.clock.fastForward("05:00");
  await expect(page).toHaveURL(/\/test\/english$/);
});

test("offline: result waits in the outbox and is sent when back online", async ({ page, context }) => {
  const received: { id: string; bandCode: string }[] = [];
  let status = 503; // server not configured / Telegram down
  await page.route("**/api/submit", async (route) => {
    received.push(JSON.parse(route.request().postData()!));
    await route.fulfill({ status, contentType: "application/json", body: "{}" });
  });
  const outbox = () => page.evaluate(() => JSON.parse(localStorage.getItem("edex-session")!).state.outbox.length as number);

  await seedCandidate(page);
  await page.goto("/intro/russian");
  // The service worker must have precached the app before the network goes away.
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.getByRole("button", { name: "Tayyorman" }).click();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Testni yakunlash" }).first().click();
  await page.getByRole("button", { name: "Yakunlash", exact: true }).click();
  await expect(page).toHaveURL(/\/result$/);
  await page.waitForTimeout(500);
  expect(received).toHaveLength(0); // offline: not even tried
  expect(await outbox()).toBe(1);

  await context.setOffline(false); // "online" event triggers a flush
  await expect.poll(() => received.length).toBe(1);
  expect(await outbox()).toBe(1); // 503 -> kept for retry

  status = 200;
  await page.reload(); // flush on start
  await expect.poll(outbox).toBe(0);
  expect(received.at(-1)!.bandCode).toBe("A1");
});
