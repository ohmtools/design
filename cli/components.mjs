import fs from "node:fs";
import path from "node:path";
import { root } from "./tokens.mjs";

const ALIAS = { shadcn: "@/", solid: "~/" };
// The React apps use npm, the Solid ones Bun.
const DESIGN = {
  shadcn: "npx --yes --allow-git=root github:ohmtools/design",
  solid: "bunx github:ohmtools/design",
};
const INSTALL = { shadcn: "npm install", solid: "bun add" };
const MARKER = /^\uFEFF?(?:\/\/|\/\*) ohmtools\/design: (\S+)/;
const NOT_SHARED = /\.test\.|\/test\/|^src\/lib\/utils\.ts$/;

export function markerFor(file) {
  const marker = `ohmtools/design: ${file} (copied by \`ohmtools-design add\`, do not edit)`;
  return file.endsWith(".css") ? `/* ${marker} */` : `// ${marker}`;
}

const marked = (text, file) =>
  MARKER.test(text) ? text : `${markerFor(file)}\n${text}`;

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });

const isInternal = (specifier) => /^(?:[@~]|\.\.?)\//.test(specifier);

export const specifiers = (text) =>
  [
    ...text.matchAll(
      /(?:^\s*(?:import|export)[^"']*?from\s|^\s*import\s|^@import\s|\bimport\()\s*["']([^"']+)["']/gm,
    ),
  ].map((m) => m[1]);

export const treeOf = (cwd) =>
  "solid-js" in installed(cwd) ? "solid" : "shadcn";

export function components(tree = "shadcn") {
  const files = walk(path.join(root, tree, "src"))
    .filter((file) => /\.(tsx?|css)$/.test(file))
    .sort();
  const list = files
    .map((file) => {
      const repo = path.relative(root, file).split(path.sep).join("/");
      return {
        name: path.basename(file).replace(/\.(tsx?|css)$/, ""),
        path: repo,
        target: repo.slice(`${tree}/`.length),
        text: marked(fs.readFileSync(file, "utf8"), repo),
      };
    })
    .filter((c) => !NOT_SHARED.test(c.target));
  const byTarget = new Map(list.map((c) => [c.target, c]));
  const internal = (specifier, from) => {
    const base = specifier.startsWith(ALIAS[tree])
      ? "src/" + specifier.slice(ALIAS[tree].length)
      : path.posix.join(path.posix.dirname(from), specifier);
    return ["", ".tsx", ".ts"]
      .map((end) => byTarget.get(base + end))
      .find(Boolean);
  };
  for (const c of list) {
    const all = specifiers(c.text);
    const own = all.filter(isInternal);
    c.uses = [
      ...new Set(own.map((s) => internal(s, c.target)?.name).filter(Boolean)),
    ];
    c.packages = [
      ...new Set(
        all
          .filter((s) => !isInternal(s))
          .map((s) =>
            s.startsWith("@")
              ? s.split("/").slice(0, 2).join("/")
              : s.split("/")[0],
          ),
      ),
    ].sort();
    c.missing = own.filter((s) => !internal(s, c.target));
  }
  return list;
}

export function resolve(names, list = components()) {
  const byName = new Map(list.map((c) => [c.name, c]));
  const unknown = names.filter((name) => !byName.has(name));
  if (unknown.length)
    throw new Error(`unknown component: ${unknown.join(", ")}`);
  const picked = new Set();
  const visit = (name) => {
    if (picked.has(name)) return;
    picked.add(name);
    for (const used of byName.get(name).uses) visit(used);
  };
  names.forEach(visit);
  return list.filter((c) => picked.has(c.name));
}

function installed(cwd) {
  const manifest = path.join(cwd, "package.json");
  if (!fs.existsSync(manifest)) return {};
  try {
    const pkg = JSON.parse(
      fs.readFileSync(manifest, "utf8").replace(/^\uFEFF/, ""),
    );
    return {
      ...pkg.dependencies,
      ...pkg.devDependencies,
      ...pkg.peerDependencies,
    };
  } catch (error) {
    throw new Error(`package.json: ${error.message}; nothing copied`);
  }
}

export function add(names, { cwd = process.cwd(), force = false } = {}) {
  const tree = treeOf(cwd);
  const picked = resolve(names, components(tree));
  const have = installed(cwd);
  const results = picked.map((c) => {
    const target = path.join(cwd, c.target);
    const current = fs.existsSync(target)
      ? fs.readFileSync(target, "utf8")
      : null;
    if (current === c.text) return { file: c.target, status: "unchanged" };
    if (current !== null && !MARKER.test(current) && !force) {
      return {
        file: c.target,
        status: "kept (the app's own file; --force replaces it)",
      };
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, c.text);
    return { file: c.target, status: current === null ? "added" : "updated" };
  });
  const wanted = tree === "solid" ? installed(path.join(root, tree)) : {};
  const packages = [...new Set(picked.flatMap((c) => c.packages))]
    .filter((p) => !(p in have))
    .sort()
    .map((p) => (p in wanted ? `${p}@${wanted[p]}` : p));
  return { results, packages, install: INSTALL[tree] };
}

export function checkCopy(text) {
  const marker = text.match(MARKER);
  if (!marker) return [];
  const source = path.join(root, marker[1]);
  const tree = /^(shadcn|solid)\/src\//.exec(marker[1])?.[1];
  if (!tree || !fs.existsSync(source)) {
    return [`names ${marker[1]}, which the design does not have`];
  }
  const normal = (s) => s.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  if (
    normal(text) === normal(marked(fs.readFileSync(source, "utf8"), marker[1]))
  )
    return [];
  const name = path.basename(marker[1]).replace(/\.(tsx?|css)$/, "");
  return [
    `differs from the design's ${marker[1]}: do not edit a copied component, ` +
      `run \`${DESIGN[tree]} add ${name}\` (or change it in the design)`,
  ];
}
