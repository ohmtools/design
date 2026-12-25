// The demo takes the design the way an app does.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const demo = path.resolve(import.meta.dirname, "..");
const design = path.resolve(demo, "../..");

for (const [from, to] of [
  ["shadcn/components.json", "components.json"],
  ["shadcn/index.css", "src/index.css"],
  ["assets/logo/favicon.svg", "public/favicon.svg"],
]) {
  fs.mkdirSync(path.dirname(path.join(demo, to)), { recursive: true });
  fs.copyFileSync(path.join(design, from), path.join(demo, to));
}
execFileSync(
  process.execPath,
  [path.join(design, "bin/ohmtools-design.mjs"), "add", "--all", "--force"],
  { cwd: demo, stdio: ["ignore", "ignore", "inherit"] },
);
