import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [solid(), tailwindcss()],
  resolve: { tsconfigPaths: true },
  // Bundled apart from @ui-sdk/solid it would exist twice, and its components throw.
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
});
