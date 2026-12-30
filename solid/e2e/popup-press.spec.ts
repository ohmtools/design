import { expect, restingBox, test } from "./test";
import { entry, popup, select } from "./popup-help";

for (const hold of [100, 300, 600, 1000])
  test(`a press of ${hold} ms opens a list and a menu and picks nothing in them, and the next key opens them again`, async ({
    open,
    step,
  }) => {
    const page = await open("popup-lists");
    // The menu is moved to where a phone's drawer will lie.
    await page.addStyleTag({
      content:
        "main { padding-top: 45vh; } [data-popup] * { transition: none }",
    });
    const country = page.getByRole("button", { name: /^Picked: / });
    for (const [name, opener] of [
      ["Country", country],
      ["Day", select(page, "Day")],
    ] as const) {
      const { x, y, width, height } = (await opener.boundingBox())!;
      const at = [x + width / 2, y + height / 2] as const;
      await page.mouse.move(...at);
      await page.mouse.down();
      await page.waitForTimeout(hold);
      const isUnder = await page.evaluate(
        ([x, y]) => !!document.elementFromPoint(x, y)?.closest("[data-popup]"),
        at,
      );
      if (step === "narrow" && hold >= 600) expect(isUnder).toBe(true);
      await page.mouse.up();
      const list = popup(page, name);
      await page.waitForTimeout(500);
      await expect(list).toBeVisible();
      await expect(opener).toContainText(`${name} 40`);
      await page.keyboard.press("Escape");
      await expect(list).toBeHidden();
      await expect(opener).toBeFocused();
      await page.keyboard.press("Enter");
      await restingBox(list);
      await page.keyboard.press("Escape");
      await expect(list).toBeHidden();
    }
  });

test("a press on the button drawn onto an entry picks that", async ({
  open,
}) => {
  const page = await open("popup-lists");
  for (const [name, opener] of [
    ["Country", page.getByRole("button", { name: /^Picked: / })],
    ["Day", select(page, "Day")],
  ] as const) {
    await opener.hover();
    await page.mouse.down();
    const list = popup(page, name);
    await restingBox(list);
    const { x, y, width, height } = (await entry(
      list,
      `${name} 41`,
    ).boundingBox())!;
    await page.waitForTimeout(250);
    await page.mouse.move(x + width - 40, y + height / 2, { steps: 5 });
    await page.mouse.up();
    await expect(list).toBeHidden();
    await expect(opener).toContainText(`${name} 41`);
  }
});

test.fail(
  "a list opened with a finger begins at the picked entry, as a menu does",
  async ({ open, step }) => {
    test.skip(step === "wide", "needs touch");
    const page = await open("popup-lists");
    for (const [name, opener] of [
      ["Country", page.getByRole("button", { name: /^Picked: / })],
      ["Day", select(page, "Day")],
    ] as const) {
      await opener.tap();
      const list = popup(page, name);
      await restingBox(list);
      await expect(entry(list, `${name} 40`)).toBeInViewport({
        ratio: 1,
        timeout: 1000,
      });
      await page.keyboard.press("Escape");
      await expect(list).toBeHidden();
    }
  },
);

test("a finger held on the button opens the drawer and picks nothing", async ({
  open,
  step,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium" || step === "wide",
    "only Chromium can be told how long a finger stays",
  );
  const page = await open("popup-lists");
  const cdp = await page.context().newCDPSession(page);
  const opener = page.getByRole("button", { name: /^Picked: / });
  for (const hold of [100, 300, 600]) {
    const { x, y, width, height } = (await opener.boundingBox())!;
    const touchPoints = [{ x: x + width / 2, y: y + height / 2 }];
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints,
    });
    await page.waitForTimeout(hold);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await page.waitForTimeout(700);
    await expect(opener).toContainText("Country 40");
    await page.keyboard.press("Escape");
    await expect(popup(page, "Country")).toBeHidden();
  }
});
