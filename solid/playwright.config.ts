import { defineConfig, type PlaywrightTestProject } from "@playwright/test";

const port = Number(process.env.PORT ?? 4170);
const url = `http://127.0.0.1:${port}`;

const STEPS = {
  narrow: { viewport: { width: 390, height: 844 }, hasTouch: true },
  compact: { viewport: { width: 834, height: 1194 }, hasTouch: true },
  wide: { viewport: { width: 1440, height: 900 }, hasTouch: false },
};
const steps = Object.keys(STEPS) as (keyof typeof STEPS)[];

const projects = (["chromium", "webkit", "firefox"] as const).flatMap(
  (browserName) =>
    steps.map((step): PlaywrightTestProject => {
      const name = `${browserName}-${step}`;
      const testIgnore: (string | RegExp)[] = steps
        .filter((other) => other !== step)
        .map((other) => `**/*.${other}.spec.ts`);
      if (name !== "chromium-wide") testIgnore.push("**/*.once.spec.ts");
      // Popups are there what they are on wide screens.
      if (step === "compact") testIgnore.push(/popup[\w-]*\.spec/);
      // In Firefox it leaves out the pointer events of a mouse and hangs when turned.
      const isMobile = STEPS[step].hasTouch && browserName !== "firefox";
      return {
        name,
        testIgnore,
        use: { browserName, ...STEPS[step], isMobile },
      };
    }),
);

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: url, trace: process.env.CI ? "on-first-retry" : "off" },
  webServer: {
    command: `bun run serve --host 127.0.0.1 --port ${port} --strictPort`,
    url,
    reuseExistingServer: !process.env.CI,
  },
  projects,
});
