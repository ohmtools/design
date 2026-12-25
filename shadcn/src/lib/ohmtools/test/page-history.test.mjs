import assert from "node:assert/strict";
import { test } from "node:test";

// Fires the events in the order of the HTML standard: `currententrychange`,
// `popstate`, `hashchange`.
class Browser {
  entries = [
    { key: "before", url: "https://else.where/", state: null, doc: 0 },
  ];
  index = 0;
  serial = 0;
  tapped = false;
  store = {};
  keepsLeftDocuments = false;
  // While it is, a `hashchange` waits for `idle()`.
  busy = false;
  late = [];
  reloading = false;
  travelling = false;

  async load(url, { replace = false } = {}) {
    const doc = ++this.serial;
    const key = replace ? this.now.key : `doc${doc}`;
    if (!replace) this.index++;
    this.entries = [
      ...this.entries.slice(0, this.index),
      { key, url, state: null, doc },
    ];
    return this.start();
  }

  async start() {
    const browser = this;
    this.doc = this.now.doc;
    // Called in the order they came, captured or not, as in Chromium.
    let listeners = [];
    const target = {
      addEventListener: (type, listener) => listeners.push({ type, listener }),
      removeEventListener: (type, listener) =>
        (listeners = listeners.filter(
          (one) => one.type !== type || one.listener !== listener,
        )),
    };
    this.fire = (type, event = {}) => {
      let stopped = false;
      event.stopImmediatePropagation = () => (stopped = true);
      for (const one of listeners)
        if (one.type === type && !stopped) one.listener(event);
    };
    const shown = (entry) => {
      const index = browser.entries.indexOf(entry);
      const sameDocument = entry.doc === browser.now.doc;
      return { key: entry.key, url: entry.url, index: index - 1, sameDocument };
    };
    const change = (state, url, replace) => {
      const now = browser.now;
      const key = replace ? now.key : `e${++browser.serial}`;
      const entry = { key, state: structuredClone(state), doc: now.doc };
      entry.url = url === undefined ? now.url : new URL(url, now.url).href;
      const at = replace ? browser.index : browser.index + 1;
      const from = shown(now);
      browser.entries = [
        ...browser.entries.slice(0, at),
        entry,
        ...(replace ? browser.entries.slice(at + 1) : []),
      ];
      browser.index = at;
      browser.fire("currententrychange", {
        navigationType: replace ? "replace" : "push",
        from,
      });
    };
    this.pushed = (url) => change(null, url, false);
    const define = (name, value) =>
      Object.defineProperty(globalThis, name, {
        value,
        configurable: true,
        writable: true,
      });
    define("window", { ...target, navigation: undefined });
    define("history", {
      get state() {
        return browser.now.state;
      },
      pushState: (state, _, url) => change(state, url, false),
      replaceState: (state, _, url) => change(state, url, true),
    });
    define("location", {
      get href() {
        return browser.now.url;
      },
    });
    define("navigator", {
      userActivation: {
        get isActive() {
          return browser.tapped;
        },
      },
    });
    define("sessionStorage", {
      getItem: (key) => browser.store[key] ?? null,
      setItem: (key, value) => (browser.store[key] = value),
    });
    window.navigation = {
      ...target,
      get currentEntry() {
        return shown(browser.now);
      },
      entries: () => browser.entries.slice(1).map(shown),
      traverseTo: (key) => {
        browser.reloading = false;
        browser.travelling = true;
        const committed = (async () => {
          await soon();
          browser.travelling = false;
          const at = browser.entries.findIndex((entry) => entry.key === key);
          if (at === -1) throw new Error("AbortError");
          browser.go(at - browser.index);
        })();
        return { committed, finished: committed };
      },
    };
    this.pages = await import(
      `../page-history.ts?${(Browser.runs = (Browser.runs ?? 0) + 1)}`
    );
    this.loaded = [];
    this.heard = [];
    window.addEventListener("hashchange", () =>
      browser.loaded.push(location.href),
    );
    window.addEventListener("popstate", (event) =>
      browser.heard.push(event.state),
    );
    this.stop = this.pages.followHistory();
    await settled();
    return this;
  }

  get now() {
    return this.entries[this.index];
  }

  get gone() {
    return this.index === 0;
  }

  go(by, hasUAVisualTransition = false) {
    if (by === 0) return;
    const from = this.now;
    this.index += by;
    if (this.gone) return;
    if (this.now.doc !== this.doc) {
      this.loading = this.keepsLeftDocuments ? undefined : this.start();
      return;
    }
    if (from.doc !== this.doc) {
      this.fire("pageshow", { persisted: true });
      return;
    }
    const index = this.entries.indexOf(from) - 1;
    const left = { key: from.key, url: from.url, index };
    const newURL = this.now.url;
    this.fire("currententrychange", { navigationType: "traverse", from: left });
    this.fire("popstate", { state: this.now.state, hasUAVisualTransition });
    const [before, after] = [from.url, newURL].map((url) => url.split("#")[0]);
    if (before === after && from.url !== newURL) {
      const tell = () => this.fire("hashchange", { oldURL: from.url, newURL });
      if (this.busy) this.late.push(tell);
      else tell();
    }
  }

  follow(url) {
    const oldURL = this.now.url;
    this.pushed(url);
    this.fire("popstate", { state: null });
    this.fire("hashchange", { oldURL, newURL: this.now.url });
  }

  leave(navigationType) {
    this.reloading = true;
    const destination = { sameDocument: false };
    this.fire("navigate", {
      destination,
      downloadRequest: null,
      navigationType,
    });
  }

  stopReload() {
    this.reloading = false;
    this.fire("navigateerror");
  }

  idle() {
    this.busy = false;
    for (const tell of this.late.splice(0)) tell();
  }

  async back(seen) {
    await this.move(-1, seen);
  }

  async forward() {
    await this.move(1);
  }

  async move(by, seen) {
    this.go(by, seen);
    await this.loading;
    await settled();
    await this.loading;
    await settled();
  }

  // The browser follows a link after the handlers and their microtasks.
  async tap(action = () => {}, { link } = {}) {
    this.tapped = true;
    this.fire("pointerup");
    action();
    for (let i = 0; i < 9; i++) await null;
    if (link) this.follow(link);
    await settled();
    this.tapped = false;
  }

  get depth() {
    return this.index - 1;
  }
}

const soon = () => new Promise((done) => setTimeout(done));

// A timer per step, as in the shell: under load a longer one overtakes them.
async function settled() {
  for (let i = 0; i < 12; i++) await soon();
}

function page(
  browser,
  name,
  layer = "page",
  { cancel = true, instead, opening } = {},
) {
  const it = { open: false, asked: 0, seen: undefined };
  it.show = () => {
    it.open = true;
    it.closed = browser.pages.openLevel(
      layer,
      (seen) => {
        if (!cancel) return false;
        it.asked++;
        it.seen = seen;
        if (instead) instead();
        else it.close();
        return true;
      },
      opening,
    );
  };
  it.close = () => {
    it.open = false;
    it.closed();
  };
  return it;
}

const app = (url = "https://app/") => new Browser().load(url);

test("back closes the page, the next one leaves the app", async () => {
  const browser = await app();
  const notes = page(browser, "notes");
  await browser.tap(notes.show);
  assert.equal(browser.depth, 1);
  await browser.back();
  assert.deepEqual(
    [notes.open, notes.asked, browser.depth, browser.gone],
    [false, 1, 0, false],
  );
  await browser.back();
  assert.ok(browser.gone);
});

test("closed another way, the page takes its entry along", async () => {
  const browser = await app();
  const notes = page(browser, "notes");
  for (let i = 0; i < 5; i++) {
    await browser.tap(notes.show);
    await browser.tap(notes.close);
    assert.equal(browser.depth, 0);
  }
  assert.equal(notes.asked, 0);
  // One entry ahead, not five.
  assert.equal(browser.entries.length, 3);
  await browser.back();
  assert.ok(browser.gone);
});

test("a page and its sub view are two levels, whatever order they report in", async () => {
  const browser = await app();
  const settings = page(browser, "settings");
  const section = page(browser, "section", "sub");
  await browser.tap(() => {
    section.show();
    settings.show();
  });
  assert.equal(browser.depth, 2);
  await browser.back();
  assert.deepEqual(
    [section.open, settings.open, browser.depth],
    [false, true, 1],
  );
  await browser.tap(section.show);
  // Both at once, by the app.
  await browser.tap(() => {
    section.close();
    settings.close();
  });
  assert.equal(browser.depth, 0);
  assert.equal(settings.asked, 0);
});

test("back leaves the settings opened from a panel's sub view before the panel", async () => {
  const browser = await app();
  const [panel, settings] = [
    browser.pages.nextOpening(),
    browser.pages.nextOpening(),
  ];
  const levels = [
    page(browser, "about", "sub", { opening: settings }),
    page(browser, "settings", "page", { opening: settings }),
    page(browser, "category", "sub", { opening: panel }),
    page(browser, "groups", "page", { opening: panel }),
  ];
  // A turned phone reports them again, not in the order they were opened.
  await browser.tap(() => levels.forEach((one) => one.show()));
  for (let left = levels.length; left > 0; left--) {
    assert.deepEqual(
      levels.map((one) => one.open),
      levels.map((_, i) => i >= levels.length - left),
    );
    await browser.back();
  }
  assert.ok(!browser.gone);
});

test("back over two levels at once closes both, the upper one first", async () => {
  const browser = await app();
  const order = [];
  const levels = ["page", "sub"].map((layer) => {
    const close = browser.pages.openLevel(layer, () => {
      order.push(layer);
      close();
      return true;
    });
    return close;
  });
  await browser.tap();
  assert.equal(levels.length, browser.depth);
  browser.go(-2);
  await settled();
  assert.deepEqual(order, ["sub", "page"]);
  assert.equal(browser.depth, 0);
});

test("another page in its place, and closing and opening at once, keep the entry", async () => {
  const browser = await app();
  const [groups, notes] = [page(browser, "groups"), page(browser, "notes")];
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
  assert.equal(browser.now.key, key);
  // While the browser is still on its way back.
  notes.close();
  await soon();
  assert.ok(browser.travelling);
  await browser.tap(notes.show);
  assert.deepEqual([notes.open, notes.asked, browser.depth], [true, 0, 1]);
  await browser.back();
  assert.deepEqual(
    [notes.open, browser.depth, browser.gone],
    [false, 0, false],
  );
});

test("a page open from the start gets its entry with the first tap", async () => {
  const browser = await app();
  const dialog = page(browser, "import", "dialog");
  dialog.show();
  await settled();
  assert.equal(browser.depth, 0);
  await browser.tap();
  assert.equal(browser.depth, 1);
  await browser.back();
  assert.deepEqual([dialog.open, browser.gone], [false, false]);
});

test("a page still waiting for its entry closes, too", async () => {
  const browser = await app();
  history.pushState(null, "", "#there");
  const dialog = page(browser, "import", "dialog");
  dialog.show();
  await browser.back();
  assert.deepEqual(
    [dialog.open, browser.depth, browser.gone],
    [false, 0, false],
  );
});

test("a page that stays gets a new entry, with the next tap", async () => {
  const browser = await app();
  const dialog = page(browser, "dialog", "dialog", { instead: () => {} });
  await browser.tap(dialog.show);
  browser.tapped = true;
  await browser.back();
  assert.deepEqual([dialog.open, dialog.asked, browser.depth], [true, 1, 0]);
  await browser.tap();
  assert.equal(browser.depth, 1);
  await browser.back();
  assert.deepEqual([dialog.asked, browser.gone], [2, false]);
});

test("back closes a popup over a page alone, nested ones one by one", async () => {
  const browser = await app();
  const [groups, category] = [
    page(browser, "groups"),
    page(browser, "category", "sub"),
  ];
  const [rename, sure] = [
    page(browser, "rename", "popup"),
    page(browser, "sure?", "popup"),
  ];
  await browser.tap(groups.show);
  await browser.tap(category.show);
  await browser.tap(rename.show);
  await browser.tap(sure.show);
  assert.equal(browser.depth, 4);
  const shown = () => [groups, category, rename, sure].map((one) => one.open);
  await browser.back();
  assert.deepEqual([shown(), browser.depth], [[true, true, true, false], 3]);
  // Its button, or Android's back, which Base UI's drawer takes by itself.
  await browser.tap(rename.close);
  assert.deepEqual([shown(), browser.depth], [[true, true, false, false], 2]);
  // A menu whose item opens a dialog.
  await browser.tap(rename.show);
  const { key } = browser.now;
  await browser.tap(() => {
    sure.show();
    rename.close();
  });
  assert.equal(browser.now.key, key);
  await browser.back();
  await browser.back();
  assert.deepEqual([shown(), browser.depth], [[true, false, false, false], 1]);
  assert.deepEqual([rename.asked, sure.asked], [0, 2]);
});

test("a dialog the phone's turn reports again stays under the question asked over it", async () => {
  const browser = await app();
  const [settings, dialog] = [
    browser.pages.nextOpening(),
    browser.pages.nextOpening(),
  ];
  const opening = browser.pages.nextOpening();
  const list = page(browser, "settings", "page", { opening: settings });
  const asPage = page(browser, "dialog", "dialog", { opening: dialog });
  const asPopup = page(browser, "dialog", "popup", { opening: dialog });
  const question = page(browser, "question", "popup", { opening });
  await browser.tap(list.show);
  await browser.tap(asPage.show);
  await browser.tap(question.show);
  asPage.close();
  asPopup.show();
  await settled();
  await browser.back();
  assert.deepEqual([question.open, asPopup.open], [false, true]);
  await browser.tap();
  await browser.back();
  assert.deepEqual([asPopup.open, list.open], [false, true]);
});

test("a sheet a page covers keeps its level as a page's, so that back closes the page under both, too", async () => {
  const browser = await app();
  const [first, second, third] = [1, 2, 3].map(() =>
    browser.pages.nextOpening(),
  );
  const lower = page(browser, "lower", "page", { opening: first });
  const sheet = page(browser, "sheet", "popup", { opening: second });
  const covered = page(browser, "sheet", "page", { opening: second });
  const upper = page(browser, "upper", "page", { opening: third });
  await browser.tap(lower.show);
  await browser.tap(sheet.show);
  await browser.tap(() => {
    upper.show();
    sheet.close();
    covered.show();
  });
  assert.equal(browser.depth, 3);
  await browser.back();
  assert.deepEqual([upper.open, covered.open, lower.open], [false, true, true]);
  covered.close();
  sheet.show();
  await settled();
  await browser.back();
  assert.deepEqual([sheet.open, lower.open], [false, true]);
  await browser.back();
  assert.deepEqual([lower.open, browser.gone], [false, false]);
});

test("a popup without a Cancel stays, and so does the page under it", async () => {
  const browser = await app();
  const groups = page(browser, "groups");
  const wait = page(browser, "wait", "popup", { cancel: false });
  await browser.tap(groups.show);
  await browser.tap(wait.show);
  // Twice without a tap in between, then again after one.
  await browser.back();
  await browser.back();
  assert.deepEqual([wait.open, groups.open, browser.depth], [true, true, 0]);
  await browser.tap();
  assert.equal(browser.depth, 2);
  browser.go(-2);
  await settled();
  assert.deepEqual([wait.open, groups.open, groups.asked], [true, true, 0]);
  await browser.tap(wait.close);
  await browser.back();
  assert.deepEqual(
    [groups.open, browser.depth, browser.gone],
    [false, 0, false],
  );
});

test("a dialog that asks instead of closing: back answers the question only", async () => {
  const browser = await app();
  const groups = page(browser, "groups");
  const sure = page(browser, "sure?", "popup");
  const edit = page(browser, "edit", "popup", { instead: () => sure.show() });
  await browser.tap(groups.show);
  await browser.tap(edit.show);
  await browser.back();
  await browser.back();
  assert.deepEqual(
    [groups.open, edit.open, sure.open, sure.asked],
    [true, true, false, 1],
  );
});

test("a popup over the plain content gets no entry", async () => {
  const browser = await app();
  const [menu, notes] = [
    page(browser, "menu", "popup"),
    page(browser, "notes"),
  ];
  await browser.tap(menu.show);
  assert.equal(browser.depth, 0);
  // A phone turned with a popup over the page: beside a sheet it is none.
  await browser.tap(notes.show);
  assert.equal(browser.depth, 2);
  await browser.tap(notes.close);
  assert.deepEqual([browser.depth, menu.asked], [0, 0]);
  await browser.back();
  assert.ok(browser.gone);
});

test("forward onto a closed page returns at once", async () => {
  const browser = await app();
  const notes = page(browser, "notes");
  await browser.tap(notes.show);
  await browser.back();
  await browser.forward();
  assert.deepEqual([notes.open, browser.depth], [false, 0]);
  await browser.back();
  assert.ok(browser.gone);
});

test("a reload with a page open leaves no entry of it behind", async () => {
  const browser = await app();
  await browser.tap(page(browser, "settings").show);
  await browser.tap(page(browser, "section", "sub").show);
  assert.equal(browser.depth, 2);
  await browser.start();
  assert.equal(browser.depth, 0);
  await browser.back();
  assert.ok(browser.gone);
});

test("what closes while the app reloads, at once or by a later tap, leaves the reload alone", async () => {
  const browser = await app();
  const settings = page(browser, "settings");
  const question = page(browser, "question", "popup");
  await browser.tap(settings.show);
  await browser.tap(question.show);
  await browser.tap(() => {
    browser.leave("reload");
    question.close();
  });
  assert.ok(browser.reloading);
  await browser.tap(settings.close);
  await browser.tap();
  assert.ok(browser.reloading);
});

test("a reload the browser called off holds nothing up", async () => {
  const browser = await app();
  const settings = page(browser, "settings");
  await browser.tap(settings.show);
  await browser.tap(() => {
    browser.leave("reload");
    settings.close();
  });
  await browser.tap();
  browser.stopReload();
  await browser.tap();
  assert.equal(browser.depth, 0);
});

test("a link that turned out to be a download holds nothing up either", async () => {
  const browser = await app();
  const settings = page(browser, "settings");
  await browser.tap(settings.show);
  await browser.tap(() => {
    browser.leave("push");
    settings.close();
  });
  await browser.tap();
  assert.equal(browser.depth, 0);
});

test("a reload that opens the page again", async () => {
  const browser = await app();
  await browser.tap(page(browser, "import", "dialog").show);
  await browser.start();
  const again = page(browser, "import", "dialog");
  again.show();
  await browser.tap();
  assert.equal(browser.depth, 1);
  await browser.back();
  assert.deepEqual([again.open, browser.gone], [false, false]);
});

test("the address stays the app's, however the page closes", async () => {
  for (const way of ["arrow", "back", "reload"]) {
    const browser = await app("https://app/#old");
    const measure = page(browser, "measure");
    await browser.tap(measure.show);
    history.replaceState({ at: "new" }, "", "#new");
    if (way === "arrow") await browser.tap(measure.close);
    if (way === "back") await browser.back();
    if (way === "reload") await browser.start();
    assert.deepEqual(
      [way, browser.depth, location.href],
      [way, 0, "https://app/#new"],
    );
    assert.deepEqual([way, history.state], [way, { at: "new" }]);
    // The app never hears of the address and the state in between.
    assert.deepEqual([way, browser.loaded, browser.heard], [way, [], []]);
    // Newer than the entry ahead, which "forward" passes.
    history.replaceState({ at: "newer" }, "", "#newer");
    await browser.forward();
    assert.deepEqual([browser.depth, location.href], [0, "https://app/#newer"]);
    assert.deepEqual(history.state, { at: "newer" });
    // The state alone, written over ours: `null`.
    await browser.tap(measure.show);
    history.replaceState(null, "");
    await browser.back();
    assert.deepEqual([browser.depth, history.state], [0, null]);
    assert.deepEqual([browser.loaded, browser.heard], [[], []]);
  }
});

test("a busy app hears nothing of the moves either", async () => {
  const browser = await app("https://app/#old");
  const [settings, section] = [
    page(browser, "settings"),
    page(browser, "section", "sub"),
  ];
  await browser.tap(settings.show);
  await browser.tap(section.show);
  history.replaceState({ at: "new" }, "", "#new");
  browser.busy = true;
  await browser.back();
  await browser.back();
  assert.deepEqual(
    [settings.open, section.open, browser.late.length],
    [false, false, 2],
  );
  browser.idle();
  assert.deepEqual([location.href, browser.loaded], ["https://app/#new", []]);
  // The app's own move comes first, then ours over the closed page's entry.
  await browser.tap(settings.show);
  history.replaceState({ at: "newer" }, "", "#newer");
  history.pushState(null, "", "#view2");
  await browser.tap(settings.close);
  browser.busy = true;
  await browser.back();
  assert.deepEqual([browser.depth, browser.late.length], [0, 2]);
  browser.idle();
  assert.deepEqual(
    [location.href, browser.loaded],
    ["https://app/#newer", ["https://app/#newer"]],
  );
});

test("an address that changed in more than its hash leaves no later hashchange unheard", async () => {
  const browser = await app("https://app/?v=1#a");
  const notes = page(browser, "notes");
  await browser.tap(notes.show);
  history.replaceState(null, "", "/?v=2#b");
  await browser.back();
  assert.deepEqual([location.href, browser.loaded], ["https://app/?v=2#b", []]);
  history.replaceState(null, "", "/?v=1#z");
  browser.follow("#a");
  assert.deepEqual(browser.loaded, ["https://app/?v=1#a"]);
});

test("an address typed or a link followed still reaches the app", async () => {
  const browser = await app("https://app/#old");
  const measure = page(browser, "measure");
  await browser.tap(measure.show);
  history.replaceState(null, "", "#new");
  await browser.back();
  const from = location.href;
  history.pushState(null, "", "#old");
  browser.fire("hashchange", { oldURL: from, newURL: location.href });
  assert.deepEqual(browser.loaded, ["https://app/#old"]);
});

test("a link that closes its page or its popup is followed", async () => {
  const browser = await app("https://app/#one");
  const [notes, links] = [
    page(browser, "notes"),
    page(browser, "links", "popup"),
  ];
  await browser.tap(notes.show);
  await browser.tap(links.show);
  await browser.tap(links.close, { link: "#two" });
  assert.equal(location.href, "https://app/#two");
  assert.deepEqual([browser.loaded, notes.open], [["https://app/#two"], true]);
  await browser.tap(notes.close, { link: "#three" });
  assert.equal(location.href, "https://app/#three");
  assert.deepEqual(browser.loaded, ["https://app/#two", "https://app/#three"]);
});

for (const [name, refuse] of Object.entries({
  ignores: () => {},
  throws: () => {
    throw new Error("SecurityError");
  },
})) {
  test(`a page whose entry a busy browser ${name} gets it with the next tap`, async () => {
    const browser = await app();
    const { pushState } = history;
    const notes = page(browser, "notes");
    history.pushState = refuse;
    await browser.tap(notes.show);
    assert.equal(browser.depth, 0);
    history.pushState = pushState;
    await browser.tap();
    assert.equal(browser.depth, 1);
    await browser.back();
    assert.deepEqual([notes.open, browser.gone], [false, false]);
  });
}

test("the app's own entries and states stay as they are", async () => {
  const browser = await app();
  history.replaceState({ mine: 1 }, "");
  const notes = page(browser, "notes");
  await browser.tap(notes.show);
  assert.deepEqual(history.state, { mine: 1 });
  // An entry of the app's on top of the page's.
  history.pushState({ mine: 2 }, "", "#there");
  await browser.tap(notes.close);
  assert.deepEqual(
    [history.state, browser.now.url],
    [{ mine: 2 }, "https://app/#there"],
  );
  // Back from it: over the closed page's entry, too.
  await browser.back();
  assert.deepEqual([browser.depth, history.state], [0, { mine: 1 }]);
  assert.equal(notes.asked, 0);
  // Forward again, over that entry to the app's own.
  browser.heard.length = 0;
  await browser.forward();
  assert.deepEqual([browser.depth, browser.now.url], [2, "https://app/#there"]);
  assert.deepEqual(browser.heard, [{ mine: 2 }]);
});

test("an entry the app adds while a page's own is still being left stays", async () => {
  const browser = await app("https://app/#one");
  const notes = page(browser, "notes");
  await browser.tap(notes.show);
  browser.heard = [];
  notes.close();
  await soon();
  assert.ok(browser.travelling);
  history.pushState("two", "", "#two");
  await settled();
  assert.deepEqual([location.href, history.state], ["https://app/#two", "two"]);
  assert.deepEqual([browser.heard, browser.loaded], [[], []]);
  await browser.back();
  assert.deepEqual([location.href, browser.gone], ["https://app/#one", false]);
  await browser.back();
  assert.ok(browser.gone);
});

test("one with another query leaves no later hashchange unheard either", async () => {
  const browser = await app("https://app/?v=1#a");
  const notes = page(browser, "notes");
  await browser.tap(notes.show);
  notes.close();
  await soon();
  assert.ok(browser.travelling);
  history.pushState(null, "", "/?v=2#b");
  await settled();
  assert.deepEqual([location.href, browser.loaded], ["https://app/?v=2#b", []]);
  browser.follow("#c");
  browser.follow("#b");
  assert.deepEqual(browser.loaded, [
    "https://app/?v=2#c",
    "https://app/?v=2#b",
  ]);
});

for (const [kind, below] of Object.entries({
  pushState: "#two",
  replaceState: "#one",
})) {
  test(`${kind} on the way back to an entry just added acts on that entry`, async () => {
    const browser = await app("https://app/#one");
    const notes = page(browser, "notes");
    await browser.tap(notes.show);
    browser.heard = [];
    notes.close();
    await soon();
    history.pushState("two", "", "#two");
    const map = page(browser, "map");
    browser.tapped = true;
    const { traverseTo } = window.navigation;
    window.navigation.traverseTo = (key) => {
      queueMicrotask(() => {
        history[kind]("three", "", "#three");
        map.show();
      });
      return traverseTo(key);
    };
    await settled();
    assert.deepEqual(
      [location.href, history.state],
      ["https://app/#three", "three"],
    );
    assert.deepEqual([browser.heard, browser.loaded], [[], []]);
    await browser.back();
    assert.deepEqual([location.href, map.open], ["https://app/#three", false]);
    await browser.back();
    assert.equal(location.href, `https://app/${below}`);
    browser.loaded = [];
    browser.follow("#two");
    assert.deepEqual(browser.loaded, ["https://app/#two"]);
  });
}

test("forward over the entries of closed pages, each gets the newest address", async () => {
  const browser = await app();
  history.replaceState({ at: "old" }, "", "#old");
  const [settings, section] = [
    page(browser, "settings"),
    page(browser, "section", "sub"),
  ];
  await browser.tap(settings.show);
  await browser.tap(section.show);
  history.pushState({ view: 2 }, "", "#view2");
  await browser.tap(() => {
    section.close();
    settings.close();
  });
  await browser.back();
  assert.deepEqual([browser.depth, location.href], [0, "https://app/#old"]);
  history.replaceState({ at: "new" }, "", "#new");
  browser.heard.length = 0;
  browser.loaded.length = 0;
  await browser.forward();
  assert.deepEqual([browser.depth, location.href], [3, "https://app/#view2"]);
  await browser.back();
  assert.deepEqual([browser.depth, location.href], [0, "https://app/#new"]);
  assert.deepEqual(browser.heard, [{ view: 2 }, { at: "new" }]);
  assert.deepEqual(browser.loaded, ["https://app/#view2", "https://app/#new"]);
});

test("a page that closed under the app's own entry counts no more", async () => {
  const browser = await app();
  const notes = page(browser, "notes");
  await browser.tap(notes.show);
  history.pushState({ view: 2 }, "", "#view2");
  await browser.tap(notes.close);
  assert.equal(browser.depth, 2);
  await browser.tap(notes.show);
  assert.equal(browser.depth, 3);
  await browser.back();
  assert.deepEqual(
    [notes.open, browser.depth, location.href],
    [false, 2, "https://app/#view2"],
  );
  await browser.back();
  assert.deepEqual([browser.depth, location.href], [0, "https://app/"]);
});

test("nor does one an earlier document in the tab left", async () => {
  const browser = await app();
  await browser.tap(page(browser, "groups").show);
  await browser.load("https://app/s/");
  assert.equal(browser.depth, 2);
  const settings = page(browser, "settings");
  await browser.tap(settings.show);
  assert.equal(browser.depth, 3);
  await browser.back();
  assert.deepEqual(
    [settings.open, browser.depth, location.href],
    [false, 2, "https://app/s/"],
  );
  // The older document starts on the page's entry, without the page.
  await browser.back();
  assert.deepEqual([browser.depth, location.href], [0, "https://app/"]);
  await browser.forward();
  assert.deepEqual([browser.depth, location.href], [2, "https://app/s/"]);
});

test("a document the browser kept goes on where it was", async () => {
  const browser = await app();
  const groups = page(browser, "groups");
  await browser.tap(groups.show);
  browser.entries.push({
    key: "other",
    url: "https://app/other",
    state: null,
    doc: -1,
  });
  await browser.tap(groups.close);
  browser.keepsLeftDocuments = true;
  await browser.forward();
  assert.equal(browser.now.key, "other");
  await browser.back();
  assert.equal(browser.depth, 0);
  await browser.tap(groups.show);
  assert.equal(browser.depth, 1);
});

test("a document in place of an open page's entry is the app's", async () => {
  const browser = await app();
  await browser.tap(page(browser, "groups").show);
  await browser.load("https://app/other", { replace: true });
  assert.deepEqual([browser.depth, location.href], [1, "https://app/other"]);
  const notes = page(browser, "notes");
  await browser.tap(notes.show);
  await browser.back();
  assert.deepEqual([notes.open, browser.depth], [false, 1]);
});

test("back tells whether the browser showed the way itself", async () => {
  const browser = await app();
  const notes = page(browser, "notes");
  await browser.tap(notes.show);
  await browser.back(true);
  assert.equal(notes.seen, true);
  await browser.tap(notes.show);
  await browser.back();
  assert.equal(notes.seen, false);
});

test("StrictMode's second effects and a second shell change nothing", async () => {
  const browser = await app();
  browser.stop();
  browser.stop = browser.pages.followHistory();
  const notes = page(browser, "notes");
  await browser.tap(() => {
    notes.show();
    notes.close();
    notes.show();
  });
  assert.equal(browser.depth, 1);
  await browser.back();
  assert.deepEqual([notes.asked, browser.depth], [1, 0]);
});

test("without the Navigation API nothing happens", async () => {
  const browser = await app();
  browser.stop();
  window.navigation = undefined;
  browser.stop = browser.pages.followHistory();
  await browser.tap(page(browser, "notes").show);
  assert.equal(browser.depth, 0);
});
