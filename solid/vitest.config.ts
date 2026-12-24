import { playwright } from "@vitest/browser-playwright";
import { defineConfig, mergeConfig } from "vitest/config";
import vite from "./vite.config.ts";

const executablePath = process.env.CHROME_BIN;

export default mergeConfig(
  vite,
  defineConfig({
    test: {
      include: ["src/**/*.test.{ts,tsx}"],
      setupFiles: ["test/setup.ts"],
      maxWorkers: 2,
      browser: {
        enabled: true,
        headless: true,
        screenshotFailures: false,
        provider: playwright(),
        instances: [
          {
            browser: "chromium",
            provider: playwright(executablePath ? { launchOptions: { executablePath } } : {}),
          },
          { browser: "webkit" },
        ],
      },
    },
  }),
);
