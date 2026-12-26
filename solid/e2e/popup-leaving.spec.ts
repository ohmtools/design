import { button, expect, field, test } from "./test";
import {
  entry,
  popup,
  pressBeside,
  pull,
  restingBox,
  select,
} from "./popup-help";

test("every way out of a dialog with Cancel closes it and runs Cancel once", async ({
  open,
  step,
}) => {
  const page = await open("popup-dialogs");
  const dialog = popup(page, "Edit item");
  const ways = [() => pressBeside(page), () => page.keyboard.press("Escape")];
  if (step === "wide") ways.push(() => button(dialog, "Close").click());
  for (const [i, leave] of ways.entries()) {
    await button(page, "Edit item").click();
    await expect(dialog).toBeVisible();
    await leave();
    await expect(dialog).toBeHidden();
    await expect(
      page.getByText(`${i + 1} cancelled, 0 saved, 0 deleted`),
    ).toBeVisible();
  }
});

test("a dialog without Cancel waits for its buttons: nothing else leaves it or offers to", async ({
  open,
  step,
  browserName,
}) => {
  const page = await open("popup-dialogs");
  await button(page, "Terms").click();
  const dialog = popup(page, "Terms");
  const { y } = await restingBox(dialog);
  await pressBeside(page);
  await page.keyboard.press("Escape");
  if (step === "narrow" && browserName === "chromium")
    await pull(page, y + 8, 300);
  await expect(button(dialog, "Close")).toHaveCount(0);
  expect((await restingBox(dialog)).y).toBeCloseTo(y, 0);
  await button(dialog, "Agree").click();
  await expect(dialog).toBeHidden();
});

test("a swipe down leaves a drawer and runs Cancel, a short pull does not", async ({
  open,
  step,
  browserName,
}) => {
  test.skip(
    step !== "narrow" || browserName !== "chromium",
    "needs a phone and real touches",
  );
  const page = await open("popup-dialogs");
  await button(page, "Edit item").tap();
  const dialog = popup(page, "Edit item");
  const { y } = await restingBox(dialog);
  await pull(page, y + 8, 40, { rests: true });
  expect((await restingBox(dialog)).y).toBeCloseTo(y, 0);
  await expect(page.getByText("0 cancelled")).toBeVisible();
  await pull(page, y + 8, 400);
  await expect(dialog).toBeHidden();
  await expect(page.getByText("1 cancelled")).toBeVisible();
});

test("on a page made larger with two fingers one finger moves the picture, not the drawer it lies on", async ({
  open,
  step,
  browserName,
}) => {
  test.skip(
    step !== "narrow" || browserName !== "chromium",
    "needs a phone and real touches",
  );
  const page = await open("popup-dialogs");
  await button(page, "Edit item").tap();
  const dialog = popup(page, "Edit item");
  await restingBox(dialog);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.synthesizePinchGesture", {
    x: 195,
    y: 800,
    scaleFactor: 2,
    relativeSpeed: 800,
  });
  const offset = () => page.evaluate(() => window.visualViewport!.offsetTop);
  const before = await offset();
  expect(before).toBeGreaterThan(300);
  await pull(page, 400, 300);
  await expect.poll(offset).toBeLessThan(before - 100);
  await expect(dialog).toBeVisible();
});

test("what lies under a question stays with what is typed, and a second press on its button counts for nothing", async ({
  open,
}) => {
  const page = await open("popup-dialogs");
  await button(page, "Edit item").click();
  const [dialog, question] = [
    popup(page, "Edit item"),
    popup(page, "Delete the item?"),
  ];
  await field(dialog, "Name").fill("Chair");
  await button(dialog, "Delete item").click();
  await expect(question).toBeVisible();
  await pressBeside(page);
  await expect(question).toBeHidden();
  await expect(field(dialog, "Name")).toHaveValue("Chair");
  await button(dialog, "Delete item").click();
  await restingBox(question);
  await button(question, "Delete").dblclick();
  await expect(question).toBeHidden();
  await expect(field(dialog, "Name")).toHaveValue("Chair");
  await expect(page.getByText("1 cancelled, 0 saved, 1 deleted")).toBeVisible();
});

test("Esc leaves only the popup on top, held down as well as with nothing in focus", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "the rule is the same on every step");
  const page = await open("popup-dialogs");
  const [dialog, question] = [
    popup(page, "Edit item"),
    popup(page, "Delete the item?"),
  ];
  await button(page, "Edit item").click();
  await button(dialog, "Delete item").click();
  await expect(question).toBeVisible();
  for (let i = 0; i < 4; i++) await page.keyboard.down("Escape");
  await expect(question).toBeHidden();
  await page.keyboard.down("Escape");
  await page.keyboard.up("Escape");
  await expect(dialog).toBeVisible();
  await expect(page.getByText("1 cancelled")).toBeVisible();

  await button(dialog, "Explain").click();
  const explanation = popup(page, "Explanation");
  await expect(explanation).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.keyboard.press("Escape");
  await expect(explanation).toBeHidden();
  await expect(dialog).toBeVisible();
});

test("a press beside a list, a menu or a popover in a dialog leaves the dialog open", async ({
  open,
}) => {
  const page = await open("popup-dialogs");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await button(page, "Edit item").click();
  const dialog = popup(page, "Edit item");
  const openers = {
    Size: select(dialog, "Size"),
    More: button(dialog, "More"),
    Colour: button(dialog, "Colour"),
  };
  for (const [name, opener] of Object.entries(openers)) {
    await opener.click();
    await restingBox(popup(page, name));
    await pressBeside(page);
    await expect(popup(page, name)).toBeHidden();
    await expect(dialog).toBeVisible();
  }
  await expect(page.getByText("0 cancelled")).toBeVisible();
});

test("a popover stays under a question opened from it, and the app may keep it open", async ({
  open,
}) => {
  const page = await open("popup-dialogs");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByText("Quick settings are closed")).toBeVisible();
  await button(page, "Quick settings").click();
  await expect(page.getByText("Quick settings are open")).toBeVisible();
  const popover = popup(page, "Quick settings");
  await field(popover, "Nickname").fill("Ada");
  await button(popover, "Reset").click();
  const question = popup(page, "Reset everything?");
  await restingBox(question);
  await pressBeside(page);
  await expect(question).toBeHidden();
  await expect(field(popover, "Nickname")).toHaveValue("Ada");

  await button(popover, "Lock").click();
  await page.keyboard.press("Escape");
  await pressBeside(page);
  await button(popover, "Unlock").click();
  await page.keyboard.press("Escape");
  await expect(popover).toBeHidden();
  await expect(page.getByText("Quick settings are closed")).toBeVisible();
});

test("a popover does not block the page beside it: what is pressed there reacts and closes it", async ({
  open,
  step,
}) => {
  test.skip(step !== "wide", "on phones it is a drawer over everything");
  const page = await open("popup-dialogs");
  await button(page, "Quick settings").click();
  await restingBox(popup(page, "Quick settings"));
  await button(page, "Edit item").click();
  await expect(popup(page, "Edit item")).toBeVisible();
  await expect(popup(page, "Quick settings")).toBeHidden();
});

test("an entry acts once however often it is pressed, a disabled one never", async ({
  open,
}) => {
  const page = await open("popup-lists");
  await button(page, "Actions").click();
  const menu = popup(page, "File actions");
  await restingBox(menu);
  await entry(menu, "Duplicate").click({ force: true });
  await expect(menu).toBeVisible();
  await entry(menu, "Rename").dblclick();
  await expect(menu).toBeHidden();
  await expect(page.getByText("Last: Rename, 1 in all")).toBeVisible();
});

test("a press on the edge of a field beside a list closes the list", async ({
  open,
  step,
  browserName,
}) => {
  test.skip(step === "narrow", "a phone's drawer covers the field");
  test.fail(
    browserName !== "webkit",
    "Chromium and Firefox count a field's padding as its border, and UI SDK takes that for a scrollbar",
  );
  const page = await open("popup-dialogs");
  await button(page, "Edit item").click();
  const dialog = popup(page, "Edit item");
  await restingBox(dialog);
  await select(dialog, "Size").click();
  await restingBox(popup(page, "Size"));
  const { x, y, height } = (await field(dialog, "Name").boundingBox())!;
  await page.mouse.click(x + 5, y + height / 2);
  await expect(popup(page, "Size")).toBeHidden({ timeout: 2000 });
  await expect(dialog).toBeVisible();
});
