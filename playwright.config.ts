import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:4186";
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  workers: 1,
  timeout: 40000,
  use: {
    baseURL,
    browserName: (process.env.TEST_ENGINE || "chromium") as
      "chromium" | "firefox" | "webkit",
    channel: process.env.TEST_ENGINE
      ? undefined
      : process.env.CI
        ? "chromium"
        : "msedge",
    viewport: { width: 1512, height: 944 },
    acceptDownloads: true,
    reducedMotion: "reduce",
  },
  webServer: {
    command: "npm run preview",
    url: baseURL,
    reuseExistingServer: false,
  },
});
