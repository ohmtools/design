import { button, expect, field, restingBox, test } from "./demo";

test("the tabs switch the view: in the bar at the bottom on phones, in the header elsewhere", async ({
  demo,
  step,
}) => {
  const tab = demo.getByRole("tab", { name: "Text" });
  const { y } = await restingBox(tab);
  if (step === "narrow")
    expect(y).toBeGreaterThan(demo.viewportSize()!.height - 100);
  else expect(y).toBeLessThan(120);
  await tab.click();
  await expect(demo.getByText("Paragraph 1", { exact: true })).toBeVisible();
  await expect(demo.getByText("Thirty paragraphs")).toBeVisible();
  await expect(button(demo, "Details")).toBeHidden();
});

test("the content scrolls in itself, never the page", async ({ demo }) => {
  await demo.getByRole("tab", { name: "Text" }).click();
  await demo.getByText("Paragraph 30").scrollIntoViewIfNeeded();
  await expect(demo.getByText("Paragraph 30")).toBeInViewport();
  expect(
    await demo.evaluate(() => [scrollY, document.documentElement.scrollHeight]),
  ).toEqual([0, demo.viewportSize()!.height]);
});

test("a panel stands beside the content on wide screens and covers it elsewhere", async ({
  demo,
  step,
}) => {
  await button(demo, "Groups").click();
  await expect(demo.getByRole("heading", { name: "Groups" })).toBeVisible();
  await expect(button(demo, "Group actions")).toBeVisible();
  const covered = await demo.evaluate(() => {
    const text = [...document.querySelectorAll("p")].find(
      (p) => p.textContent === "3 items",
    )!;
    const { left, top } = text.getBoundingClientRect();
    return !text.contains(document.elementFromPoint(left + 2, top + 2));
  });
  expect(covered).toBe(step !== "wide");
});

test("on a phone the browser's back closes a panel's page, not the app", async ({
  demo,
  step,
}) => {
  test.skip(
    step !== "narrow",
    "only phones have pages of their own for panels",
  );
  await button(demo, "Notes").click();
  const heading = demo.getByRole("heading", { name: "Notes" });
  await expect(heading).toBeVisible();
  await demo.goBack();
  await expect(heading).toBeHidden();
  await expect(demo.getByText("3 items")).toBeVisible();
});

test("two panels stand side by side where the window holds them, the newer one on the right", async ({
  demo,
  step,
}) => {
  test.skip(step !== "wide", "two panels need a wide window");
  await demo.setViewportSize({ width: 1920, height: 1080 });
  await button(demo, "Notes").click();
  await expect(demo.getByRole("heading", { name: "Notes" })).toBeVisible();
  await button(demo, "Groups").click();
  const groups = await restingBox(
    demo.getByRole("heading", { name: "Groups" }),
  );
  const notes = await restingBox(demo.getByRole("heading", { name: "Notes" }));
  expect(groups.x).toBeGreaterThan(notes.x);
});

test("the settings are a dialog on wide screens, elsewhere a page with a list of sections", async ({
  demo,
  step,
}) => {
  await button(demo, "Settings").click();
  const german = demo.getByRole("tab", { name: "Deutsch" });
  if (step === "wide") {
    await german.click();
    await demo.keyboard.press("Escape");
    await expect(german).toBeHidden();
  } else {
    await demo.getByRole("button", { name: /^General/ }).click();
    await german.click();
    await demo.goBack();
    await expect(
      demo.getByRole("button", { name: /General.*Deutsch/ }),
    ).toBeVisible();
    await demo.goBack();
  }
  await expect(demo.getByRole("heading", { name: "Settings" })).toBeHidden();
  await expect(demo.getByText("3 items")).toBeVisible();
});

test("editing takes effect at once, in the page or over it", async ({
  demo,
  step,
}) => {
  if (step !== "wide") {
    await button(demo, "Edit").click();
    await field(demo, "Name").fill("Grace");
    await demo.keyboard.press("Escape");
    await expect(demo.getByText("Hello Grace")).toBeVisible();
  } else {
    await field(demo, "Name").fill("Grace");
    await expect(field(demo, "Name")).toHaveValue("Grace");
  }
});

test("what is folded away unfolds in the page", async ({ demo }) => {
  await expect(demo.getByText("What was folded away")).toBeHidden();
  await button(demo, "More").click();
  await expect(demo.getByText("What was folded away")).toBeVisible();
});

test("turning the phone keeps what is open and typed", async ({
  demo,
  step,
}) => {
  test.skip(
    step !== "narrow",
    "only a phone changes its step when it is turned",
  );
  await button(demo, "New item").click();
  await field(demo, "Item").fill("Lamp");
  await demo.setViewportSize({ width: 844, height: 390 });
  await expect(field(demo, "Item")).toHaveValue("Lamp");
  await demo.setViewportSize({ width: 390, height: 844 });
  await expect(field(demo, "Item")).toHaveValue("Lamp");
});

test("the device decides between light and dark, also while the app is open", async ({
  demo,
}) => {
  const ground = () =>
    demo.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await demo.emulateMedia({ colorScheme: "light" });
  await expect.poll(ground).toBe("rgb(255, 255, 255)");
  await demo.emulateMedia({ colorScheme: "dark" });
  await expect.poll(ground).toBe("rgb(0, 0, 0)");
});

test("a toast leaves the entries of an open menu free", async ({ demo }) => {
  await button(demo, "Groups").click();
  await button(demo, "Group actions").click();
  const entry = demo.getByText("Copy the group");
  await entry.click();
  await expect(entry).toBeHidden();
  const toast = demo.getByText("Group copied");
  await expect(toast).toBeVisible();
  await button(demo, "Group actions").click();
  await restingBox(entry);
  await entry.click({ trial: true, timeout: 1000 });
  await expect(toast).toBeVisible();
});

test("a turned tablet keeps the focus in the field one types in, and gives it to none otherwise", async ({
  demo,
  step,
}) => {
  test.skip(step !== "compact", "only a tablet turns into the wide step");
  const name = field(demo, "Name");
  await demo.setViewportSize({ width: 1194, height: 834 });
  await expect(name).toBeVisible();
  await expect(name).not.toBeFocused();
  await demo.setViewportSize({ width: 834, height: 1194 });
  await button(demo, "Edit").click();
  await name.fill("Grace");
  await demo.setViewportSize({ width: 1194, height: 834 });
  await expect(button(demo, "Edit")).toBeHidden();
  await expect(name).toHaveValue("Grace");
  await expect(name).toBeFocused({ timeout: 1000 });
});

test("the last button of the header can be reached with large text on a small phone", async ({
  demo,
  step,
}) => {
  test.skip(step !== "narrow", "elsewhere the header has room");
  await demo.setViewportSize({ width: 360, height: 740 });
  const settings = button(demo, "Settings");
  await settings.evaluate((last) => last.before(last.cloneNode(true)));
  await expect(settings).toHaveCount(2);
  await expect(settings.last()).toBeInViewport({ ratio: 1 });
  await demo.addStyleTag({ content: "html { font-size: 32px }" });
  const { x, y } = await restingBox(button(demo, "Groups"));
  // As a finger would: `hover` and `scrollIntoView` also move what is clipped.
  await demo.mouse.move(x + 20, y + 20);
  await demo.mouse.wheel(1000, 0);
  await expect(settings.last()).toBeInViewport({ ratio: 1, timeout: 1000 });
  await demo.mouse.wheel(-1000, 0);
  await expect(settings.last()).not.toBeInViewport({ ratio: 1 });
  await settings.first().focus();
  await demo.keyboard.press("Tab");
  await expect(settings.last()).toBeFocused();
  await expect(settings.last()).toBeInViewport({ ratio: 1, timeout: 1000 });
});

test("a long word in the summary leaves the edit button in the window, with large text too", async ({
  demo,
  step,
}) => {
  test.skip(step !== "narrow", "elsewhere the word has room");
  await demo.setViewportSize({ width: 360, height: 740 });
  const edit = button(demo, "Edit");
  await edit.click();
  await field(demo, "Name").fill("Wahrscheinlichkeitsrechnung");
  await demo.keyboard.press("Escape");
  await restingBox(edit);
  await expect(edit).toBeInViewport({ ratio: 1 });
  await demo.addStyleTag({ content: "html { font-size: 32px }" });
  await expect(edit).toBeInViewport({ ratio: 1, timeout: 1000 });
});

test("the button in a toast grows with the text size", async ({ demo }) => {
  await button(demo, "Actions").click();
  await demo.getByText("Delete an item").click();
  const undo = button(demo, "Undo");
  await expect(undo).toHaveCSS("font-size", "12px");
  await demo.addStyleTag({ content: "html { font-size: 32px }" });
  await expect(undo).toHaveCSS("font-size", "24px", { timeout: 1000 });
});

test("the app's name ends before the first button of the header, with large text too", async ({
  demo,
  step,
}) => {
  test.skip(step !== "narrow", "elsewhere the header has room");
  await demo.setViewportSize({ width: 360, height: 740 });
  const overlap = async () => {
    const name = await restingBox(demo.locator("header").getByText("Demo"));
    return name.x + name.width - (await restingBox(button(demo, "Groups"))).x;
  };
  expect(await overlap()).toBeLessThanOrEqual(0);
  await demo.addStyleTag({ content: "html { font-size: 32px }" });
  expect(await overlap()).toBeLessThanOrEqual(0);
});

test("a press while a page moves leaves the focus on the page, one on a page that stands takes it away", async ({
  demo,
  step,
}) => {
  test.skip(step === "wide", "a wide window has no pages");
  const settings = demo.getByRole("region", { name: "Settings" });
  const { width, height } = demo.viewportSize()!;
  const press = () => demo.mouse.click(width / 2, height / 2);
  await button(demo, "Settings").click();
  await expect(settings).toBeFocused();
  await press();
  await expect(demo.locator("html")).not.toHaveAttribute("data-transition");
  await expect(settings).toBeFocused();
  await demo.keyboard.press("Escape");
  await press();
  await expect(settings).toBeHidden();
  await expect(demo.locator("html")).not.toHaveAttribute("data-transition");
  await expect(button(demo, "Settings")).toBeFocused();
  await demo.mouse.click(width / 2, height - 200);
  await expect(button(demo, "Settings")).not.toBeFocused();
});
