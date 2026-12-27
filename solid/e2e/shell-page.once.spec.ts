import { button, expect, test, toast } from "./test";

test("the browser's own bars have the colour of the ground, in both modes", async ({
  open,
  page,
}) => {
  await open("shell");
  const colours = () =>
    page.evaluate(() => {
      const wanted = [
        ...document.querySelectorAll<HTMLMetaElement>("meta[name=theme-color]"),
      ].find(({ media }) => !media || matchMedia(media).matches);
      const probe = document.createElement("i");
      probe.style.color = wanted?.content ?? "";
      return [
        probe.style.color,
        getComputedStyle(document.body).backgroundColor,
      ];
    });
  for (const [colorScheme, ground] of [
    ["light", "rgb(255, 255, 255)"],
    ["dark", "rgb(0, 0, 0)"],
  ] as const) {
    await page.emulateMedia({ colorScheme });
    await expect.poll(colours).toEqual([ground, ground]);
  }
});

test("a finger cannot pull the page itself, iOS would take a swipe to the side for that pull", async ({
  open,
}) => {
  const page = await open("shell-steps");
  const pull = await page.evaluate(() =>
    [document.documentElement, document.body].map(
      (one) => getComputedStyle(one).overscrollBehavior,
    ),
  );
  expect(pull).toEqual(["none", "none"]);
});

test("the link to the source code names itself and leaves the app open", async ({
  open,
}) => {
  const page = await open("shell");
  const link = page.getByRole("link", { name: "Source code" });
  await expect(link).toHaveAttribute(
    "href",
    "https://github.com/ohmtools/design",
  );
  await expect(link).toHaveAttribute("target", "_blank");
});

test("a printed page holds no sheet, no popup and no toast, only what they lie on", async ({
  open,
  page,
}) => {
  const paper = { width: 718, height: 1020 };
  await open("panels");
  await button(page, "Notes").click();
  const notes = page.getByRole("textbox").first();
  await expect(notes).toBeVisible();
  await page.setViewportSize(paper);
  await expect(page.locator("[data-cover=sheet]")).toBeVisible();
  const lying = page.locator("[data-surface]");
  await expect(lying).toHaveCount(2);
  await page.emulateMedia({ media: "print" });
  for (const one of await lying.all()) await expect(one).toBeHidden();
  await expect(page.getByText("Count: 0")).toBeVisible();
  await page.emulateMedia({ media: "screen" });
  await expect(page.locator("[data-cover=sheet]")).toBeVisible();

  await open("popup-dialogs");
  await button(page, "Edit item").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(dialog).toBeHidden();
  await page.emulateMedia({ media: "screen" });

  await open("shell");
  await button(page, "Fail").click();
  await expect(toast(page, "Failed 1 times")).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(toast(page, "Failed 1 times")).toBeHidden();
});

test("on paper too narrow for a sheet, too, a sidebar left open does not cover the page", async ({
  open,
  page,
}) => {
  await open("panels");
  await button(page, "Notes").click();
  const notes = page.getByRole("textbox").first();
  await expect(notes).toBeVisible();
  // What the browser does as it prints on A5
  await page.emulateMedia({ media: "print" });
  await page.setViewportSize({ width: 484, height: 720 });
  await expect(page.getByText("Count: 0")).toBeVisible();
  await expect(notes).toBeHidden();
});

test("on paper, narrower than the window, nothing of the views is cut off", async ({
  open,
  page,
}) => {
  await open("shell-crowded");
  const last = page.getByRole("tab", { name: "Field-effect transistor" });
  await expect(last).toBeInViewport({ ratio: 1 });
  await page.emulateMedia({ media: "print" });
  const cutOff = await last.evaluate((last) => {
    dispatchEvent(new Event("beforeprint"));
    // As a browser prints: laid out anew at once, before a ResizeObserver or a frame
    document.documentElement.style.width = "924px";
    let scroller: Element = last;
    while (getComputedStyle(scroller).overflowX !== "auto")
      scroller = scroller.parentElement!;
    return scroller.scrollWidth - scroller.clientWidth;
  });
  expect(cutOff).toBeLessThanOrEqual(0);
});

test("two sidebars that are open are both open again once the page is printed", async ({
  open,
  page,
}) => {
  await page.setViewportSize({ width: 1680, height: 900 });
  await open("panels");
  const both = [button(page, "Groups"), button(page, "Notes")];
  for (const one of both) {
    await one.click();
    await expect(one).toHaveAttribute("aria-pressed", "true");
  }
  await page.pdf({ format: "A4" });
  await page.evaluate(() => new Promise(requestAnimationFrame));
  for (const one of both)
    await expect(one).toHaveAttribute("aria-pressed", "true");
});

test("what is typed in an editor in the page can be gone on with once it is printed", async ({
  open,
  page,
}) => {
  await open("panels-editor");
  const formula = page.getByRole("textbox", { name: "Formula" });
  await formula.fill("sin(t)");
  await page.pdf({ format: "A4" });
  await page.evaluate(() => new Promise(requestAnimationFrame));
  await expect(formula).toBeFocused();
  await expect(formula).toHaveValue("sin(t)");
});
