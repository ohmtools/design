import solid from "eslint-plugin-solid/configs/v2-strict";

export default {
  jsPlugins: ["eslint-plugin-solid"],
  settings: solid.settings,
  rules: solid.rules,
  overrides: [
    // Playwright reads the fixtures a fixture needs from its pattern, also when it needs none.
    { files: ["e2e/test.ts"], rules: { "no-empty-pattern": "off" } },
  ],
};
