import { expect, test } from "./test";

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
