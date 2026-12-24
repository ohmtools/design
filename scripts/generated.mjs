import fs from "node:fs";
import path from "node:path";
import {
  DESIGN_CSS,
  SOLID_CSS,
  appCss,
  latexSty,
  shadcnCss,
  solidCss,
  tokensCss,
  withColourTable,
} from "./outputs.mjs";
import { loadTokens, root } from "./tokens.mjs";

export function generated() {
  const t = loadTokens();
  const design = fs.readFileSync(path.join(root, "DESIGN.md"), "utf8");
  const beside = ["solid-ui.css", "popup.css"].filter((file) =>
    fs.existsSync(path.join(root, path.dirname(SOLID_CSS), file)),
  );
  return [
    [DESIGN_CSS, shadcnCss(t)],
    ["shadcn/index.css", appCss()],
    [SOLID_CSS, solidCss(t, beside)],
    ["solid/index.css", appCss()],
    ["dist/tokens.css", tokensCss(t)],
    ["dist/ohmtools-colors.sty", latexSty(t)],
    ["DESIGN.md", withColourTable(design, t)],
  ];
}
