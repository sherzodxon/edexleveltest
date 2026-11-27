import { defineConfig } from "@playwright/test";

// Uses the installed Google Chrome (no browser download). Run: npm run e2e
export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3200",
    channel: "chrome",
    hasTouch: true,
    locale: "uz-UZ",
  },
  projects: [
    { name: "landscape-1280x800", use: { viewport: { width: 1280, height: 800 } } },
    { name: "portrait-820x1180", use: { viewport: { width: 820, height: 1180 } } },
  ],
  webServer: {
    command: "npm run start -- -p 3200",
    url: "http://localhost:3200",
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
