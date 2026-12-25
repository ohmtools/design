#!/usr/bin/env node
import { parseArgs } from "node:util";
import { checkFile } from "./check.mjs";
import { add, components, treeOf } from "./components.mjs";

const USAGE = `usage: ohmtools-design check <file>...
       ohmtools-design add [--force] <component>... | --all
       ohmtools-design list

check: exits 1 when a file does not follow the design
  *.css            a file that declares --primary in :root or .dark must carry
                   the theme unchanged (with tailwindcss: also the step variants
                   and popup-glass);
                   in any other, a theme value set in :root or .dark (a font
                   also in @theme) must be the design's
  components.json  the shadcn style settings must match shadcn/components.json
  copied component a file with the design's marker must equal the design's copy
  no uppercase text in .css .scss .less, .ts .tsx .js .jsx .mjs .mdx,
                   .html .svg .vue .svelte .astro, .tex .cls .sty

add: copies shared components (and what they import) into src/, the same
  paths as in shadcn/src/; a file of the app's own stays unless --force.
list: the shared components and what each one imports.

An app with solid-js in its package.json gets solid/ instead of shadcn/.`;

function readArguments() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        help: { type: "boolean", short: "h" },
        all: { type: "boolean" },
        force: { type: "boolean" },
      },
      strict: true,
    });
  } catch (error) {
    console.error(`${error.message}\n\n${USAGE}`);
    process.exit(2);
  }
}

function orExit(run) {
  try {
    return run();
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}

const shared = () => components(treeOf(process.cwd()));

const { positionals, values } = readArguments();
const [command, ...args] = positionals;

if (values.help) {
  console.log(USAGE);
} else if (command === "check" && args.length) {
  let failed = 0;
  for (const file of args) {
    const problems = checkFile(file);
    for (const problem of problems) console.error(`${file}: ${problem}`);
    if (problems.length) failed++;
  }
  if (failed) {
    console.error(
      `${failed} of ${args.length} files do not follow the OhmTools design (DESIGN.md)`,
    );
    process.exit(1);
  }
  console.log(`${args.length} files follow the OhmTools design`);
} else if (command === "add" && (args.length || values.all)) {
  const outcome = orExit(() => {
    const names = values.all ? [...shared().map((c) => c.name), ...args] : args;
    return add(names, { force: values.force });
  });
  for (const { file, status } of outcome.results)
    console.log(`${status}: ${file}`);
  if (outcome.packages.length)
    console.log(
      `\nstill to install: ${outcome.install} ${outcome.packages.join(" ")}`,
    );
} else if (command === "list" && !args.length) {
  for (const c of orExit(shared)) {
    const uses = c.uses.length ? ` (uses ${c.uses.join(", ")})` : "";
    console.log(`${c.name.padEnd(24)} ${c.target}${uses}`);
  }
} else {
  console.error(USAGE);
  process.exit(2);
}
