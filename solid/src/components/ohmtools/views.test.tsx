import { render } from "@solidjs/testing-library";
import { createSignal, For, onSettled } from "solid-js";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { AppShell } from "./app-shell";
import { Views } from "./views";

const NAMES = ["Guide", "Rules", "Result"];

function open() {
  const [view, setView] = createSignal("Guide");
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <Views
        label="Views"
        views={NAMES.map((name) => ({ value: name, label: name }))}
        value={view()}
        onValueChange={setView}
      />
      <For each={[view()]}>
        {(name) => {
          let end!: HTMLParagraphElement;
          onSettled(() => {
            if (name === "Result") end.scrollIntoView();
          });
          return (
            <div>
              <p>{name} from the start</p>
              <div style={{ height: "3000px" }} />
              <p ref={end}>{name} to the end</p>
            </div>
          );
        }}
      </For>
    </AppShell>
  ));
  const main = page.getByRole("main").element();
  main.scrollTop = main.scrollHeight;
  expect(main.scrollTop).toBeGreaterThan(2000);
  return main;
}

const pick = async (name: string) => {
  await userEvent.click(page.getByRole("tab", { name }));
  await expect
    .element(page.getByText(`${name} to the end`))
    .toBeInTheDocument();
};

test("a view that is picked begins at its beginning, however far the one before it is scrolled", async () => {
  const main = open();
  await pick("Rules");
  expect(main.scrollTop).toBe(0);
});

test("a view that goes to a place of its own as it opens stays there", async () => {
  const main = open();
  await pick("Result");
  expect(main.scrollTop).toBeGreaterThan(2000);
});

test("the views may be a list that nobody changes, as the options of a select may", () => {
  const views = [
    { value: "week", label: "Week" },
    { value: "all", label: "General" },
  ] as const;
  render(() => (
    <AppShell locale="en" title="App" brand="App">
      <Views
        label="Views"
        views={views}
        value="week"
        onValueChange={() => {}}
      />
    </AppShell>
  ));
  expect(page.getByRole("tab").elements()).toHaveLength(2);
});

test("the tabs lead to the content, which has the name of the picked one", async () => {
  const main = open();
  for (const name of ["Guide", "Rules"]) {
    await pick(name);
    await expect
      .element(page.getByRole("main", { name }))
      .toHaveTextContent(`${name} from the start${name} to the end`);
    const tab = page.getByRole("tab", { name }).element();
    expect(document.getElementById(tab.getAttribute("aria-controls")!)).toBe(
      main,
    );
  }
});
