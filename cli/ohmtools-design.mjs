#!/usr/bin/env node
// Copies the shared components into an app. The React apps run it with Node.
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const USAGE = `usage: ohmtools-design list
       ohmtools-design add [--force] <component>... | --all
       ohmtools-design check

Run it in the app's folder. With solid-js in the package.json it takes the
components in solid/, else those in shadcn/.

list   the shared components and what each one imports
add    copies components, what they import and the colours into src/, and names
       the packages to install; a file of the app's own stays unless --force
check  fails when a copy in src/ differs from the design`;

const design = path.resolve(import.meta.dirname, "..");
// The React components have no package.json of their own: their demo's names the versions.
const MANIFESTS = { solid: "solid", shadcn: "shadcn/demo" };
const MARKER = /^(?:\/\/|\/\*) ohmtools\/design: (\S+)/;
const NOT_SHARED = /\.test\.|\/test\/|^src\/lib\/utils\.ts$/;
const IMPORT =
  /(?:^\s*(?:import|export)[^"']*?from\s|^\s*import\s|^@import\s|\bimport\()\s*["']([^"']+)["']/gm;

// Windows editors write a byte order mark and other line ends.
const read = (file) =>
  fs.readFileSync(file, "utf8").replace(/^\uFEFF|\r(?=\n)/g, "");
const nameOf = (file) => path.basename(file).replace(/\.(tsx?|css)$/, "");
const packageOf = (specifier) =>
  specifier.split("/", specifier.startsWith("@") ? 2 : 1).join("/");

function dependencies(dir) {
  const file = path.join(dir, "package.json");
  if (!fs.existsSync(file)) return {};
  const { dependencies, devDependencies } = JSON.parse(read(file));
  return { ...dependencies, ...devDependencies };
}

const filesIn = (dir) =>
  fs
    .readdirSync(dir, { recursive: true })
    .map((file) => file.split(path.sep).join("/"))
    .filter((file) => /\.(tsx?|css)$/.test(file))
    .sort();

function copyOf(source) {
  const marker = `ohmtools/design: ${source} (copied by \`ohmtools-design add\`, do not edit)`;
  const line = source.endsWith(".css") ? `/* ${marker} */` : `// ${marker}`;
  return `${line}\n${read(path.join(design, source))}`;
}

/** What the design shares with apps of this kind (`solid` or `shadcn`). */
function components(kind) {
  const list = [
    { source: "colors.css", target: "src/styles/colors.css" },
    ...filesIn(path.join(design, kind, "src")).map((file) => ({
      source: `${kind}/src/${file}`,
      target: `src/${file}`,
    })),
  ].filter(({ target }) => !NOT_SHARED.test(target));
  for (const component of list) {
    component.name = nameOf(component.source);
    component.text = copyOf(component.source);
    component.uses = new Set();
    component.packages = [];
    for (const [, specifier] of component.text.matchAll(IMPORT)) {
      if (!/^([@~]|\.\.?)\//.test(specifier)) {
        component.packages.push(packageOf(specifier));
        continue;
      }
      const base = /^[@~]/.test(specifier)
        ? `src/${specifier.slice(2)}`
        : path.posix.join(path.posix.dirname(component.target), specifier);
      const used = list.find(({ target }) =>
        [base, `${base}.ts`, `${base}.tsx`].includes(target),
      );
      if (used) component.uses.add(nameOf(used.source));
    }
  }
  return list;
}

function pick(names, list) {
  const unknown = names.filter((name) => !list.some((c) => c.name === name));
  if (unknown.length) fail(2, `unknown component: ${unknown.join(", ")}`);
  const picked = new Set(["colors", ...names]);
  // A set also visits what is added while it is walked.
  for (const name of picked)
    for (const used of list.find((c) => c.name === name).uses) picked.add(used);
  return list.filter((c) => picked.has(c.name));
}

function add(names, kind, force) {
  const picked = pick(names, components(kind));
  for (const { target, text } of picked) {
    const current = fs.existsSync(target) ? read(target) : undefined;
    if (current === text) continue;
    if (current !== undefined && !MARKER.test(current) && !force) {
      console.log(`kept, the app's own (--force replaces it): ${target}`);
      continue;
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
    console.log(`${current === undefined ? "added" : "updated"}: ${target}`);
  }
  const installed = dependencies(".");
  const versions = dependencies(path.join(design, MANIFESTS[kind]));
  // A copy is written for exactly the version of a package that the design pins, such as a beta.
  const fits = (name) =>
    name in installed &&
    (!/^\d/.test(versions[name]) || installed[name] === versions[name]);
  const missing = [...new Set(picked.flatMap((c) => c.packages))]
    .filter((name) => !fits(name))
    .map((name) => (versions[name] ? `${name}@${versions[name]}` : name));
  if (missing.length)
    console.log(`\nstill to install: ${missing.sort().join(" ")}`);
}

function check() {
  const copies = (fs.existsSync("src") ? filesIn("src") : [])
    .map((file) => ({ file: `src/${file}`, text: read(`src/${file}`) }))
    .filter(({ text }) => MARKER.test(text));
  if (!copies.length) fail(1, "no copied component in src/");
  const wrong = copies.flatMap(({ file, text }) => {
    const [, source] = text.match(MARKER);
    if (!fs.existsSync(path.join(design, source)))
      return `${file}: the design no longer has it, delete it`;
    if (text === copyOf(source)) return [];
    return `${file} differs from the design: \`add ${nameOf(file)}\` copies it again`;
  });
  if (wrong.length) fail(1, wrong.join("\n"));
  console.log(`${copies.length} copies equal the design`);
}

function fail(code, message) {
  console.error(message);
  process.exit(code);
}

let input;
try {
  input = parseArgs({
    allowPositionals: true,
    options: { all: { type: "boolean" }, force: { type: "boolean" } },
  });
} catch (error) {
  fail(2, `${error.message}\n\n${USAGE}`);
}
const { all, force } = input.values;
const [command, ...names] = input.positionals;
const hasManifest = (dir) => fs.existsSync(path.join(dir, "package.json"));
if (!hasManifest(".")) {
  let app = path.resolve("..");
  while (!hasManifest(app) && app !== path.dirname(app))
    app = path.dirname(app);
  if (hasManifest(app)) fail(2, `run it in the app's folder: ${app}`);
}
const kind = "solid-js" in dependencies(".") ? "solid" : "shadcn";

if (command === "list") {
  for (const { name, target, uses } of components(kind))
    console.log(
      `${name.padEnd(24)} ${target}${uses.size ? ` (uses ${[...uses].join(", ")})` : ""}`,
    );
} else if (command === "add" && (all || names.length)) {
  if (all) names.push(...components(kind).map((c) => c.name));
  add(names, kind, force);
} else if (command === "check") {
  check();
} else {
  fail(2, USAGE);
}
