import { defineConfig } from "@playwright/test";

const PORT = 4170;
const TOUCH = { isMobile: true, hasTouch: true };

// Chromium only: WebKit has not been run with these tests
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "on-first-retry" },
  webServer: {
    command: `bun --bun vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: "narrow",
      use: { viewport: { width: 390, height: 844 }, ...TOUCH },
    },
    {
      name: "compact",
      use: { viewport: { width: 834, height: 1194 }, ...TOUCH },
    },
    { name: "wide", use: { viewport: { width: 1440, height: 900 } } },
  ],
});
