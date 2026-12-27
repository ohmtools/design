import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Level } from "./page-history";
import { FakeBrowser, settled } from "./test/fake-browser";

beforeEach(
  () => void vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }),
);
afterEach(() => void vi.useRealTimers());

let openings = 100;

const KINDS = {
  page: { layer: "cover", isPage: true },
  view: { layer: "view", isPage: true },
  sheet: { layer: "cover", isPage: false },
  popup: { layer: "popup", isPage: false },
  dialogAsPage: { layer: "popup", isPage: true },
} satisfies Record<string, Pick<Level, "layer" | "isPage">>;
type Kind = keyof typeof KINDS;

/** Something that covers the app: `order` is drawn as it is shown unless it is given. */
function cover(
  browser: FakeBrowser,
  kind: Kind = "page",
  options: { cancel?: boolean; instead?: () => void; order?: number } = {},
) {
  let closeLevel = () => {};
  const it = {
    open: false,
    asked: 0,
    shownByBrowser: undefined as boolean | undefined,
    show() {
      it.open = true;
      const back = (shownByBrowser: boolean) => {
        if (options.cancel === false) return false;
        it.asked++;
        it.shownByBrowser = shownByBrowser;
        if (options.instead) options.instead();
        else it.close();
        return true;
      };
      closeLevel = browser.openLevel({
        ...KINDS[kind],
        order: options.order ?? ++openings,
        back,
      });
    },
    close() {
      it.open = false;
      closeLevel();
    },
  };
  return it;
}

const pageWithView = (browser: FakeBrowser) =>
  [
    cover(browser, "page", { order: 1 }),
    cover(browser, "view", { order: 1 }),
  ] as const;

test("back closes the page, the next one leaves the app", async () => {
  const browser = await FakeBrowser.at();
  const notes = cover(browser);
  await browser.tap(notes.show);
  expect(browser.depth).toBe(1);
  await browser.back();
  expect([notes.open, notes.asked, browser.depth, browser.gone]).toEqual([
    false,
    1,
    0,
    false,
  ]);
  await browser.back();
  expect(browser.gone).toBe(true);
});

test("a back that comes before any timer has run closes the page, too", async () => {
  const browser = await FakeBrowser.at();
  const notes = cover(browser);
  await browser.tap(() => {
    notes.show();
    queueMicrotask(() => browser.go(-1));
  });
  expect([notes.open, notes.asked, browser.depth, browser.gone]).toEqual([
    false,
    1,
    0,
    false,
  ]);
});

test("closed another way, the page takes its entry along", async () => {
  const browser = await FakeBrowser.at();
  const notes = cover(browser);
  const replaceState = vi.spyOn(browser.history, "replaceState");
  for (let i = 0; i < 5; i++) {
    await browser.tap(notes.show);
    await browser.tap(notes.close);
    expect(browser.depth).toBe(0);
  }
  expect(notes.asked).toBe(0);
  expect(browser.entries, "one ahead, not five").toHaveLength(3);
  expect(replaceState, "with the same address").not.toHaveBeenCalled();
  await browser.back();
  expect(browser.gone).toBe(true);
});

test("a page and its sub view are two levels, whatever order they report in", async () => {
  const browser = await FakeBrowser.at();
  const [settings, section] = pageWithView(browser);
  await browser.tap(() => {
    section.show();
    settings.show();
  });
  expect(browser.depth).toBe(2);
  await browser.back();
  expect([section.open, settings.open, browser.depth]).toEqual([
    false,
    true,
    1,
  ]);
  await browser.tap(section.show);
  // Both at once, by the app.
  await browser.tap(() => {
    section.close();
    settings.close();
  });
  expect(browser.depth).toBe(0);
  expect([settings.asked, browser.travels]).toEqual([0, 1]);
});

test("back leaves the settings opened from a panel's sub view before the panel", async () => {
  const browser = await FakeBrowser.at();
  const [panel, settings] = [1, 2];
  const levels = [
    cover(browser, "view", { order: settings }),
    cover(browser, "page", { order: settings }),
    cover(browser, "view", { order: panel }),
    cover(browser, "page", { order: panel }),
  ];
  // A turned phone reports them again, not in the order they were opened.
  await browser.tap(() => levels.forEach((one) => one.show()));
  for (let left = levels.length; left > 0; left--) {
    expect(levels.map((one) => one.open)).toEqual(
      levels.map((_, i) => i >= levels.length - left),
    );
    await browser.back();
  }
  expect(browser.gone).toBe(false);
});

test("popups lie over a cover opened after them, among themselves the later one on top, drawer or page", async () => {
  const browser = await FakeBrowser.at();
  const levels = [
    cover(browser, "popup", { order: 3 }),
    cover(browser, "dialogAsPage", { order: 2 }),
    cover(browser, "popup", { order: 1 }),
    cover(browser, "sheet", { order: 5 }),
    cover(browser, "page", { order: 4 }),
  ];
  await browser.tap(() => levels.forEach((one) => one.show()));
  for (const one of levels) {
    await browser.back();
    expect([one.asked, levels.filter(({ open }) => open).length]).toEqual([
      1,
      browser.depth,
    ]);
  }
});

test("back over two levels at once closes both, the upper one first", async () => {
  const browser = await FakeBrowser.at();
  const order: Kind[] = [];
  for (const kind of ["page", "view"] as const) {
    const back = () => {
      order.push(kind);
      close();
      return true;
    };
    const close = browser.openLevel({ ...KINDS[kind], order: 1, back });
  }
  await browser.tap();
  expect(browser.depth).toBe(2);
  await browser.move(-2);
  expect(order).toEqual(["view", "page"]);
  expect(browser.depth).toBe(0);
});

test("another page in its place, and closing and opening at once, keep the entry", async () => {
  const browser = await FakeBrowser.at();
  const [groups, notes] = [cover(browser), cover(browser)];
  await browser.tap(groups.show);
  const { key } = browser.now;
  await browser.tap(() => {
    groups.close();
    notes.show();
  });
  await browser.tap(() => {
    notes.close();
    notes.show();
  });
  await browser.tap(() => {
    groups.show();
    notes.close();
  });
  await browser.tap(() => {
    notes.show();
    groups.close();
  });
  expect([browser.now.key, browser.travels]).toEqual([key, 0]);
  notes.close();
  // While the browser is still on its way back.
  await browser.untilTravelling();
  await browser.tap(notes.show);
  expect([notes.open, notes.asked, browser.depth]).toEqual([true, 0, 1]);
  await browser.back();
  expect([notes.open, browser.depth, browser.gone]).toEqual([false, 0, false]);
});

test("what is taken away and built anew in one task, the shell too, is one level all along", async () => {
  const browser = await FakeBrowser.at();
  const notes = cover(browser);
  await browser.tap(() => {
    notes.show();
    notes.close();
    notes.show();
  });
  expect(browser.depth).toBe(1);
  await browser.back();
  expect([notes.asked, browser.depth]).toEqual([1, 0]);
});

test.each(["pointerup", "keydown"])(
  "a page open from the start gets its entry with the first press: %s",
  async (by) => {
    const browser = await FakeBrowser.at();
    const dialog = cover(browser, "dialogAsPage");
    dialog.show();
    await settled();
    expect(browser.depth).toBe(0);
    await browser.tap(undefined, { by });
    expect(browser.depth).toBe(1);
    await browser.back();
    expect([dialog.open, browser.gone]).toEqual([false, false]);
  },
);

test("a page still waiting for its entry closes, too", async () => {
  const browser = await FakeBrowser.at();
  browser.history.pushState(null, "", "#there");
  const dialog = cover(browser, "dialogAsPage");
  dialog.show();
  await browser.back();
  expect([dialog.open, browser.depth, browser.gone]).toEqual([false, 0, false]);
  dialog.show();
  await browser.forward();
  expect([dialog.open, browser.depth], "forward is no back").toEqual([true, 1]);
});

test("a page that stays gets a new entry, with the next tap", async () => {
  const browser = await FakeBrowser.at();
  const dialog = cover(browser, "dialogAsPage", { instead: () => {} });
  await browser.tap(dialog.show);
  browser.tapped = true;
  await browser.back();
  expect([dialog.open, dialog.asked, browser.depth]).toEqual([true, 1, 0]);
  await browser.tap();
  expect(browser.depth).toBe(1);
  await browser.back();
  expect([dialog.asked, browser.gone]).toEqual([2, false]);
});

test("back closes a popup over a page alone, nested ones one by one", async () => {
  const browser = await FakeBrowser.at();
  const [groups, category] = pageWithView(browser);
  const [rename, sure] = [cover(browser, "popup"), cover(browser, "popup")];
  for (const one of [groups, category, rename, sure])
    await browser.tap(one.show);
  expect(browser.depth).toBe(4);
  const shown = () => [groups, category, rename, sure].map((one) => one.open);
  await browser.back();
  expect([shown(), browser.depth]).toEqual([[true, true, true, false], 3]);
  // Its button, or Android's back, which closes a popup by itself.
  await browser.tap(rename.close);
  expect([shown(), browser.depth]).toEqual([[true, true, false, false], 2]);
  // A menu whose item opens a dialog.
  await browser.tap(rename.show);
  const { key } = browser.now;
  await browser.tap(() => {
    sure.show();
    rename.close();
  });
  expect(browser.now.key).toBe(key);
  await browser.back();
  await browser.back();
  expect([shown(), browser.depth]).toEqual([[true, false, false, false], 1]);
  expect([rename.asked, sure.asked]).toEqual([0, 2]);
});

test("a dialog the phone's turn reports again stays under the question asked over it", async () => {
  const browser = await FakeBrowser.at();
  const settings = cover(browser, "page", { order: 1 });
  const asPage = cover(browser, "dialogAsPage", { order: 2 });
  const asPopup = cover(browser, "popup", { order: 2 });
  const question = cover(browser, "popup", { order: 3 });
  for (const one of [settings, asPage, question]) await browser.tap(one.show);
  asPage.close();
  asPopup.show();
  await settled();
  await browser.back();
  expect([question.open, asPopup.open]).toEqual([false, true]);
  await browser.tap();
  await browser.back();
  expect([asPopup.open, settings.open]).toEqual([false, true]);
});

test("a sheet between two pages closes after the upper and before the lower one", async () => {
  const browser = await FakeBrowser.at();
  const covers = (["page", "sheet", "page"] as const).map((kind) =>
    cover(browser, kind),
  );
  for (const one of covers) await browser.tap(one.show);
  for (let left = covers.length; left > 0; left--) {
    expect(browser.depth).toBe(left);
    expect(covers.map((one) => one.open)).toEqual(
      covers.map((_, i) => i < left),
    );
    await browser.back();
  }
  expect(browser.gone).toBe(false);
});

test("a popup without a Cancel stays, and so does the page under it", async () => {
  const browser = await FakeBrowser.at();
  const groups = cover(browser);
  const wait = cover(browser, "popup", { cancel: false });
  await browser.tap(groups.show);
  await browser.tap(wait.show);
  // Twice without a tap in between, then again after one.
  await browser.back();
  await browser.back();
  expect([wait.open, groups.open, browser.depth]).toEqual([true, true, 0]);
  await browser.tap();
  expect(browser.depth).toBe(2);
  await browser.move(-2);
  expect([wait.open, groups.open, groups.asked]).toEqual([true, true, 0]);
  await browser.tap(wait.close);
  await browser.back();
  expect([groups.open, browser.depth, browser.gone]).toEqual([false, 0, false]);
});

test("a dialog that asks instead of closing: back answers the question only", async () => {
  const browser = await FakeBrowser.at();
  const groups = cover(browser);
  const sure = cover(browser, "popup");
  const edit = cover(browser, "popup", { instead: () => sure.show() });
  await browser.tap(groups.show);
  await browser.tap(edit.show);
  await browser.back();
  await browser.back();
  expect([groups.open, edit.open, sure.open, sure.asked]).toEqual([
    true,
    true,
    false,
    1,
  ]);
});

test("a popup over the plain content gets no entry", async () => {
  const browser = await FakeBrowser.at();
  const [menu, notes] = [cover(browser, "popup"), cover(browser)];
  await browser.tap(menu.show);
  expect(browser.depth).toBe(0);
  // A phone turned with a popup over the page: beside a sheet it is none.
  await browser.tap(notes.show);
  expect(browser.depth).toBe(2);
  await browser.tap(notes.close);
  expect([browser.depth, menu.asked]).toEqual([0, 0]);
  await browser.back();
  expect(browser.gone).toBe(true);
});

test("forward onto a closed page returns at once", async () => {
  const browser = await FakeBrowser.at();
  const notes = cover(browser);
  await browser.tap(notes.show);
  await browser.back();
  await browser.forward();
  expect([notes.open, browser.depth]).toEqual([false, 0]);
  await browser.back();
  expect(browser.gone).toBe(true);
});

test("a reload with a page open leaves no entry of it behind", async () => {
  const browser = await FakeBrowser.at();
  const [settings, section] = pageWithView(browser);
  await browser.tap(settings.show);
  await browser.tap(section.show);
  expect(browser.depth).toBe(2);
  await browser.start();
  expect(browser.depth).toBe(0);
  await browser.back();
  expect(browser.gone).toBe(true);
});

test("what closes while the app reloads, at once or by a later tap, leaves the reload alone", async () => {
  const browser = await FakeBrowser.at();
  const [settings, question] = [cover(browser), cover(browser, "popup")];
  await browser.tap(settings.show);
  await browser.tap(question.show);
  await browser.tap(() => {
    browser.leave("reload");
    question.close();
  });
  expect(browser.reloading).toBe(true);
  await browser.tap(settings.close);
  await browser.tap();
  expect(browser.reloading).toBe(true);
});

test("so does what closes just before the app reloads, though WebKit tells of that later", async () => {
  const browser = await FakeBrowser.at();
  const settings = cover(browser);
  await browser.tap(settings.show);
  await browser.tap(() => {
    settings.close();
    browser.leave("reload", { asWebKit: true });
  });
  expect(browser.reloading).toBe(true);
});

test("nor does it matter that the click comes in a task after the press's own", async () => {
  const browser = await FakeBrowser.at();
  const settings = cover(browser);
  await browser.tap(settings.show);
  browser.fire("pointerup");
  await vi.advanceTimersToNextTimerAsync();
  settings.close();
  browser.leave("reload", { asWebKit: true });
  await settled();
  expect(browser.reloading).toBe(true);
});

test("nor that the browser was still on its way from a page's entry", async () => {
  const browser = await FakeBrowser.at();
  const settings = cover(browser);
  await browser.tap(settings.show);
  settings.close();
  await browser.untilTravelling();
  browser.leave("reload");
  await settled();
  expect(browser.reloading).toBe(true);
});

test("so does what closes as the app reloads and writes its address", async () => {
  const browser = await FakeBrowser.at();
  const settings = cover(browser);
  await browser.tap(settings.show);
  await browser.tap(() => {
    browser.leave("reload");
    settings.close();
    browser.history.replaceState(null, "", "#general");
  });
  expect(browser.reloading).toBe(true);
});

test("what opens while the app is being left gets no entry there", async () => {
  const browser = await FakeBrowser.at();
  const notes = cover(browser);
  await browser.tap(() => {
    browser.leave("push");
    notes.show();
  });
  expect(browser.depth).toBe(0);
});

test("a reload the browser called off holds nothing up", async () => {
  const browser = await FakeBrowser.at();
  const settings = cover(browser);
  await browser.tap(settings.show);
  await browser.tap(() => {
    browser.leave("reload");
    settings.close();
  });
  await browser.tap();
  browser.stopReload();
  await browser.tap();
  expect(browser.depth).toBe(0);
});

test("a link that turned out to be a download holds nothing up either", async () => {
  const browser = await FakeBrowser.at();
  const settings = cover(browser);
  await browser.tap(settings.show);
  await browser.tap(() => {
    browser.leave("push");
    settings.close();
  });
  await browser.tap();
  expect(browser.depth).toBe(0);
});

test("a reload that opens the page again", async () => {
  const browser = await FakeBrowser.at();
  await browser.tap(cover(browser, "dialogAsPage").show);
  await browser.start();
  const again = cover(browser, "dialogAsPage");
  again.show();
  await browser.tap();
  expect(browser.depth).toBe(1);
  await browser.back();
  expect([again.open, browser.gone]).toEqual([false, false]);
});

test.each(["arrow", "back", "reload"])(
  "the address stays the app's as the page closes: %s",
  async (way) => {
    const browser = await FakeBrowser.at("https://app/#old");
    const measure = cover(browser);
    await browser.tap(measure.show);
    browser.history.replaceState({ at: "new" }, "", "#new");
    if (way === "arrow") await browser.tap(measure.close);
    if (way === "back") await browser.back();
    if (way === "reload") await browser.start();
    expect([browser.depth, browser.location.href]).toEqual([
      0,
      "https://app/#new",
    ]);
    expect(browser.history.state).toEqual({ at: "new" });
    expect([browser.loaded, browser.heard], "of what was in between").toEqual([
      [],
      [],
    ]);
    // Newer than the entry ahead, which "forward" passes.
    browser.history.replaceState({ at: "newer" }, "", "#newer");
    await browser.forward();
    expect([browser.depth, browser.location.href]).toEqual([
      0,
      "https://app/#newer",
    ]);
    expect(browser.history.state).toEqual({ at: "newer" });
    // The state alone, written over ours: `null`.
    await browser.tap(measure.show);
    browser.history.replaceState(null, "");
    await browser.back();
    expect([browser.depth, browser.history.state]).toEqual([0, null]);
    expect([browser.loaded, browser.heard]).toEqual([[], []]);
  },
);

test("a busy app hears nothing of the moves either", async () => {
  const browser = await FakeBrowser.at("https://app/#old");
  const [settings, section] = pageWithView(browser);
  await browser.tap(settings.show);
  await browser.tap(section.show);
  browser.history.replaceState({ at: "new" }, "", "#new");
  browser.busy = true;
  await browser.back();
  await browser.back();
  expect([settings.open, section.open, browser.late.length]).toEqual([
    false,
    false,
    2,
  ]);
  browser.idle();
  expect([browser.location.href, browser.loaded]).toEqual([
    "https://app/#new",
    [],
  ]);
  // The app's own move comes first, then ours over the closed page's entry.
  await browser.tap(settings.show);
  browser.history.replaceState({ at: "newer" }, "", "#newer");
  browser.history.pushState(null, "", "#view2");
  await browser.tap(settings.close);
  browser.busy = true;
  await browser.back();
  expect([browser.depth, browser.late.length]).toEqual([0, 2]);
  browser.idle();
  expect([browser.location.href, browser.loaded]).toEqual([
    "https://app/#newer",
    ["https://app/#newer"],
  ]);
});

test("an address that changed in more than its hash leaves no later hashchange unheard", async () => {
  const browser = await FakeBrowser.at("https://app/?v=1#a");
  const notes = cover(browser);
  await browser.tap(notes.show);
  browser.history.replaceState(null, "", "/?v=2#b");
  await browser.back();
  expect([browser.location.href, browser.loaded]).toEqual([
    "https://app/?v=2#b",
    [],
  ]);
  browser.history.replaceState(null, "", "/?v=1#z");
  browser.follow("#a");
  expect(browser.loaded).toEqual(["https://app/?v=1#a"]);
});

test("an address typed or a link followed still reaches the app", async () => {
  const browser = await FakeBrowser.at("https://app/#old");
  const measure = cover(browser);
  await browser.tap(measure.show);
  browser.history.replaceState(null, "", "#new");
  await browser.back();
  const oldURL = browser.location.href;
  browser.history.pushState(null, "", "#old");
  browser.fire("hashchange", { oldURL, newURL: browser.location.href });
  expect(browser.loaded).toEqual(["https://app/#old"]);
});

test("a link that closes its page or its popup is followed", async () => {
  const browser = await FakeBrowser.at("https://app/#one");
  const [notes, links] = [cover(browser), cover(browser, "popup")];
  await browser.tap(notes.show);
  await browser.tap(links.show);
  await browser.tap(links.close, { link: "#two" });
  expect([browser.depth, browser.location.href]).toEqual([
    3,
    "https://app/#two",
  ]);
  expect(browser.heard).toEqual([null]);
  expect([browser.loaded, notes.open]).toEqual([["https://app/#two"], true]);
  await browser.back();
  expect([browser.depth, browser.location.href]).toEqual([
    1,
    "https://app/#one",
  ]);
  expect([browser.loaded.splice(0), notes.asked]).toEqual([
    ["https://app/#two", "https://app/#one"],
    0,
  ]);
  await browser.tap(undefined, { link: "#two" });
  await browser.tap(notes.close, { link: "#three" });
  expect(browser.location.href).toBe("https://app/#three");
  expect(browser.loaded).toEqual(["https://app/#two", "https://app/#three"]);
});

test.each([
  ["ignores", () => {}],
  [
    "refuses",
    () => {
      throw new Error("SecurityError");
    },
  ],
])(
  "a page whose entry a busy browser %s gets it with the next tap",
  async (_, refuse) => {
    const browser = await FakeBrowser.at();
    const { history } = browser;
    const { pushState } = history;
    const notes = cover(browser);
    history.pushState = refuse;
    await browser.tap(notes.show);
    expect(browser.depth).toBe(0);
    history.pushState = pushState;
    await browser.tap();
    expect(browser.depth).toBe(1);
    await browser.back();
    expect([notes.open, browser.gone]).toEqual([false, false]);
  },
);

test("the app's own entries and states stay as they are", async () => {
  const browser = await FakeBrowser.at();
  browser.history.replaceState({ mine: 1 }, "");
  const notes = cover(browser);
  await browser.tap(notes.show);
  expect(browser.history.state).toEqual({ mine: 1 });
  // An entry of the app's on top of the page's.
  browser.history.pushState({ mine: 2 }, "", "#there");
  await browser.tap(notes.close);
  expect([browser.history.state, browser.now.url]).toEqual([
    { mine: 2 },
    "https://app/#there",
  ]);
  // Back from it: over the closed page's entry, too.
  await browser.back();
  expect([browser.depth, browser.history.state]).toEqual([0, { mine: 1 }]);
  expect(notes.asked).toBe(0);
  // Forward again, over that entry to the app's own.
  browser.heard = [];
  await browser.forward();
  expect([browser.depth, browser.now.url]).toEqual([2, "https://app/#there"]);
  expect(browser.heard).toEqual([{ mine: 2 }]);
});

test("an entry the app adds while a page's own is still being left stays", async () => {
  const browser = await FakeBrowser.at("https://app/#one");
  const notes = cover(browser);
  await browser.tap(notes.show);
  browser.heard = [];
  notes.close();
  await browser.untilTravelling();
  browser.history.pushState("two", "", "#two");
  await settled();
  expect([browser.location.href, browser.history.state]).toEqual([
    "https://app/#two",
    "two",
  ]);
  expect([browser.heard, browser.loaded]).toEqual([[], []]);
  await browser.back();
  expect([browser.location.href, browser.gone]).toEqual([
    "https://app/#one",
    false,
  ]);
  await browser.back();
  expect(browser.gone).toBe(true);
});

test("an entry the app adds on the way forward over a closed page's stays, a page opened with it gets one, too", async () => {
  const browser = await FakeBrowser.at();
  const notes = cover(browser);
  await browser.tap(notes.show);
  browser.history.pushState(null, "", "#view2");
  await browser.tap(notes.close);
  await browser.back();
  browser.go(1);
  expect(browser.travelling, "to #view2, which the next line takes away").toBe(
    true,
  );
  browser.history.pushState(null, "", "#other");
  browser.tapped = true;
  notes.show();
  await settled();
  expect([browser.depth, browser.location.href]).toEqual([
    3,
    "https://app/#other",
  ]);
  await browser.back();
  expect([browser.depth, browser.location.href]).toEqual([
    2,
    "https://app/#other",
  ]);
});

test("one with another query leaves no later hashchange unheard either", async () => {
  const browser = await FakeBrowser.at("https://app/?v=1#a");
  const notes = cover(browser);
  await browser.tap(notes.show);
  notes.close();
  await browser.untilTravelling();
  browser.history.pushState(null, "", "/?v=2#b");
  await settled();
  expect([browser.location.href, browser.loaded]).toEqual([
    "https://app/?v=2#b",
    [],
  ]);
  browser.follow("#c");
  browser.follow("#b");
  expect(browser.loaded).toEqual(["https://app/?v=2#c", "https://app/?v=2#b"]);
});

test("what opens in the place of a page's sub view gets its entry above the one the app adds in the same press", async () => {
  const browser = await FakeBrowser.at();
  const [notes, note] = pageWithView(browser);
  const question = cover(browser, "popup");
  await browser.tap(notes.show);
  await browser.tap(note.show);
  await browser.tap(() => {
    note.close();
    browser.history.pushState(null, "", "#two");
    question.show();
  });
  await browser.back();
  expect([question.open, notes.open, browser.location.href]).toEqual([
    false,
    true,
    "https://app/#two",
  ]);
});

test.each([
  ["pushState", "before", "#two"],
  ["pushState", "after", "#two"],
  ["replaceState", "before", "#one"],
  ["replaceState", "after", "#one"],
] as const)(
  "%s right %s the browser has left a page's entry acts on the entry just added",
  async (change, moment, below) => {
    const browser = await FakeBrowser.at("https://app/#one");
    const notes = cover(browser);
    await browser.tap(notes.show);
    browser.heard = [];
    notes.close();
    await browser.untilTravelling();
    browser.history.pushState("two", "", "#two");
    const map = cover(browser);
    browser.tapped = true;
    const act = () => {
      browser.history[change]("three", "", "#three");
      map.show();
    };
    if (moment === "before") act();
    else {
      const { navigation } = browser.window;
      const later = () => {
        navigation.removeEventListener("currententrychange", later);
        queueMicrotask(act);
      };
      navigation.addEventListener("currententrychange", later);
    }
    await settled();
    expect([browser.location.href, browser.history.state]).toEqual([
      "https://app/#three",
      "three",
    ]);
    expect([browser.heard, browser.loaded]).toEqual([[], []]);
    await browser.back();
    expect([browser.location.href, map.asked]).toEqual([
      "https://app/#three",
      1,
    ]);
    await browser.back();
    expect(browser.location.href).toBe(`https://app/${below}`);
    browser.loaded = [];
    browser.follow("#two");
    expect(browser.loaded).toEqual(["https://app/#two"]);
  },
);

test("forward over the entries of closed pages, each gets the newest address", async () => {
  const browser = await FakeBrowser.at();
  browser.history.replaceState({ at: "old" }, "", "#old");
  const [settings, section] = pageWithView(browser);
  await browser.tap(settings.show);
  await browser.tap(section.show);
  browser.history.pushState({ view: 2 }, "", "#view2");
  await browser.tap(() => {
    section.close();
    settings.close();
  });
  await browser.back();
  expect([browser.depth, browser.location.href]).toEqual([
    0,
    "https://app/#old",
  ]);
  browser.history.replaceState({ at: "new" }, "", "#new");
  browser.heard = [];
  browser.loaded = [];
  await browser.forward();
  expect([browser.depth, browser.location.href]).toEqual([
    3,
    "https://app/#view2",
  ]);
  await browser.back();
  expect([browser.depth, browser.location.href]).toEqual([
    0,
    "https://app/#new",
  ]);
  expect(browser.heard).toEqual([{ view: 2 }, { at: "new" }]);
  expect(browser.loaded).toEqual(["https://app/#view2", "https://app/#new"]);
});

test("a page that closed under the app's own entry counts no more", async () => {
  const browser = await FakeBrowser.at();
  const notes = cover(browser);
  await browser.tap(notes.show);
  browser.history.pushState({ view: 2 }, "", "#view2");
  await browser.tap(notes.close);
  expect(browser.depth).toBe(2);
  await browser.tap(notes.show);
  expect(browser.depth).toBe(3);
  await browser.back();
  expect([notes.open, browser.depth, browser.location.href]).toEqual([
    false,
    2,
    "https://app/#view2",
  ]);
  await browser.back();
  expect([browser.depth, browser.location.href]).toEqual([0, "https://app/"]);
});

test.each(["close, push, show", "close, show, push", "push, close, show"])(
  "a page opened in the place of another gets its entry above the one the app adds in the same press: %s",
  async (order) => {
    const browser = await FakeBrowser.at("https://app/#one");
    const [first, second] = [cover(browser), cover(browser)];
    await browser.tap(first.show);
    const steps = {
      close: first.close,
      push: () => browser.history.pushState(null, "", "#two"),
      show: second.show,
    };
    await browser.tap(() => {
      for (const step of order.split(", ")) steps[step as keyof typeof steps]();
    });
    const now = () => [browser.location.href, second.open, browser.depth];
    expect(now()).toEqual(["https://app/#two", true, 3]);
    await browser.back();
    expect(now()).toEqual(["https://app/#two", false, 2]);
    await browser.back();
    expect(now()).toEqual(["https://app/#one", false, 0]);
  },
);

test("a page under the app's own entry keeps its own as a turned phone reports it again", async () => {
  const browser = await FakeBrowser.at("https://app/#one");
  const settings = cover(browser, "page", { order: 1 });
  const asPage = cover(browser, "dialogAsPage", { order: 2 });
  const asPopup = cover(browser, "popup", { order: 2 });
  for (const one of [settings, asPage]) await browser.tap(one.show);
  browser.history.pushState(null, "", "#two");
  asPage.close();
  asPopup.show();
  await browser.tap();
  expect(browser.depth).toBe(3);
});

test("back closes a page opened under a dialog whose link was followed, also once the dialog has closed", async () => {
  const browser = await FakeBrowser.at("https://app/#one");
  const dialog = cover(browser, "dialogAsPage");
  const page = cover(browser);
  await browser.tap(dialog.show);
  await browser.tap(undefined, { link: "https://app/#two" });
  await browser.tap(page.show);
  await browser.tap(dialog.close);
  await browser.back();
  expect([page.open, browser.location.href]).toEqual([
    false,
    "https://app/#two",
  ]);
});

test("nor does one an earlier document in the tab left", async () => {
  const browser = await FakeBrowser.at();
  await browser.tap(cover(browser).show);
  await browser.load("https://app/s/");
  expect(browser.depth).toBe(2);
  const settings = cover(browser);
  await browser.tap(settings.show);
  expect(browser.depth).toBe(3);
  await browser.back();
  expect([settings.open, browser.depth, browser.location.href]).toEqual([
    false,
    2,
    "https://app/s/",
  ]);
  // The older document starts on the page's entry, without the page.
  await browser.back();
  expect([browser.depth, browser.location.href]).toEqual([0, "https://app/"]);
  await browser.forward();
  expect([browser.depth, browser.location.href]).toEqual([2, "https://app/s/"]);
});

/** Forward to another document, while the browser keeps this one */
const goToAnother = async (browser: FakeBrowser) => {
  const other = {
    key: "other",
    url: "https://app/other",
    state: null,
    mark: undefined,
    doc: -1,
  };
  browser.entries.push(other);
  browser.keepsLeftDocuments = true;
  await browser.forward();
  expect(browser.now).toBe(other);
};

test("a document the browser kept goes on where it was", async () => {
  const browser = await FakeBrowser.at();
  const groups = cover(browser);
  await browser.tap(groups.show);
  await browser.tap(groups.close);
  await goToAnother(browser);
  await browser.back();
  expect(browser.depth).toBe(0);
  await browser.tap(groups.show);
  expect(browser.depth).toBe(1);
});

test("nor does it matter where in it one comes back to: a page still open gets a new entry", async () => {
  const browser = await FakeBrowser.at();
  const groups = cover(browser);
  await browser.tap(groups.show);
  await goToAnother(browser);
  await browser.move(-2);
  expect([groups.open, browser.depth]).toEqual([true, 0]);
  await browser.tap();
  expect(browser.depth).toBe(1);
  await browser.back();
  expect([groups.open, browser.depth]).toEqual([false, 0]);
});

test("and the address there is the one that was there", async () => {
  const browser = await FakeBrowser.at("https://app/#one");
  const groups = cover(browser);
  await browser.tap(groups.show);
  browser.history.pushState(null, "", "#two");
  await browser.tap(groups.close);
  await goToAnother(browser);
  await browser.move(-2);
  expect([browser.depth, browser.location.href]).toEqual([
    0,
    "https://app/#one",
  ]);
});

test("a document in place of an open page's entry is the app's", async () => {
  const browser = await FakeBrowser.at();
  await browser.tap(cover(browser).show);
  await browser.load("https://app/other", { replace: true });
  expect([browser.depth, browser.location.href]).toEqual([
    1,
    "https://app/other",
  ]);
  const notes = cover(browser);
  await browser.tap(notes.show);
  await browser.back();
  expect([notes.open, browser.depth]).toEqual([false, 1]);
});

test("back tells whether the browser showed the way itself", async () => {
  const browser = await FakeBrowser.at();
  const notes = cover(browser);
  await browser.tap(notes.show);
  await browser.back(true);
  expect(notes.shownByBrowser).toBe(true);
  await browser.tap(notes.show);
  await browser.back();
  expect(notes.shownByBrowser).toBe(false);
});

test("without the Navigation API nothing happens", async () => {
  const browser = await FakeBrowser.at();
  browser.hasNavigation = false;
  await browser.start();
  await browser.tap(cover(browser).show);
  expect(browser.depth).toBe(0);
});

test("nor where WebKit no longer knows its place, after another site", async () => {
  const browser = await FakeBrowser.at();
  browser.hasLostItsPlace = true;
  await browser.tap(cover(browser).show);
  expect(browser.depth).toBe(0);
});
