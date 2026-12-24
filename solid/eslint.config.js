import solid from "eslint-plugin-solid/configs/v2-strict";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "playwright-report", "test-results"] },
  ...tseslint.configs.recommended,
  { files: ["src/**/*.{ts,tsx}", "demo/**/*.{ts,tsx}"], ...solid },
);
