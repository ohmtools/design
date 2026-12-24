import solid from "eslint-plugin-solid/configs/v2-strict";
import { defineConfig } from "oxlint";

export default defineConfig({
  jsPlugins: ["eslint-plugin-solid"],
  ignorePatterns: ["dist", "playwright-report", "test-results"],
  settings: solid.settings,
  overrides: [
    { files: ["src/**/*.{ts,tsx}", "demo/**/*.{ts,tsx}"], rules: solid.rules },
    // Playwright reads the fixtures a fixture needs from its pattern, also when it needs none.
    { files: ["e2e/test.ts"], rules: { "no-empty-pattern": "off" } },
  ],
});
