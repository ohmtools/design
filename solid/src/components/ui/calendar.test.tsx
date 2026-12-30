import { captureArtifact } from "../../../test/capture";
import { render, screen } from "@solidjs/testing-library";
import { createSignal, flush, For } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { type Locale, WORDS } from "~/lib/ohmtools/words";
import { WordsContext } from "~/lib/ohmtools/words-context";
import { Calendar } from "./calendar";
import { PopupPopover } from "~/components/ohmtools/popup-popover";
import { OWN_SCOPES } from "../../../test/own-scopes";
import { renderInApp } from "../../../test/render-in-app";

const day = (name: string) => screen.getByRole("gridcell", { name });

test("several days are picked and given back in their order", async () => {
  const [days, setDays] = createSignal(["2026-12-24"]);
  renderInApp(() => (
    <Calendar mode="multiple" value={days()} onValueChange={setDays} />
  ));
  const picked = () =>
    screen
      .getAllByRole("gridcell", { selected: true })
      .map((day) => day.textContent);
  expect(picked()).toEqual(["24"]);
  await userEvent.click(day("Thursday, December 10, 2026"));
  expect(picked()).toEqual(["10", "24"]);
  await userEvent.click(day("Thursday, December 24, 2026"));
  expect(picked()).toEqual(["10"]);
});

test("a day the app sets is shown with its month, else the month one turned to stays", async () => {
  type Plan = { day: string | null };
  const [plan, setPlan] = createSignal<Plan>({ day: "2026-12-24" });
  const set = (day: string | null) => flush(() => void setPlan({ day }));
  renderInApp(() => (
    <Calendar value={plan().day} onValueChange={set} defaultMonth="2026-11" />
  ));
  const month = () => screen.getByRole("grid").getAttribute("aria-label");
  const turn = () =>
    userEvent.click(screen.getByRole("button", { name: "Next month" }));
  expect(month()).toBe("November 2026");
  await turn();
  await userEvent.click(day("Friday, January 1, 2027"));
  expect(month()).toBe("January 2027");
  await turn();
  set("2027-01-01");
  expect(month()).toBe("February 2027");
  set("2026-12-10");
  expect(month()).toBe("December 2026");
  expect(day("Thursday, December 10, 2026").ariaSelected).toBe("true");
  await turn();
  set(null);
  expect(month()).toBe("January 2027");
});

test("weekdays and week numbers stand over their column in a popup, whose text begins at the left", () => {
  renderInApp(() => (
    <div class="text-left">
      <Calendar value={null} onValueChange={() => {}} defaultMonth="2026-12" />
    </div>
  ));
  const heads = [...document.querySelectorAll("th")];
  expect(heads.length).toBeGreaterThan(7);
  expect(
    new Set(heads.map((head) => getComputedStyle(head).textAlign)),
  ).toEqual(new Set(["center"]));
});

test("a finger hits the buttons for the months: they are as high as wide", () => {
  renderInApp(() => <Calendar value="2026-12-24" onValueChange={() => {}} />);
  for (const name of ["Previous month", "Next month"]) {
    const { width, height } = screen
      .getByRole("button", { name })
      .getBoundingClientRect();
    expect([width, height]).toEqual([32, 32]);
  }
});

test("the whole week and both buttons are there with a larger font too, and no column is narrower than high where there is room", () => {
  onTestFinished(() => {
    document.documentElement.style.removeProperty("font-size");
  });
  renderInApp(() => (
    <For each={[320, 900]}>
      {(width) => (
        <div data-testid={width} style={{ width: `${width}px` }}>
          <div class="flex flex-col overflow-auto">
            <Calendar
              class="p-0"
              value={null}
              onValueChange={() => {}}
              defaultMonth="2026-12"
            />
          </div>
        </div>
      )}
    </For>
  ));
  for (const size of [16, 24, 32]) {
    document.documentElement.style.fontSize = `${size}px`;
    const scroller = screen.getByTestId("320").firstElementChild!;
    expect(scroller.scrollWidth, `${size}px`).toBe(scroller.clientWidth);
    const { right } = scroller.getBoundingClientRect();
    for (const one of scroller.querySelectorAll("button, td, th"))
      expect(one.getBoundingClientRect().right).toBeLessThanOrEqual(
        right + 0.5,
      );
    const roomy = screen.getByTestId("900").querySelector("table")!;
    expect(roomy.offsetWidth, `${size}px`).toBeGreaterThanOrEqual(8 * 2 * size);
  }
});

test("an app marks a week by its days, and the mark stays under the pointer", async () => {
  const [marked, setMarked] = createSignal("2026-12-07");
  const pressed: string[] = [];
  renderInApp(() => (
    <Calendar
      value={null}
      onValueChange={(day) => pressed.push(day)}
      defaultMonth="2026-12"
      dayClass={(day) =>
        day === marked() ? "bg-red text-red-foreground" : undefined
      }
    />
  ));
  const ground = (name: string) => getComputedStyle(day(name)).backgroundColor;
  const red = ground("Monday, December 7, 2026");
  await userEvent.hover(day("Monday, December 7, 2026"));
  expect(ground("Monday, December 7, 2026")).toBe(red);
  flush(() => void setMarked("2026-12-08"));
  expect(ground("Tuesday, December 8, 2026")).toBe(red);

  await userEvent.click(day("Wednesday, December 9, 2026"));
  expect(pressed).toEqual(["2026-12-09"]);
  expect(screen.queryByRole("gridcell", { selected: true })).toBeNull();
});

test("its names are in the app's language", async () => {
  const [locale, setLocale] = createSignal<Locale>("en");
  render(() => (
    <WordsContext value={() => WORDS[locale()]}>
      <Calendar value="2027-01-01" onValueChange={() => {}} />
    </WordsContext>
  ));
  await expect
    .element(page.getByRole("rowheader", { name: "Week 53" }))
    .toBeVisible();
  await userEvent.click(page.getByRole("button", { name: "Next month" }));
  await expect.element(page.getByText("February 2027")).toBeVisible();
  flush(() => void setLocale("de"));
  await userEvent.click(page.getByRole("button", { name: "Vorheriger Monat" }));
  await expect.element(page.getByText("Januar 2027")).toBeVisible();
  await expect
    .element(page.getByRole("rowheader", { name: "Woche 53" }))
    .toBeVisible();
  await expect
    .element(page.getByRole("columnheader", { name: "Montag" }))
    .toHaveTextContent("Mo");
});

test("the arrow keys go on into the next month, paging leaves the focus on its button", async () => {
  renderInApp(() => <Calendar value="2026-12-31" onValueChange={() => {}} />);
  day("Thursday, December 31, 2026").focus();
  await userEvent.keyboard("{ArrowRight}{ArrowDown}");
  await expect
    .element(page.getByRole("gridcell", { name: "Friday, January 8, 2027" }))
    .toHaveFocus();
  const next = page.getByRole("button", { name: "Next month" });
  await userEvent.click(next);
  await expect.element(page.getByText("February 2027")).toBeVisible();
  await expect.element(next).toHaveFocus();
});

// UI SDK looks a moment after a day is there whether it can take the focus.
test("a month turned at once is silent, too", async () => {
  renderInApp(() => <Calendar value="2026-12-31" onValueChange={() => {}} />);
  screen.getByRole("button", { name: "Next month" }).click();
  flush();
  expect(day("Thursday, December 31, 2026")).not.toHaveAttribute("tabindex");
  await new Promise((resolve) => setTimeout(resolve, 50));
});

test("the arrow keys go over the end of a month within a week, there and back", async () => {
  renderInApp(() => <Calendar value="2026-12-31" onValueChange={() => {}} />);
  day("Thursday, December 31, 2026").focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect
    .element(page.getByRole("gridcell", { name: "Friday, January 1, 2027" }))
    .toHaveFocus();
  await expect.element(page.getByText("January 2027")).toBeVisible();
  await userEvent.keyboard("{ArrowLeft}");
  await expect
    .element(
      page.getByRole("gridcell", { name: "Thursday, December 31, 2026" }),
    )
    .toHaveFocus();
  await expect.element(page.getByText("December 2026")).toBeVisible();
});

test("paging back is silent, and a week that both months show is one row", async () => {
  renderInApp(() => <Calendar value="2026-12-10" onValueChange={() => {}} />);
  const back = page.getByRole("button", { name: "Previous month" });
  for (const month of ["November", "October", "September", "August"]) {
    await userEvent.click(back);
    await expect.element(page.getByText(`${month} 2026`)).toBeVisible();
  }
  const weeks = screen
    .getAllByRole("rowheader")
    .map((week) => week.textContent);
  expect(weeks).toEqual(["31", "32", "33", "34", "35", "36"]);
  expect(screen.getAllByRole("row").at(1)).toHaveTextContent("31272829303112");
});

test("a pick makes nothing anew", async () => {
  const [picked, setPicked] = createSignal("2026-12-10");
  renderInApp(() => <Calendar value={picked()} onValueChange={setPicked} />);
  const { artifact } = await captureArtifact(
    () => day("Thursday, December 17, 2026").click(),
    {
      scenario: "calendar-pick",
    },
  );
  expect(day("Thursday, December 17, 2026").ariaSelected).toBe("true");
  expect(artifact).toHaveNoDiagnostics();
  expect(artifact).toStayWithinRerunBudget(0, { scope: OWN_SCOPES });
});

test("a day of the month stays on one line in a narrow phone's drawer with a larger font", async () => {
  onTestFinished(() => {
    document.documentElement.style.removeProperty("font-size");
  });
  document.documentElement.style.fontSize = "32px";
  await page.viewport(360, 800);
  renderInApp(() => (
    <PopupPopover title="Week" open onOpenChange={() => {}} anchor={undefined}>
      <Calendar
        class="p-0"
        value={null}
        onValueChange={() => {}}
        defaultMonth="2026-12"
      />
    </PopupPopover>
  ));
  await expect.element(page.getByRole("dialog")).toBeVisible();
  const broken = screen.getAllByRole("gridcell").filter((one) => {
    const text = document.createRange();
    text.selectNodeContents(one);
    const lines = [...text.getClientRects()].map(({ top }) => Math.round(top));
    return new Set(lines).size > 1;
  });
  expect(broken.map((one) => one.textContent)).toEqual([]);
});

test("with a larger font neither days nor their names run into one another where there is little room", async () => {
  onTestFinished(() => {
    document.documentElement.style.removeProperty("font-size");
  });
  document.documentElement.style.fontSize = "32px";
  await page.viewport(360, 800);
  renderInApp(() => (
    <div style={{ width: "296px" }}>
      <Calendar value={null} onValueChange={() => {}} defaultMonth="2026-12" />
    </div>
  ));
  const cells = [...screen.getByRole("grid").querySelectorAll("th, td")];
  const tooWide = cells.filter((one) => {
    const text = document.createRange();
    text.selectNodeContents(one);
    return (
      text.getBoundingClientRect().width > one.getBoundingClientRect().width
    );
  });
  expect(cells.length).toBeGreaterThan(40);
  expect(tooWide.map((one) => one.textContent)).toEqual([]);
});

test("today moves on with the app's clock while the calendar is open", () => {
  const [today, setToday] = createSignal("2026-10-21");
  renderInApp(() => (
    <Calendar value="2026-10-05" onValueChange={() => {}} today={today()} />
  ));
  const shown = () =>
    document.querySelector("[aria-current=date]")?.textContent;
  expect(shown()).toBe("21");
  flush(() => void setToday("2026-10-22"));
  expect(shown()).toBe("22");
});

test("the picked days may be a list that nobody changes", () => {
  const days: readonly string[] = ["2026-12-10", "2026-12-11"];
  renderInApp(() => (
    <Calendar mode="multiple" value={days} onValueChange={() => {}} />
  ));
  expect(document.querySelectorAll("[aria-selected=true]")).toHaveLength(2);
});
