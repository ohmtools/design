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
  server: { port: 3000 },
  build: { target: "esnext", assetsInlineLimit: 0 },
  resolve: { tsconfigPaths: true },
  // Bundled apart from @ui-sdk/solid it would exist twice, and its components throw.
  // The tests import the diagnostics late: found only then, they would reload the page.
  optimizeDeps: { exclude: ["@ui-sdk/core"], include: ["@solidjs/diagnostics"] },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["test/setup.ts"],
    // As long as Playwright's: WebKit may take a second for one picture on a busy machine.
    expect: { poll: { timeout: 5000 } },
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
