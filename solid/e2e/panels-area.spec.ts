import type { Locator, Page } from "@playwright/test";
import { button, expect, field, restingBox, test as base } from "./test";

const test = base.extend<{ area: Page }>({
  area: async ({ open }, use) => use(await open("panels-area")),
});

// Faster, and nothing is missed: how things move is in panels-motion.spec.ts.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const DIALOG = { width: 1194, height: 834 }; // the iPad of the compact step, turned
const PAGE = { width: 834, height: 1194 };

const dialog = (page: Page) =>
  page.getByRole("dialog", { name: "Settings", exact: true });
/** A page of its own */
const ownPage = (page: Page, name: string) =>
  page.getByRole("region", { name, exact: true });
const sections = (page: Page) =>
  page.getByRole("navigation", { name: "Settings" });
const section = (page: Page, name: string | RegExp) =>
  sections(page).getByRole("button", { name });
const showSettings = async (page: Page) => {
  await button(page, "Settings").click();
  await expect(sections(page)).toBeVisible();
};
const under = async (one: Locator, other: Locator) =>
  (await restingBox(one)).y - (await restingBox(other)).y;

test("on wide screens the settings are one large dialog: the sections on the left, the open one beside them", async ({
  area,
  step,
}) => {
  test.skip(step !== "wide", "elsewhere they are pages");
  await showSettings(area);
  const box = await restingBox(dialog(area));
  const { width, height } = area.viewportSize()!;
  expect(box.x).toBeCloseTo(width - box.x - box.width, 0);
  expect(box.y).toBeCloseTo(height - box.y - box.height, 0);
  expect(box.width).toBeGreaterThan(900);
  await expect(section(area, "General")).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(area.getByRole("tab", { name: "Deutsch" })).toBeVisible();

  await section(area, "Constants").click();
  await expect(section(area, "Constants")).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(section(area, "General")).not.toHaveAttribute("aria-current");
  await expect(area.getByRole("heading", { name: "Constants" })).toBeVisible();
  await area.getByText("Constant 40").scrollIntoViewIfNeeded();
  await expect(dialog(area)).toBeInViewport({ ratio: 1 });
  await section(area, "About").click();
  await section(area, "Constants").click();
  await expect(
    area.getByText("Constant 1", { exact: true }),
    "from its beginning",
  ).toBeInViewport();

  await button(area, "Close").click();
  await expect(dialog(area)).toBeHidden();
  await showSettings(area);
  await expect(section(area, "Constants")).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("elsewhere they are a page that lists the sections with what is set now, each a page one level deeper", async ({
  area,
  step,
}) => {
  test.skip(step === "wide", "a dialog there");
  test.skip(step === "compact", "the same pages as on phones");
  await showSettings(area);
  const { width, height } = area.viewportSize()!;
  expect(await restingBox(ownPage(area, "Settings"))).toEqual({
    x: 0,
    y: 0,
    width,
    height,
  });
  await expect(section(area, /^General.*English$/)).toBeVisible();
  await expect(section(area, /^Constants.*2 changed$/)).toBeVisible();
  await section(area, /^About.*v1\.2\.3$/).click();
  const about = ownPage(area, "About");
  await expect(about.getByText("What this is")).toBeVisible();
  await expect(about.getByRole("heading", { name: "About" })).toBeVisible();
  await button(about, "Back").click();
  await expect(
    section(area, /^About/),
    "where the person was in the list",
  ).toBeFocused();
  await button(ownPage(area, "Settings"), "Back").click();
  await expect(sections(area)).toBeHidden();
  await showSettings(area);
  await expect(
    section(area, /^General/),
    "opens with the list again",
  ).toBeVisible();
});

test("a long value leaves the whole name of its section in sight", async ({
  open,
  step,
}) => {
  test.skip(step === "wide", "the dialog shows no values");
  const page = await open("look-long-words");
  await button(page, "Einstellungen").click();
  const name = page.getByText("Hochschule", { exact: true });
  await expect(name).toBeVisible();
  expect(
    await name.evaluate((one) => one.scrollWidth - one.clientWidth),
  ).toBeLessThanOrEqual(0);
});

test("a button outside leads to one section, on pages with the list as the next level back", async ({
  area,
  step,
}) => {
  test.skip(step === "compact", "the same pages as on phones");
  await button(area, "Show the constants").click();
  await expect(area.getByText("Constant 1", { exact: true })).toBeVisible();
  if (step === "wide") {
    await expect(section(area, "Constants")).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(section(area, "Constants")).toBeFocused();
  } else {
    await button(ownPage(area, "Constants"), "Back").click();
    await expect(section(area, /^Constants/)).toBeFocused();
  }
});

test("a button inside leads to another section of the open settings", async ({
  area,
  step,
}) => {
  test.skip(step === "compact", "the same pages as on phones");
  await showSettings(area);
  if (step !== "wide") await section(area, /^General/).click();
  await button(area, "Go to the constants").click();
  await expect(area.getByText("Constant 1", { exact: true })).toBeVisible();
  await expect(area.getByRole("tab", { name: "Deutsch" })).toBeHidden();
  if (step === "wide") await expect(section(area, "Constants")).toBeFocused();
  else await expect(ownPage(area, "Constants")).toBeVisible();
});

test("a turned iPad stays in the section, with what is typed, focused and scrolled in it", async ({
  area,
  step,
}) => {
  test.skip(
    step !== "compact",
    "only an iPad is turned from pages to the dialog",
  );
  await showSettings(area);
  await section(area, /^Constants/).click();
  const speed = field(area, "Speed of light");
  const heading = area.getByRole("heading", { name: "Constants" });
  await speed.fill("300000 km/s");
  await area.getByText("Constant 20").evaluate((one) => one.scrollIntoView());
  const constant = area.getByText("Constant 20");
  const before = await under(speed, constant);
  for (const size of [DIALOG, PAGE]) {
    await area.setViewportSize(size);
    await expect(
      size === DIALOG ? dialog(area) : ownPage(area, "Constants"),
    ).toBeVisible();
    await expect(speed).toHaveValue("300000 km/s");
    await expect(speed).toBeFocused();
    expect(await under(speed, constant)).toBeCloseTo(before, 0);
    expect(
      await under(constant, heading),
      "right under the title",
    ).toBeLessThan(100);
  }
});

test("a turned iPad shows the list unless the person has worked in the section the dialog began with", async ({
  area,
  step,
}) => {
  test.skip(
    step !== "compact",
    "only an iPad is turned from the dialog to pages",
  );
  await area.setViewportSize(DIALOG);
  await showSettings(area);
  await area.setViewportSize(PAGE);
  await expect(section(area, /^General.*English$/)).toBeVisible();
  await area.setViewportSize(DIALOG);
  await area.getByRole("tab", { name: "Deutsch" }).click();
  await area.setViewportSize(PAGE);
  await expect(ownPage(area, "General")).toBeVisible();
  await expect(area.getByRole("tab", { name: "Deutsch" })).toBeFocused();
});

test("each language is named in itself and marked as such, so a screen reader pronounces it right", async ({
  area,
  step,
}) => {
  test.skip(step !== "wide", "the same on every step");
  await showSettings(area);
  const german = area.getByRole("tab", { name: "Deutsch" });
  await expect(german).toHaveAttribute("lang", "de");
  await expect(area.getByRole("tab", { name: "English" })).toHaveAttribute(
    "lang",
    "en",
  );
  await german.click();
  await expect(german).toHaveAttribute("aria-selected", "true");
});
