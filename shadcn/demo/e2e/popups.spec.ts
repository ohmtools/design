import { button, expect, restingBox, test } from "./demo";

test("a menu's action takes effect at once and its toast undoes it", async ({
  demo,
}) => {
  await button(demo, "Actions").click();
  await demo.getByText("Delete an item").click();
  await expect(demo.getByText("2 items")).toBeVisible();
  await button(demo, "Undo").click();
  await expect(demo.getByText("3 items")).toBeVisible();
});

test("a question asks before what cannot be undone, and leaving it keeps everything", async ({
  demo,
}) => {
  const ask = async () => {
    await button(demo, "Actions").click();
    await demo.getByText("Delete all").click();
    await expect(demo.getByText("Delete all items?")).toBeVisible();
  };
  await ask();
  await demo.keyboard.press("Escape");
  await expect(demo.getByText("Delete all items?")).toBeHidden();
  await expect(demo.getByText("3 items")).toBeVisible();
  await ask();
  await button(demo, "Delete").click();
  await expect(demo.getByText("0 items")).toBeVisible();
});

test("a dialog counts only with its main button, Esc runs Cancel", async ({
  demo,
}) => {
  const dialog = demo.getByRole("dialog", { name: "New item" });
  await button(demo, "New item").click();
  await expect(dialog).toBeVisible();
  await demo.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(demo.getByText("Cancelled")).toBeVisible();
  await expect(demo.getByText("3 items")).toBeVisible();
  await button(demo, "New item").click();
  await button(demo, "Create").click();
  await expect(demo.getByText("4 items")).toBeVisible();
});

test("a popup is a drawer on the bottom edge on phones, at its place elsewhere", async ({
  demo,
  step,
}) => {
  await button(demo, "Details").click();
  const popup = demo.getByRole("dialog", { name: "Details" });
  await expect(popup).toContainText("Room 101");
  const box = await restingBox(popup);
  const { width, height } = demo.viewportSize()!;
  if (step === "narrow") {
    expect(box.width).toBe(width);
    expect(box.y + box.height).toBeGreaterThanOrEqual(height);
  } else {
    expect(box.width).toBeLessThan(width / 2);
    expect(box.y + box.height).toBeLessThan(height);
  }
});

test("closing a popup gives the focus back to its button", async ({ demo }) => {
  const details = button(demo, "Details");
  await details.focus();
  await demo.keyboard.press("Enter");
  await expect(demo.getByText("Room 101")).toBeVisible();
  await demo.keyboard.press("Escape");
  await expect(demo.getByText("Room 101")).toBeHidden();
  await expect(details).toBeFocused();
});

test("a select shows what was picked", async ({ demo }) => {
  await demo.getByText("Medium").click();
  await demo.getByText("Large").click();
  await expect(demo.getByText("Medium").filter({ visible: true })).toHaveCount(
    0,
  );
  await expect(demo.getByText("Large").filter({ visible: true })).toHaveCount(
    1,
  );
});

test("two presses at once on a dialog's button count as one", async ({
  demo,
}) => {
  await button(demo, "New item").click();
  await restingBox(demo.getByRole("dialog", { name: "New item" }));
  await button(demo, "Create").dblclick();
  await expect(demo.getByText("4 items")).toBeVisible({ timeout: 1000 });
});

test("a second press just after a drawer's button does not reach the page under it", async ({
  demo,
  step,
}) => {
  test.skip(step !== "narrow", "elsewhere nothing lies under the button");
  const tab = (await demo.getByRole("tab", { name: "Text" }).boundingBox())!;
  await button(demo, "New item").click();
  await restingBox(demo.getByRole("dialog", { name: "New item" }));
  const create = (await button(demo, "Create").boundingBox())!;
  // Where the button lies over the tab
  const y = (create.y + tab.y + tab.height) / 2;
  expect(y).toBeGreaterThan(create.y);
  const press = () => demo.mouse.click(tab.x + tab.width / 2, y);
  await press();
  await demo.waitForTimeout(200);
  await press();
  await expect(demo.getByText("4 items")).toBeVisible({ timeout: 1000 });
});

test("two presses at once on what opens a popup leave it open", async ({
  demo,
}) => {
  for (const name of ["New item", "Details"]) {
    await button(demo, name).dblclick();
    // Longer than it takes to close again
    await demo.waitForTimeout(700);
    const popup = demo.locator("[data-base-ui-portal] [role=dialog]");
    expect.soft(await popup.count(), name).toBe(1);
    await demo.keyboard.press("Escape");
    await expect(popup).toHaveCount(0);
  }
});

test("a later second press at the same place counts", async ({
  demo,
  step,
}) => {
  const dialog = demo.getByRole("dialog", { name: "New item" });
  for (const items of ["4 items", "5 items"]) {
    await button(demo, "New item").click();
    await restingBox(dialog);
    await button(demo, "Create").click();
    await expect(dialog).toBeHidden();
    await expect(demo.getByText(items)).toBeVisible();
  }
  if (step === "narrow") {
    await demo.getByRole("tab", { name: "Text" }).click();
    await expect(demo.getByText("Paragraph 1", { exact: true })).toBeVisible();
    return;
  }
  const popup = demo.getByRole("dialog", { name: "Details" });
  await button(demo, "Details").click();
  await restingBox(popup);
  await button(demo, "Details").click();
  await expect(popup).toBeHidden();
});

test.describe(() => {
  test.use({ scene: "controls" });

  test("a dialog's buttons are all within reach, however long their names", async ({
    demo,
    step,
  }) => {
    test.fail(step !== "narrow", "the row does not wrap");
    await button(demo, "Long dialog").click();
    const dialog = demo.getByRole("dialog");
    const { x, width } = await restingBox(dialog);
    for (const name of [
      "Änderungen speichern",
      "Weitere Einstellungen",
      "Ohne Speichern schließen",
    ]) {
      const box = (await button(demo, name).boundingBox())!;
      expect.soft(box.x, name).toBeGreaterThanOrEqual(x);
      expect.soft(box.x + box.width, name).toBeLessThanOrEqual(x + width);
    }
  });

  test("a select reports only what somebody picks, not that its item is gone", async ({
    demo,
    step,
  }) => {
    test.fail(step !== "narrow", "Base UI's own reset is passed on");
    await demo.getByRole("combobox", { name: "Room" }).click();
    await demo.getByText("Room c").last().click();
    await expect(demo.getByText("Value: c")).toBeVisible();
    // The button lies close to the item: sooner it is the second half of a double press.
    await demo.waitForTimeout(500);
    await button(demo, "Shorten the list").click();
    await demo.waitForTimeout(300);
    await expect(demo.getByText("Value: c")).toBeVisible({ timeout: 1000 });
  });

  for (const reducedMotion of ["no-preference", "reduce"] as const)
    test(`on a turned phone a popup stays in the window (motion: ${reducedMotion})`, async ({
      demo,
      step,
    }) => {
      test.skip(step !== "narrow", "only a phone is this low when turned");
      test.fail(
        reducedMotion === "reduce",
        "places read just after the turn are still the old ones",
      );
      await demo.emulateMedia({ reducedMotion });
      const trigger = button(demo, "Far down");
      await trigger.click();
      const popup = demo.getByRole("dialog", { name: "Far down" });
      await restingBox(popup);
      await demo.setViewportSize({ width: 844, height: 390 });
      await restingBox(popup);
      await expect(popup).toBeInViewport({ ratio: 1, timeout: 1000 });
      await expect(trigger).toBeInViewport({ ratio: 1, timeout: 1000 });
    });
});
