import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { checkComponentsJson, checkFile } from "../check.mjs";
import { add, components, resolve, specifiers } from "../components.mjs";
import { root } from "../tokens.mjs";

const SOLID_APP = { dependencies: { "solid-js": "2.0.6" } };

function app(t, manifest) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ohmtools-solid-"));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  if (manifest)
    fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify(manifest));
  return dir;
}

function cli(cwd, ...args) {
  const run = spawnSync(
    process.execPath,
    [path.join(root, "cli/ohmtools-design.mjs"), ...args],
    {
      cwd,
      encoding: "utf8",
    },
  );
  return { status: run.status, output: run.stdout + run.stderr };
}

test("every shared Solid component passes the check, and its copy names its path", () => {
  const list = components("solid");
  assert.ok(list.length > 0);
  for (const c of list) {
    assert.match(
      c.text,
      new RegExp(`^(//|/\\*) ohmtools/design: ${c.path} `),
      c.path,
    );
    assert.deepEqual(checkFile(path.join(root, c.path)), [], c.path);
  }
});

test("in Solid's tree names are unique and every import resolves (the app brings ~/lib/utils)", () => {
  const list = components("solid");
  const names = list.map((c) => c.name);
  assert.deepEqual(
    names.filter((name, i) => names.indexOf(name) !== i),
    [],
  );
  for (const c of list)
    assert.deepEqual(
      c.missing.filter((s) => s !== "~/lib/utils"),
      [],
      c.name,
    );
});

test("neither tests nor their helpers nor the app's own utils are shared", () => {
  const files = fs.readdirSync(path.join(root, "solid/src"), {
    recursive: true,
  });
  assert.ok(
    files.some((file) => file.includes(".test.")),
    "there are tests to leave out",
  );
  for (const { target } of components("solid")) {
    assert.doesNotMatch(target, /\.test\.|\/test\/|^src\/lib\/utils\.ts$/);
  }
});

test("the package bunx and npx fetch holds what apps get, neither tests nor a demo", () => {
  const args = ["pm", "pack", "--dry-run"];
  const { stdout } = spawnSync(process.execPath, args, {
    cwd: root,
    encoding: "utf8",
  });
  const packed = [...stdout.matchAll(/^packed \S+ (.+)$/gm)].map(
    ([, file]) => file,
  );
  assert.deepEqual(
    packed.filter((file) => file.startsWith("solid/")).sort(),
    [
      ...components("solid").map((c) => c.path),
      "solid/components.json",
      "solid/App.css",
      "solid/package.json",
      "solid/src/lib/utils.ts",
    ].sort(),
  );
  const missing = components("shadcn").filter((c) => !packed.includes(c.path));
  assert.deepEqual(missing, []);
  assert.deepEqual(
    packed.filter((file) => /\/(demo|test)\/|\.test\./.test(file)),
    [],
  );
});

test("an app with solid-js gets Solid's button, any other React's", (t) => {
  const button = (manifest) => {
    const dir = app(t, manifest);
    add(["button"], { cwd: dir });
    return fs.readFileSync(
      path.join(dir, "src/components/ui/button.tsx"),
      "utf8",
    );
  };
  for (const kind of ["dependencies", "devDependencies", "peerDependencies"]) {
    assert.match(
      button({ [kind]: { "solid-js": "2" } }),
      /^\/\/ ohmtools\/design: solid\/src\//,
    );
  }
  for (const manifest of [undefined, {}, { dependencies: { react: "19" } }]) {
    assert.match(button(manifest), /^\/\/ ohmtools\/design: shadcn\/src\//);
  }
});

test("list and add --all show and copy the app's own tree", (t) => {
  const solid = app(t, SOLID_APP);
  assert.match(
    cli(solid, "list").output,
    /^solid-ui +src\/styles\/solid-ui\.css$/m,
  );
  assert.doesNotMatch(cli(app(t), "list").output, /solid/);
  const { status, output } = cli(solid, "add", "--all");
  assert.equal(status, 0, output);
  assert.match(output, /^added: src\/styles\/solid-ui\.css$/m);
  assert.match(
    output,
    /^still to install: bun add .*@ui-sdk\/solid@0\.1\.0-beta\.\d+ /m,
  );
  assert.doesNotMatch(output, /install: .*[ ]solid-js/);
});

test("list names a broken package.json instead of guessing the tree", (t) => {
  const dir = app(t);
  fs.writeFileSync(path.join(dir, "package.json"), "{");
  const { status, output } = cli(dir, "list");
  assert.equal(status, 2);
  assert.match(output, /^package\.json: /);
});

test("what a file beside it or a lazy import names is copied along", () => {
  assert.ok(
    resolve(["ohmtools"], components("solid")).some(
      (c) => c.name === "solid-ui",
    ),
  );
  assert.deepEqual(
    specifiers(`import "./a.css";
import type { B } from "./b";
export {
  c,
} from "~/lib/ohmtools/c";
const D = lazy(() => import("~/components/ui/d"));
const E = lazy(() =>
  import(
    "~/components/ui/e"
  ),
);
`),
    [
      "./a.css",
      "./b",
      "~/lib/ohmtools/c",
      "~/components/ui/d",
      "~/components/ui/e",
    ],
  );
});

test("the check catches an edited copy from either tree and names the app's own command", (t) => {
  for (const [tree, manifest, command] of [
    ["solid", SOLID_APP, "bunx github:"],
    ["shadcn", undefined, "npx --yes --allow-git=root github:"],
  ]) {
    const dir = app(t, manifest);
    add(["button"], { cwd: dir });
    const copy = path.join(dir, "src/components/ui/button.tsx");
    assert.deepEqual(checkFile(copy), []);
    assert.equal(add(["button"], { cwd: dir }).results[0].status, "unchanged");
    fs.appendFileSync(copy, "// edited\n");
    const problem = checkFile(copy).join();
    assert.match(problem, new RegExp(`differs from the design's ${tree}/src/`));
    assert.ok(
      problem.includes(`\`${command}ohmtools/design add button\``),
      problem,
    );
    assert.equal(add(["button"], { cwd: dir }).results[0].status, "updated");
  }
});

test("components.json is compared with that of its own kind", () => {
  const read = (tree) =>
    JSON.parse(fs.readFileSync(path.join(root, tree, "components.json")));
  const solid = read("solid");
  assert.deepEqual(checkComponentsJson(JSON.stringify(solid)), []);
  assert.deepEqual(
    checkComponentsJson(JSON.stringify({ ...solid, style: "nova" })),
    ['style is "nova", expected "vega"'],
  );
  const { $schema, ...react } = read("shadcn");
  assert.deepEqual(checkComponentsJson(JSON.stringify(react)), []);
});
