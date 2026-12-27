import type { Locator } from "@playwright/test";
import { button, expect, field, test } from "./test";
import {
  openKit,
  GROUNDS,
  ground,
  checkbox,
  type Colour,
  colours,
  contrast,
} from "./look-kit-help";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const difference = (a: Colour, b: Colour) =>
  Math.max(...a.map((part, i) => Math.abs(part - b[i]!)));

test("what is disabled is dimmed with its own label alone, and does nothing", async ({
  open,
}) => {
  const page = await openKit(open);
  const kit = ground(page, "On the page");
  const opacity = (one: Locator) =>
    one.evaluate((element) => {
      let all = 1;
      for (let one: Element | null = element; one; one = one.parentElement)
        all *= Number(getComputedStyle(one).opacity);
      return all;
    });
  const dimmed = [
    button(kit, "Locked"),
    field(kit, "Semester"),
    checkbox(kit, "Exam"),
    kit.getByText("Exam", { exact: true }),
  ];
  for (const one of dimmed) expect(await opacity(one)).toBeLessThan(0.7);
  expect(await opacity(kit.getByText("Not yet announced"))).toBe(1);

  await button(kit, "Locked").click({ force: true });
  await kit.getByText("Exam", { exact: true }).click({ force: true });
  await expect(checkbox(kit, "Exam")).not.toBeChecked();
  await button(kit, "Save").click();
  await expect(kit.getByRole("status")).toHaveText("Saved: 1");
});

test("a button's text keeps its contrast under the pointer, on the page and on the glass", async ({
  open,
}) => {
  const page = await openKit(open);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const name of GROUNDS)
      for (const text of [
        "Save",
        "Example",
        "Later",
        "Cancel",
        "Delete",
        "Help",
      ]) {
        const one = button(ground(page, name), text);
        const rest = await colours(one);
        await one.hover();
        const { ground: behind, text: ink } = await colours(one);
        const at = `${text}, ${name}, ${colorScheme}`;
        expect.soft(contrast(ink, behind), at).toBeGreaterThanOrEqual(4.5);
        if (text !== "Help")
          expect.soft(behind, `${at} reacts`).not.toEqual(rest.ground);
        await page.mouse.move(0, 0);
      }
  }
});

test("an empty checkbox is seen on every ground, its outline is all there is of it", async ({
  open,
}) => {
  const page = await openKit(open);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const name of GROUNDS) {
      const { border, behind } = await colours(
        checkbox(ground(page, name), "Only on demand"),
      );
      expect
        .soft(contrast(border, behind), `${name}, ${colorScheme}`)
        .toBeGreaterThanOrEqual(3);
    }
  }
});

test("what is switched on looks different from what the pointer is on", async ({
  open,
}) => {
  const page = await openKit(open);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const name of GROUNDS) {
      const kit = ground(page, name);
      for (const [on, off] of [
        ["Lecture", "Exercise"],
        ["Notes", "Edit"],
      ] as const) {
        const at = `${on}, ${name}, ${colorScheme}`;
        await expect(button(kit, on)).toHaveAttribute("aria-pressed", "true");
        const rest = await colours(button(kit, off));
        await button(kit, off).hover();
        const hovered = await colours(button(kit, off));
        await button(kit, on).hover();
        const pressed = await colours(button(kit, on));
        expect
          .soft(difference(pressed.ground, hovered.ground), at)
          .toBeGreaterThan(3);
        expect
          .soft(difference(pressed.ground, rest.ground), at)
          .toBeGreaterThan(10);
      }
    }
  }
});

test("a field with a mistake is red and says what is wrong with it", async ({
  open,
}) => {
  const page = await openKit(open);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const name of GROUNDS) {
      const kit = ground(page, name);
      const address = field(kit, "Address");
      await expect(address).toHaveAccessibleDescription(
        "That is not a web address.",
      );
      const isRed = ([r, g, b]: Colour) => r - Math.max(g, b) > 40;
      const at = `${name}, ${colorScheme}`;
      expect.soft(isRed((await colours(address)).border), at).toBe(true);
      const message = kit.getByText("That is not a web address.");
      expect.soft(isRed((await colours(message)).text), at).toBe(true);
      expect
        .soft(isRed((await colours(field(kit, "Name"))).border), at)
        .toBe(false);
    }
  }
});

test("a field that is wrong shows, too, that it has the focus", async ({
  open,
}) => {
  const page = await openKit(open);
  const kit = ground(page, "page");
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const name of ["Name", "Address"]) {
      const one = field(kit, name);
      const look = () =>
        one.evaluate((element) => {
          const { borderColor, boxShadow } = getComputedStyle(element);
          return `${borderColor} ${boxShadow}`;
        });
      await one.blur();
      const before = await look();
      await one.focus();
      await expect.poll(look, `${name}, ${colorScheme}`).not.toBe(before);
    }
  }
});

test("who asks for more contrast sees the edge of what has the focus on every ground", async ({
  open,
}) => {
  const page = await openKit(open);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, contrast: "more" });
    for (const name of GROUNDS) {
      const one = field(ground(page, name), "Name");
      await one.focus();
      const { border, behind } = await colours(one);
      expect
        .soft(contrast(border, behind), `${name}, ${colorScheme}`)
        .toBeGreaterThanOrEqual(3);
    }
  }
});
