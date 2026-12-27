import { render } from "@solidjs/testing-library";
import { expect, test } from "vitest";
import { Expand } from "~/components/ohmtools/expand";
import { Button } from "./button";
import { Checkbox } from "./checkbox";
import { Label } from "./label";
import { ToggleGroup, ToggleGroupItem } from "./toggle-group";

const WORD = "Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz";

test("a word longer than its place breaks in every control with a text", () => {
  const { container } = render(() => (
    <div style={{ width: "300px" }}>
      <div data-kind="button">
        <Button>{WORD}</Button>
      </div>
      <div data-kind="label">
        <Label>
          <Checkbox />
          {WORD}
        </Label>
      </div>
      <div data-kind="toggle">
        <ToggleGroup aria-label="Kinds">
          <ToggleGroupItem value="word">{WORD}</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div data-kind="expand">
        <Expand title={WORD}>More</Expand>
      </div>
    </div>
  ));
  const runsOut = [...container.querySelectorAll<HTMLElement>("[data-kind]")]
    .filter((place) => {
      const text = document.createTreeWalker(place, NodeFilter.SHOW_TEXT);
      while (text.nextNode() && text.currentNode.textContent !== WORD);
      const range = document.createRange();
      range.selectNodeContents(text.currentNode);
      return (
        range.getBoundingClientRect().right >
        place.getBoundingClientRect().right
      );
    })
    .map((place) => place.dataset.kind);
  expect(runsOut).toEqual([]);
});
