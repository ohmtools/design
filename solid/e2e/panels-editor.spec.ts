import type { Page } from "@playwright/test";
import { button, expect, field, restingBox, test as base } from "./test";

const test = base.extend<{ editor: Page }>({
  editor: async ({ open }, use) => use(await open("panels-editor")),
});

// Faster, and nothing is missed: how things move is in panels-motion.spec.ts.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const WIDE = { width: 1194, height: 834 }; // the iPad of the compact step, turned
const COMPACT = { width: 834, height: 1194 };

const popup = (page: Page) =>
  page.getByRole("dialog", { name: "Functions", exact: true });
const formula = (page: Page) => field(page, "Formula");

test("an editor stands in the page where it fits, else its summary does and Edit opens a drawer or a sheet from the right", async ({
  editor,
  step,
}) => {
  await expect(
    field(editor, "Name"),
    "the app says that this one fits everywhere",
  ).toBeVisible();
  await expect(button(editor, "Edit the names")).toHaveCount(0);
  if (step === "wide") {
    await expect(formula(editor)).toBeVisible();
    await expect(editor.getByText("f(t) = 1")).toBeHidden();
    return expect(button(editor, "Edit")).toHaveCount(0);
  }
  await expect(formula(editor)).toBeHidden();
  await expect(editor.getByText("f(t) = 1")).toBeVisible();
  await button(editor, "Edit").click();
  const box = await restingBox(popup(editor));
  const screen = editor.viewportSize()!;
  expect(box.y + box.height).toBeGreaterThanOrEqual(screen.height);
  if (step === "narrow") {
    expect(box.width).toBe(screen.width);
    expect(box.y, "as tall as what is in it").toBeGreaterThan(
      screen.height / 2,
    );
  } else {
    expect(box).toMatchObject({ x: screen.width - 380, y: 0, width: 380 });
    await button(popup(editor), "Close").click();
    await expect(popup(editor)).toBeHidden();
  }
});

test("a tap on Edit does not bring up the keyboard over what is to be edited", async ({
  editor,
  step,
}) => {
  test.skip(step === "wide", "the editor is in the page");
  await button(editor, "Edit").tap();
  await restingBox(popup(editor));
  await expect(formula(editor)).toBeVisible();
  await expect(formula(editor)).not.toBeFocused();
});

test("what is typed in an open editor stays as the phone is turned", async ({
  editor,
  step,
}) => {
  test.skip(step !== "narrow", "only a phone turns its drawer into a sheet");
  await button(editor, "Edit").click();
  await formula(editor).fill("cos(t)");
  await editor.setViewportSize({ width: 844, height: 390 });
  await expect(button(popup(editor), "Close"), "a sheet").toBeVisible();
  await expect(formula(editor)).toHaveValue("cos(t)");
  await expect(formula(editor)).toBeFocused();
});

test("an open editor goes into the page as that grows wide enough, and opens again only with its button", async ({
  editor,
  step,
}) => {
  test.skip(step !== "compact", "only an iPad is turned to a wide page");
  await button(editor, "Edit").click();
  await formula(editor).fill("sin(t)");
  await editor.setViewportSize(WIDE);
  await expect(popup(editor)).toBeHidden();
  await expect(formula(editor)).toHaveValue("sin(t)");
  await button(editor, "Add one").click();
  await expect(
    editor.getByText("Count: 1"),
    "nothing is left lying over it",
  ).toBeVisible();
  await formula(editor).fill("cos(t)");
  await editor.setViewportSize(COMPACT);
  await expect(button(editor, "Edit")).toBeVisible();
  await expect(popup(editor)).toBeHidden();
  await button(editor, "Edit").click();
  await expect(formula(editor)).toHaveValue("cos(t)");
});

test("the focus goes along with an open editor into the page", async ({
  editor,
  step,
}) => {
  test.skip(step !== "compact", "only an iPad is turned to a wide page");
  await button(editor, "Edit").click();
  await formula(editor).focus();
  await editor.setViewportSize(WIDE);
  await expect(popup(editor)).toBeHidden();
  await expect(formula(editor)).toBeFocused();
});

test("the focus is never lost where an editor changes its place", async ({
  editor,
  step,
}) => {
  test.skip(step === "narrow", "a phone has no wide page");
  if (step === "wide") {
    // As by Ctrl and + on a small laptop, too
    await formula(editor).focus();
    await editor.setViewportSize(COMPACT);
    await expect(formula(editor)).toBeHidden();
    return expect(button(editor, "Edit")).toBeFocused();
  }
  await button(editor, "Edit").press("Enter");
  await expect(popup(editor)).toBeVisible();
  await button(popup(editor), "Close").focus();
  await editor.setViewportSize(WIDE);
  await expect(popup(editor)).toBeHidden();
  await expect(formula(editor)).toBeFocused();
});
