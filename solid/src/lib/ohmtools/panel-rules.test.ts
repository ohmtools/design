import { describe, expect, test } from "vitest";
import {
  areaMovement,
  type AreaPlace,
  fitting,
  inList,
  inSection,
  closedArea,
  panelMovement,
  reopened,
  shownWidth,
  sizedTo,
  storedWidth,
  widthByKey,
  withoutPanel,
  withPanel,
} from "./panel-rules";

describe("which panels are open", () => {
  test("where there is room for one, another replaces it", () => {
    expect(withPanel(["groups"], "notes", 1)).toEqual(["notes"]);
  });

  test("a third closes the one opened first", () => {
    expect(withPanel(["groups", "notes"], "map", 2)).toEqual(["notes", "map"]);
  });

  test("showing an open one changes nothing, not even the order", () => {
    const open = ["groups", "notes"];
    expect(withPanel(open, "groups", 2)).toBe(open);
  });

  test("one closed and opened again is the newest", () => {
    expect(withPanel(withoutPanel(["groups", "notes"], "groups"), "groups", 2)).toEqual([
      "notes",
      "groups",
    ]);
  });

  test("less room keeps the one opened last", () => {
    expect(fitting(["groups", "notes"], 1)).toEqual(["notes"]);
  });
});

describe("how panels move", () => {
  test("a page comes forward, also over another panel's, and goes back", () => {
    expect(panelMovement("narrow", [], ["groups"])).toBe("forward");
    expect(panelMovement("narrow", ["groups"], ["notes"])).toBe("forward");
    expect(panelMovement("narrow", ["groups"], [])).toBe("back");
  });

  test("a sidebar moves alone, a sheet by itself", () => {
    expect(panelMovement("wide", [], ["groups"])).toBe("panel");
    expect(panelMovement("compact", [], ["groups"])).toBeUndefined();
  });

  test("nothing moves where nothing changes", () => {
    for (const step of ["narrow", "wide"] as const)
      expect(panelMovement(step, ["groups"], ["groups"])).toBeUndefined();
  });
});

describe("where an area opens", () => {
  const never: AreaPlace<string> = { open: false };

  test("the dialog opens at the section seen last, at first at none", () => {
    expect(reopened(never, "wide")).toMatchObject({ open: true, section: undefined });
    expect(reopened(closedArea(inSection("about")), "wide").section).toBe("about");
  });

  test("the dialog knows a section seen on the pages, although the person went back to the list", () => {
    expect(reopened(closedArea(inList(inSection("about"))), "wide").section).toBe("about");
  });

  test("the pages always open with the list, also after a turn", () => {
    for (const step of ["narrow", "compact"] as const)
      expect(reopened(closedArea(inSection("about")), step).section).toBeUndefined();
  });

  test("pages move by the level they are on, the dialog does not", () => {
    const list = inList(inSection("about"));
    expect(areaMovement("narrow", never, list)).toBe("forward");
    expect(areaMovement("narrow", never, inSection("about"))).toBe("forward");
    expect(areaMovement("narrow", list, inSection("about"))).toBe("forward");
    expect(areaMovement("narrow", inSection("general"), inSection("about"))).toBe("forward");
    expect(areaMovement("narrow", inSection("about"), list)).toBe("back");
    expect(areaMovement("narrow", inSection("about"), closedArea(inSection("about")))).toBe("back");
    expect(areaMovement("narrow", list, list)).toBeUndefined();
    expect(areaMovement("narrow", inSection("about"), inSection("about"))).toBeUndefined();
    expect(areaMovement("wide", list, inSection("about"))).toBeUndefined();
  });
});

describe("the width of columns", () => {
  const one = { min: 300, asks: 400 };
  const two = { min: 280, asks: 340 };

  test("a column has what it asks for, gives way down to its minimum and no further", () => {
    expect(shownWidth(one, { room: 720 })).toBe(400);
    expect(shownWidth(one, { room: 350 })).toBe(350);
    expect(shownWidth(one, { room: 200 })).toBe(300);
  });

  test("two that ask for too much shrink in proportion", () => {
    const [wide, small] = [
      { min: 200, asks: 600 },
      { min: 200, asks: 400 },
    ];
    expect(shownWidth(wide, { other: small, room: 800 })).toBe(480);
    expect(shownWidth(small, { other: wide, room: 800 })).toBe(320);
  });

  test("none shrinks below its minimum, the other one takes the difference", () => {
    const [wide, small] = [
      { min: 200, asks: 700 },
      { min: 280, asks: 300 },
    ];
    expect(shownWidth(small, { other: wide, room: 800 })).toBe(280);
    expect(shownWidth(wide, { other: small, room: 800 })).toBe(520);
  });

  test("the one sized last has its width, the other one what is left, down to its minimum", () => {
    const sized = { min: 300, asks: 490 };
    expect(shownWidth(sized, { other: two, sized, room: 800 })).toBe(490);
    expect(shownWidth(two, { other: sized, sized, room: 800 })).toBe(310);
    expect(shownWidth(two, { other: { min: 300, asks: 560 }, sized, room: 700 })).toBe(280);
  });

  test("two columns never take more than their room", () => {
    for (let room = 800; room < 830; room += 0.5) {
      const others = [two, one].map((other, i) => shownWidth([one, two][i]!, { other, room }));
      expect(others[0]! + others[1]!).toBeLessThanOrEqual(room);
    }
  });

  test("a column is sized within its bounds and what the other one can give", () => {
    const bounds = { min: 300, max: 560 };
    expect(sizedTo(450.4, bounds, { room: 800 })).toBe(450);
    expect(sizedTo(900, bounds, { room: 800 })).toBe(560);
    expect(sizedTo(100, bounds, { room: 800 })).toBe(300);
    expect(sizedTo(560, bounds, { other: two, room: 800 })).toBe(520);
  });

  test("keys move the edge, the browser keeps its own", () => {
    const now = { width: 400, min: 300, max: 560 };
    const plain = { shiftKey: false, altKey: false, ctrlKey: false, metaKey: false };
    expect(widthByKey({ ...plain, key: "ArrowLeft" }, now)).toBe(416);
    expect(widthByKey({ ...plain, key: "ArrowRight", shiftKey: true }, now)).toBe(336);
    expect(widthByKey({ ...plain, key: "Home" }, now)).toBe(300);
    expect(widthByKey({ ...plain, key: "End" }, now)).toBe(560);
    expect(widthByKey({ ...plain, key: "ArrowLeft", altKey: true }, now)).toBeUndefined();
    expect(widthByKey({ ...plain, key: "a" }, now)).toBeUndefined();
  });

  test("a stored width is whole px as plain text, anything else is none", () => {
    expect(storedWidth("500")).toBe(500);
    for (const text of ["", "null", "NaN", "-5", "12.5", '{"width":5}'])
      expect(storedWidth(text)).toBeUndefined();
  });
});
