import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("..", import.meta.url));

function folder(t, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ohmtools-check-"));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), text);
  return dir;
}

function cli(cwd, ...args) {
  const run = spawnSync(process.execPath, [path.join(repo, "bin/ohmtools-design.mjs"), ...args], {
    cwd,
    encoding: "utf8",
  });
  return { status: run.status, output: run.stdout + run.stderr };
}

test("a file that cannot be read fails the check, and the files after it are still checked", (t) => {
  const dir = folder(t, { "loud.css": ".a { text-transform: uppercase }" });
  const { status, output } = cli(dir, "check", "lib/*.ts", ".", "loud.css");
  assert.equal(status, 1);
  assert.match(output, /^lib\/\*\.ts: cannot be read: no such file$/m);
  assert.match(output, /^\.: cannot be read: a directory/m);
  assert.match(output, /^loud\.css: line 1: uppercase text$/m);
  assert.doesNotMatch(output, /^\s+at /m);
});

test("an unknown option exits 2 with the usage", (t) => {
  const { status, output } = cli(folder(t, {}), "check", "--strict", "a.css");
  assert.equal(status, 2);
  assert.match(output, /Unknown option '--strict'/);
  assert.match(output, /usage: ohmtools-design check/);
  assert.doesNotMatch(output, /^\s+at /m);
});
