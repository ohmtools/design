import type { Page } from "@playwright/test";
import { button, expect, field, restingBox, test, toast } from "./test";

/** The toast's own box: the outermost one around its text that has a border */
async function toastBox(page: Page, text: string) {
  const title = toast(page, text);
  await restingBox(title);
  return title.evaluate((element) => {
    let box = element;
    while (parseFloat(getComputedStyle(box).borderTopWidth) === 0)
      box = box.parentElement!;
    const { left, right, top, bottom } = box.getBoundingClientRect();
    return { left, right, top, bottom };
  });
}

test("a toast is in the corner at the bottom right, on phones as wide as the screen above the bar", async ({
  open,
  step,
}) => {
  const page = await open("shell");
  await button(page, "Copy link").click();
  const box = await toastBox(page, "Link copied");
  const { width, height } = page.viewportSize()!;
  if (step === "narrow") {
    const comment = await restingBox(field(page, "Comment"));
    const tabs = await restingBox(page.getByRole("tablist"));
    expect(box.left).toBeLessThanOrEqual(16);
    expect(width - box.right).toBeLessThanOrEqual(16);
    expect(box.bottom).toBeLessThan(tabs.y);
    expect(box.bottom).toBeGreaterThan(comment.y - 16);
  } else {
    expect(box.left).toBeGreaterThan(width / 2);
    expect(width - box.right).toBeLessThanOrEqual(24);
    expect(height - box.bottom).toBeLessThanOrEqual(24);
  }
});

test("on a page over the bar a toast stands on that page's own bar, not above the covered one", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "only phones have pages over the bar");
  const page = await open("shell");
  await button(page, "Long form").click();
  await button(page, "Check entry").click();
  const box = await toastBox(page, "Entry checked");
  const check = await restingBox(button(page, "Check entry"));
  expect(box.bottom).toBeLessThan(check.y);
  expect(check.y - box.bottom).toBeLessThan(48);
  await page.goBack();
  const tabs = page.getByRole("tablist", { name: "Period" });
  await expect(tabs).toBeVisible();
  await expect
    .poll(async () => (await toastBox(page, "Entry checked")).bottom)
    .toBeLessThan((await tabs.boundingBox())!.y);
});

test("a toast stands above a phone's drawer, and the buttons of both can be pressed", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "elsewhere no popup is at the edge");
  const page = await open("shell");
  await page.setViewportSize({ width: 320, height: 568 });
  await button(page, "New entry").click();
  await button(page, "Check entry").click();
  await toastBox(page, "Entry checked");
  for (const name of ["Check entry", "Understood", "Close"]) {
    const box = await restingBox(button(page, name));
    const hit = await button(page, name).evaluate(
      (one, [x, y]) => one.contains(document.elementFromPoint(x!, y!)),
      [box.x + box.width / 2, box.y + box.height / 2],
    );
    expect.soft(hit, name).toBe(true);
  }
  expect((await toastBox(page, "Entry checked")).top).toBeGreaterThanOrEqual(0);
});

test("a drawer that opens under a toast pushes it up, and its buttons can be pressed", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "elsewhere no popup is at the edge");
  const page = await open("shell");
  await button(page, "Look for updates").click();
  await toastBox(page, "New version");
  await button(page, "New entry").click();
  const check = await restingBox(button(page, "Check entry"));
  await expect
    .poll(async () => (await toastBox(page, "New version")).bottom)
    .toBeLessThan(check.y);
});

test("a toast raised in a dialog lies over it, and pressing its button leaves the dialog open", async ({
  open,
}) => {
  const page = await open("shell");
  await button(page, "New entry").click();
  await field(page, "Room").fill("101");
  await button(page, "Check entry").click();
  await toastBox(page, "Entry checked");
  await button(page, "Understood").click();
  await expect(toast(page, "Entry checked")).toBeHidden();
  await expect(field(page, "Room")).toHaveValue("101");
});

const RAISED = [
  ["Fail", "Failed 1 times"],
  ["Look for updates", "New version"],
  ["Copy link", "Link copied"],
] as const;

for (const [count, width, height, text] of [
  [3, 360, 740, 100],
  [3, 360, 740, 200],
  [3, 844, 390, 100],
  [3, 844, 390, 200],
  [2, 844, 240, 200],
] as const)
  test(`of ${count} toasts at once each can be read and pressed on ${width} × ${height} with text at ${text} %`, async ({
    open,
    step,
  }) => {
    test.skip(step !== "narrow", "larger screens have room");
    const page = await open("shell");
    await page.setViewportSize({ width, height });
    const raised = RAISED.slice(0, count);
    await page.addStyleTag({ content: `html { font-size: ${text}% }` });
    // A toast may lie over the next opener.
    for (const [opener] of raised)
      await button(page, opener).dispatchEvent("click");
    const toasts = page
      .getByRole("region", { name: "Notifications" })
      .getByRole("listitem");
    const unread = new Set<string>(raised.map(([, title]) => title));
    if (text === 100) {
      for (const one of unread) await toastBox(page, one);
      await expect(toasts).toHaveCount(count);
    }
    while (unread.size) {
      await expect.poll(() => outOfReach(page)).toEqual([]);
      const texts = await toasts.allInnerTexts();
      for (const one of unread)
        if (texts.some((all) => all.includes(one))) unread.delete(one);
      if (!unread.size) break;
      const close = page.getByRole("button", { name: /^Close/ }).first();
      await ((await close.isVisible())
        ? close.click()
        : expect(toast(page, "Link copied")).toBeHidden({ timeout: 10_000 }));
    }
  });

test("the toasts that are there make room as the screen becomes less high", async ({
  open,
  step,
}) => {
  test.skip(step !== "narrow", "larger screens have room");
  const page = await open("shell");
  await page.setViewportSize({ width: 360, height: 740 });
  for (const [opener] of RAISED)
    await button(page, opener).dispatchEvent("click");
  for (const [, title] of RAISED) await toastBox(page, title);
  await page.setViewportSize({ width: 360, height: 240 });
  await expect.poll(() => outOfReach(page)).toEqual([]);
});

/** What of the toasts is off the screen, on the bar, on another toast or under something */
const outOfReach = (page: Page) =>
  page.evaluate(() => {
    const bar = document
      .querySelector("[role=tablist]")!
      .getBoundingClientRect();
    const floor = bar.top > innerHeight / 2 ? bar.top : innerHeight;
    const toasts = [
      ...document.querySelectorAll("[data-slot=toast-region] li"),
    ];
    if (!toasts.length) return ["no toast"];
    return toasts.flatMap((one) => {
      const { left, right, top, bottom } = one.getBoundingClientRect();
      const covered = [one, ...one.querySelectorAll("div, button")].filter(
        (part) => {
          const box = part.getBoundingClientRect();
          const hit = document.elementFromPoint(
            box.left + box.width / 2,
            box.top + box.height / 2,
          );
          return !one.contains(hit);
        },
      );
      return left < 0 || right > innerWidth || top < 0 || bottom > floor
        ? [`outside: ${one.textContent}`]
        : covered.map((part) => `covered: ${part.textContent}`);
    });
  });

test("a toast goes by itself, but not while the pointer is on it", async ({
  page,
  open,
  step,
}) => {
  test.skip(step !== "wide", "only a mouse rests on something");
  await page.clock.install({ time: 0 });
  await open("shell");
  await page.clock.pauseAt(60_000);
  const message = toast(page, "Gone soon");
  await button(page, "Short message").click();
  await page.clock.runFor(500);
  await message.hover();
  await page.clock.runFor(2000);
  await expect(message).toBeVisible();
  await page.mouse.move(400, 400);
  await page.clock.runFor(2000);
  await expect(message).toBeHidden();
});

test("a toast without a button to close it can be swiped away, down as well as to the right", async ({
  open,
  step,
}) => {
  test.skip(step === "compact", "the same place as on wide screens");
  const page = await open("shell");
  for (const [right, down] of [
    [150, 0],
    [0, 60],
  ] as const) {
    await button(page, "Fail").click();
    const failure = toast(page, /^Failed/);
    await restingBox(failure);
    const { left, top } = await toastBox(page, await failure.innerText());
    await page.mouse.move(left + 6, top + 6);
    await page.mouse.down();
    await page.mouse.move(left + 6 + right, top + 6 + down, { steps: 10 });
    await page.mouse.up();
    await expect(failure).toBeHidden();
  }
});

test("a toast's button works with the keyboard, which goes on where it was", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "keyboards belong to large screens");
  const page = await open("shell");
  const opener = button(page, "Look for updates");
  await opener.focus();
  await page.keyboard.press("Enter");
  await expect(toast(page, "New version")).toBeVisible();
  const reload = button(page, "Reload");
  const reached = () =>
    reload.evaluate((element) => element === document.activeElement);
  for (let tabs = 0; tabs < 20 && !(await reached()); tabs++)
    await page.keyboard.press("Tab");
  await expect(reload).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Update done")).toBeVisible();
  await expect(reload).toBeHidden();
  await expect
    .poll(() => page.evaluate(() => document.activeElement === document.body))
    .toBe(false);
});

test("over a dialog, where Tab goes round, F6 leads to a toast and back, and a screen reader hears so with the toast", async ({
  open,
  step,
}) => {
  const page = await open("shell");
  await button(page, "New entry").click();
  await button(page, "Check entry").click();
  const heard = page
    .locator("[data-ui-sdk-announcer]")
    .filter({ hasText: "Entry checked" });
  await expect(heard).toContainText(step === "wide" ? "F6" : "Entry checked");
  if (step === "narrow")
    await expect(heard, "a phone has no F6").not.toContainText("F6");
  if (step !== "wide") return;
  const check = button(page, "Check entry");
  await check.focus();
  await page.keyboard.press("F6");
  await page.keyboard.press("Tab");
  await expect(button(page, "Understood")).toBeFocused();
  await page.keyboard.press("F6");
  await expect(check).toBeFocused();
  await page.keyboard.press("F6");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(toast(page, "Entry checked")).toBeHidden();
  await expect(check).toBeFocused();
});
