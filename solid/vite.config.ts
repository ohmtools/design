import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const executablePath = process.env.CHROME_BIN;

export default defineConfig({
  plugins: [
    solid({
      start: { app: "demo/App.tsx", document: "demo/Document.tsx" },
      diagnostics: true,
    }),
    tailwindcss(),
  ],
  resolve: { tsconfigPaths: true },
  // Bundled apart from @ui-sdk/solid it would exist twice, and its components throw.
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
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
});
