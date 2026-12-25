import { render } from "@solidjs/testing-library";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

test.each(["top", "right", "bottom", "left"] as const)(
  "the arrow stands out of the tooltip towards its button: %s",
  async (side) => {
    render(() => (
      <div style={{ padding: "200px" }}>
        <Tooltip open>
          <TooltipTrigger>Save</TooltipTrigger>
          <TooltipContent side={side}>Keep it for later</TooltipContent>
        </Tooltip>
      </div>
    ));
    const tooltip = page.getByRole("tooltip");
    await expect.element(tooltip).toHaveAttribute("data-side", side);
    const standsOut = () => {
      const box = tooltip.element().getBoundingClientRect();
      const arrow = tooltip
        .element()
        .querySelector("[data-slot=tooltip-arrow]")!
        .getBoundingClientRect();
      return {
        top: arrow.bottom - box.bottom,
        right: box.left - arrow.left,
        bottom: box.top - arrow.top,
        left: arrow.right - box.right,
      }[side];
    };
    await expect.poll(standsOut).toBeCloseTo(5, 0);
  },
);
