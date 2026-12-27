import { captureArtifact } from "../../../test/capture";
import { render, screen } from "@solidjs/testing-library";
import { createSignal, flush, For } from "solid-js";
import { expect, test } from "vitest";
import { Tabs, TabsList, TabsTrigger } from "./tabs";
import { ToggleGroup, ToggleGroupItem } from "./toggle-group";
import { OWN_SCOPES } from "../../../test/own-scopes";

function show(...first: string[]) {
  const [labels, setLabels] = createSignal(first);
  const [picked, setPicked] = createSignal("0");
  render(() => (
    <Tabs value={picked()} onValueChange={setPicked}>
      <TabsList aria-label="Scale">
        <For each={labels()} keyed={false}>
          {(label, index) => (
            <TabsTrigger value={String(index)}>{label()}</TabsTrigger>
          )}
        </For>
      </TabsList>
    </Tabs>
  ));
  const list = screen.getByRole("tablist", { name: "Scale" });
  return {
    setLabels: (...labels: string[]) => flush(() => void setLabels(labels)),
    pick: (index: number) => {
      screen.getAllByRole("tab")[index]!.click();
      flush();
    },
    tab: (index: number) =>
      screen.getAllByRole("tab")[index]!.getBoundingClientRect(),
    /** Where the one visible mark is seen */
    mark: () => {
      const marks = [...list.querySelectorAll("[aria-hidden]")].filter(
        (mark) => getComputedStyle(mark).backgroundColor !== "rgba(0, 0, 0, 0)",
      );
      expect(marks).toHaveLength(1);
      return marks[0]!.getBoundingClientRect();
    },
    glides: () =>
      list
        .getAnimations({ subtree: true })
        .filter(
          ({ effect }) => (effect as KeyframeEffect).target?.role !== "tab",
        ),
  };
}

test("the mark starts where it was seen last, also in the middle of a glide", () => {
  const tabs = show("Linear", "Logarithmic", "Root");
  expect(tabs.glides()).toEqual([]);
  expect(tabs.mark()).toEqual(tabs.tab(0));

  tabs.pick(1);
  expect(tabs.mark().x).toBeCloseTo(tabs.tab(0).x);
  expect(tabs.mark().width).toBeCloseTo(tabs.tab(0).width);
  const [glide] = tabs.glides();
  glide!.pause();
  glide!.currentTime = 200;
  const seen = tabs.mark();
  expect(seen.x).toBeGreaterThan(tabs.tab(0).x + 1);

  tabs.pick(0);
  expect(tabs.mark().x).toBeCloseTo(seen.x);
  expect(tabs.mark().width).toBeCloseTo(seen.width);
  for (const glide of tabs.glides()) glide.finish();
  expect(tabs.mark()).toEqual(tabs.tab(0));
});

test("as labels change, come and go the mark is on its tab at once", () => {
  const tabs = show("Linear", "Logarithmic", "Root");
  tabs.pick(1);
  for (const glide of tabs.glides()) glide.finish();
  tabs.setLabels("A far longer label", "Logarithmisch", "Root");
  expect(tabs.glides()).toEqual([]);
  expect(tabs.mark()).toEqual(tabs.tab(1));
  tabs.setLabels("A", "B", "C", "D");
  expect(tabs.glides()).toEqual([]);
  expect(tabs.mark()).toEqual(tabs.tab(1));
});

test("a pick makes nothing anew", async () => {
  const tabs = show("Linear", "Logarithmic", "Root", "Square");
  const { artifact } = await captureArtifact(() => tabs.pick(2), {
    scenario: "tabs-pick",
  });
  expect(tabs.glides()).toHaveLength(1);
  expect(artifact).toHaveNoDiagnostics();
  expect(artifact).toStayWithinRerunBudget(2, { scope: OWN_SCOPES });
});

test("a tab and a toggle that are off are dimmed as every other control that is", () => {
  render(() => (
    <>
      <Tabs value="linear" onValueChange={() => {}}>
        <TabsList aria-label="Scale">
          <TabsTrigger value="linear">Linear</TabsTrigger>
          <TabsTrigger value="root" disabled>
            Root
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <ToggleGroup aria-label="Kinds">
        <ToggleGroupItem value="lecture">Lecture</ToggleGroupItem>
        <ToggleGroupItem value="exam" disabled>
          Exam
        </ToggleGroupItem>
      </ToggleGroup>
    </>
  ));
  const dimmed = (text: string) => {
    let all = 1;
    for (
      let one: Element | null = screen.getByText(text);
      one;
      one = one.parentElement
    )
      all *= Number(getComputedStyle(one).opacity);
    return all < 0.7;
  };
  expect(["Linear", "Root", "Lecture", "Exam"].filter(dimmed)).toEqual([
    "Root",
    "Exam",
  ]);
});

test("tabs in a row stay within its width and scroll", () => {
  render(() => (
    <div style={{ display: "flex", width: "300px" }}>
      <Tabs value="0" onValueChange={() => {}}>
        <TabsList aria-label="Scale">
          <For each={["0", "1", "2", "3", "4", "5"]}>
            {(value) => (
              <TabsTrigger value={value}>
                A rather long name {value}
              </TabsTrigger>
            )}
          </For>
        </TabsList>
      </Tabs>
    </div>
  ));
  const list = screen.getByRole("tablist", { name: "Scale" });
  expect(list.getBoundingClientRect().width).toBeLessThanOrEqual(300);
});

test("the types refuse tabs over one another, which have no look", () => {
  const Standing = () => (
    // @ts-expect-error: they would still stand side by side, but take the keys for up and down
    <Tabs orientation="vertical" value="a" onValueChange={() => {}} />
  );
  expect(Standing).toBeTypeOf("function");
});
