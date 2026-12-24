import { defineConfig, type PlaywrightTestProject } from "@playwright/test";

// `DEMO=react` runs the same tests against the React version in ../demo.
const react = process.env.DEMO === "react";
const port = Number(process.env.PORT ?? (react ? 4400 : 4170));
const url = `http://127.0.0.1:${port}`;

const TOUCH = { isMobile: true, hasTouch: true };
const STEPS = {
  narrow: { viewport: { width: 390, height: 844 }, ...TOUCH },
  compact: { viewport: { width: 834, height: 1194 }, ...TOUCH },
  wide: { viewport: { width: 1440, height: 900 } },
};
const chromium = process.env.CHROME_BIN
  ? { launchOptions: { executablePath: process.env.CHROME_BIN } }
  : {};

const projects = (["chromium", "webkit"] as const).flatMap((browserName) =>
  Object.entries(STEPS).map(
    ([step, use]): PlaywrightTestProject => ({
      name: `${browserName}-${step}`,
      use: { browserName, ...use, ...(browserName === "chromium" ? chromium : {}) },
    }),
  ),
);

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: Number(process.env.WORKERS ?? 2),
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: url, trace: process.env.CI ? "on-first-retry" : "off" },
  webServer: {
    command: react
      ? `npx vite --host 127.0.0.1 --port ${port} --strictPort`
      : `npx vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    cwd: react ? "../demo" : ".",
    url,
    reuseExistingServer: !process.env.CI,
  },
  projects,
});
