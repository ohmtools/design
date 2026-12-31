import { afterEach, beforeEach, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const design = path.resolve(import.meta.dirname, "..");
const BUTTON = "src/components/ui/button.tsx";
const COLORS = "src/styles/colors.css";

let app;
beforeEach(() => {
  app = fs.mkdtempSync(path.join(os.tmpdir(), "ohmtools-design-"));
  manifest({ "solid-js": "^2.0.0" });
});
afterEach(() => fs.rmSync(app, { recursive: true }));

const file = (name) => path.join(app, name);
const read = (name) => fs.readFileSync(file(name), "utf8");
const manifest = (dependencies) =>
  fs.writeFileSync(file("package.json"), JSON.stringify({ dependencies }));

function run(...args) {
  const script = path.join(design, "cli/ohmtools-design.mjs");
  const result = spawnSync("node", [script, ...args], {
    cwd: app,
    encoding: "utf8",
  });
  return { code: result.status, text: result.stdout + result.stderr };
}

test("everything is copied, every import resolves, nothing of a test comes along", () => {
  expect(run("add", "--all").code).toBe(0);
  expect(run("check")).toMatchObject({ code: 0 });

  const copies = fs
    .readdirSync(file("src"), { recursive: true })
    .filter((name) => path.extname(name));
  expect(copies.filter((name) => /test/.test(name))).toEqual([]);
  expect(copies).not.toContain("lib/utils.ts");
  const unresolved = copies.flatMap((name) =>
    [...read(`src/${name}`).matchAll(/from "((?:[@~]|\.\.?)\/[^"]+)"/g)]
      .map(([, specifier]) =>
        /^[@~]/.test(specifier)
          ? specifier.slice(2)
          : path.join(path.dirname(name), specifier),
      )
      .filter((base) => base !== "lib/utils")
      .filter((base) =>
        [base, `${base}.ts`, `${base}.tsx`].every(
          (target) => !copies.includes(target),
        ),
      ),
  );
  expect(unresolved).toEqual([]);

  const names = copies.map((name) => path.parse(name).name);
  expect(names).toHaveLength(new Set(names).size);
});

test("a component brings what it imports, the colours and the names of missing packages", () => {
  const { text } = run("add", "app-shell");
  expect(text).toContain(`added: ${COLORS}`);
  expect(text).toContain(`added: ${BUTTON}`);
  expect(text).toMatch(/still to install: .*@ui-sdk\/solid@\d/);
  expect(text).not.toMatch(/still to install: .*solid-js@/);
  expect(read(BUTTON)).toStartWith(
    "// ohmtools/design: solid/src/components/ui/button.tsx",
  );
  expect(run("add", "app-shell").text).not.toContain("added");
});

test("every missing package is named in the version the design is made with", () => {
  const [, missing] = run("add", "--all").text.split("still to install: ");
  const without = missing
    .trim()
    .split(" ")
    .filter((one) => !/.@[\^~]?\d/.test(one));
  expect(without).toEqual([]);
});

test("a package the design pins is named if the app has another version of it, others are not", () => {
  const { dependencies } = JSON.parse(
    fs.readFileSync(path.join(design, "solid/package.json"), "utf8"),
  );
  manifest({ ...dependencies, "@ui-sdk/solid": "0.1.0-beta.1" });
  expect(run("add", "slider").text).toEndWith(
    `\nstill to install: @ui-sdk/solid@${dependencies["@ui-sdk/solid"]}\n`,
  );
  manifest({ ...dependencies, "solid-js": "^2.0.0" });
  expect(run("add", "slider").text).not.toContain("still to install");
});

test("an app's own file stays unless --force", () => {
  fs.mkdirSync(path.dirname(file(BUTTON)), { recursive: true });
  fs.writeFileSync(file(BUTTON), "export const Button = 1;\n");
  expect(run("add", "button").text).toContain("kept");
  expect(read(BUTTON)).toBe("export const Button = 1;\n");
  run("add", "--force", "button");
  expect(read(BUTTON)).toStartWith("// ohmtools/design: solid/");
});

test("a name the design does not have copies nothing, beside --all, too", () => {
  for (const args of [["button"], ["--all"]])
    expect(run("add", ...args, "nope")).toMatchObject({
      code: 2,
      text: expect.stringContaining("nope"),
    });
  expect(fs.existsSync(file("src"))).toBe(false);
});

test("the check finds an edited copy, and add repairs it", () => {
  run("add", "button");
  fs.appendFileSync(file(BUTTON), "// mine\n");
  expect(run("check")).toMatchObject({
    code: 1,
    text: expect.stringContaining(BUTTON),
  });
  run("add", "button");
  expect(run("check").code).toBe(0);
});

test("the check finds a copy of what the design no longer has, and an app without copies", () => {
  expect(run("check").code).toBe(1);
  run("add", "button");
  fs.writeFileSync(
    file("src/gone.ts"),
    "// ohmtools/design: solid/src/gone.ts\n",
  );
  expect(run("check")).toEqual({
    code: 1,
    text: "src/gone.ts: the design no longer has it, delete it\n",
  });
});

test("a file from a Windows editor is the same copy", () => {
  run("add", "button");
  fs.writeFileSync(
    file(BUTTON),
    `\uFEFF${read(BUTTON).replaceAll("\n", "\r\n")}`,
  );
  expect(run("check").code).toBe(0);
});

test("wrong use and unknown names end with 2 and copy nothing", () => {
  for (const args of [[], ["add"], ["new"], ["add", "--what"], ["add", "nope"]])
    expect(run(...args).code).toBe(2);
  expect(fs.readdirSync(app)).toEqual(["package.json"]);
});

test("an app without Solid gets nothing copied, and its old copies are named as gone", () => {
  manifest({ react: "^19.0.0" });
  const old = "// ohmtools/design: shadcn/src/components/ui/button.tsx\n";
  fs.mkdirSync(path.dirname(file(BUTTON)), { recursive: true });
  fs.writeFileSync(file(BUTTON), old);
  for (const what of ["button", "--all"])
    expect(run("add", what)).toMatchObject({
      code: 2,
      text: expect.stringContaining("solid-js"),
    });
  expect(read(BUTTON)).toBe(old);
  expect(run("check")).toEqual({
    code: 1,
    text: `${BUTTON}: the design no longer has it, delete it\n`,
  });
});

test("light and dark name the same colours", () => {
  const css = fs.readFileSync(path.join(design, "colors.css"), "utf8");
  const [light, dark] = css
    .split("\n@media")[0]
    .split("\n.dark {")
    .map((block) =>
      [...block.matchAll(/--[\w-]+(?=:)/g)].map(([name]) => name),
    );
  expect(light.length).toBeGreaterThan(40);
  expect(dark).toEqual(light);
});

test("in a folder below the app's nothing is copied to a wrong place", () => {
  fs.mkdirSync(file("src"));
  const script = path.join(design, "cli/ohmtools-design.mjs");
  spawnSync("node", [script, "add", "button"], { cwd: file("src") });
  expect(fs.existsSync(file("src/src"))).toBe(false);
});

test("the list names what a component uses once each", () => {
  const twice = [...run("list").text.matchAll(/^(\S+) .*\(uses (.*)\)$/gm)]
    .map(([, name, uses]) => [name, uses.split(", ")])
    .filter(([, uses]) => new Set(uses).size < uses.length)
    .map(([name]) => name);
  expect(twice).toEqual([]);
});
