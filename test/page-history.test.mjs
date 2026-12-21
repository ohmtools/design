import assert from "node:assert/strict";
import { test } from "node:test";

// The rules of `lib/ohmtools/page-history.ts` against a browser of a few
// lines: a list of entries, moves that take a moment and the events in the
// order of the HTML standard (`currententrychange`, `popstate`,
// `hashchange`). What only a real browser has (a click's activation, the
// View Transitions) is checked there (specs/app-shell.md, "Back").
class Browser {
  entries = [{ key: "before", url: "https://else.where/", state: null }];
  index = 0;
  serial = 0;
  tapped = false;
  store = {};

  // Loads the app's page; `reload` again on the same entry.
  async load(url) {
    this.entries = [...this.entries.slice(0, this.index + 1), { key: "app", url, state: null }];
    this.index++;
    return this.start();
  }

  async start() {
    const browser = this;
    const listeners = [];
    const add = (type, listener, { signal, capture = false } = {}) => {
      const one = { type, listener, capture };
      listeners.push(one);
      signal?.addEventListener("abort", () => listeners.splice(listeners.indexOf(one), 1));
    };
    this.fire = (type, event = {}) => {
      let stopped = false;
      event.stopImmediatePropagation = () => (stopped = true);
      const all = listeners.filter((one) => one.type === type);
      for (const one of [...all.filter((l) => l.capture), ...all.filter((l) => !l.capture)]) {
        if (!stopped) one.listener(event);
      }
    };
    const shown = (entry) => {
      const index = browser.entries.indexOf(entry);
      return { key: entry.key, url: entry.url, index: index - 1 };
    };
    const change = (state, url, replace) => {
      const now = browser.now;
      const entry = { key: replace ? now.key : `e${++browser.serial}`, state };
      entry.url = url === undefined ? now.url : new URL(url, now.url).href;
      const at = replace ? browser.index : browser.index + 1;
      const from = shown(now);
      browser.entries = [
        ...browser.entries.slice(0, at),
        entry,
        ...(replace ? browser.entries.slice(at + 1) : []),
      ];
      browser.index = at;
      browser.fire("currententrychange", { navigationType: replace ? "replace" : "push", from });
    };
    const define = (name, value) =>
      Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    define("window", { addEventListener: add, navigation: undefined });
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
      addEventListener: add,
      get currentEntry() {
        return shown(browser.now);
      },
      entries: () => browser.entries.slice(1).map(shown),
      traverseTo: (key) => {
        const committed = (async () => {
          await null;
          browser.go(browser.entries.findIndex((entry) => entry.key === key) - browser.index);
        })();
        return { committed, finished: committed };
      },
    };
    // The app's own: a changed fragment is another state to load.
    this.loaded = [];
    window.addEventListener("hashchange", () => browser.loaded.push(location.href));
    this.pages = await import(
      `../shadcn/src/lib/ohmtools/page-history.ts?${(Browser.runs = (Browser.runs ?? 0) + 1)}`
    );
    this.stop = this.pages.followHistory();
    await settled();
    return this;
  }

  get now() {
    return this.entries[this.index];
  }

  // The app was left.
  get gone() {
    return this.index === 0;
  }

  go(by, hasUAVisualTransition = false) {
    if (by === 0) return;
    const from = this.now;
    this.index += by;
    if (this.gone) return;
    const index = this.entries.indexOf(from) - 1;
    const left = { key: from.key, url: from.url, index };
    const newURL = this.now.url;
    this.fire("currententrychange", { navigationType: "traverse", from: left });
    this.fire("popstate", { state: this.now.state, hasUAVisualTransition });
    if (new URL(from.url).hash !== new URL(newURL).hash) {
      this.fire("hashchange", { oldURL: from.url, newURL });
    }
  }

  async back(seen) {
    this.go(-1, seen);
    await settled();
  }

  async forward() {
    this.go(1);
    await settled();
  }

  async tap(action = () => {}) {
    this.tapped = true;
    this.fire("pointerup");
    action();
    await settled();
    this.tapped = false;
  }

  // Our entries up to the current one.
  get depth() {
    return this.index - 1;
  }
}

const settled = () => new Promise((done) => setTimeout(done, 5));

// A page the app shows: `close()` as its arrow, `log` for what back did.
function page(browser, name, layer = "page", { stays = false } = {}) {
  const it = { open: false, asked: 0, seen: undefined };
  it.show = () => {
    it.open = true;
    it.closed = browser.pages.openLevel(layer, (seen) => {
      it.asked++;
      it.seen = seen;
      if (!stays) it.close();
    });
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
  assert.deepEqual([notes.open, notes.asked, browser.depth, browser.gone], [false, 1, 0, false]);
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
  assert.deepEqual([section.open, settings.open, browser.depth], [false, true, 1]);
  await browser.tap(section.show);
  // Both at once, by the app.
  await browser.tap(() => {
    section.close();
    settings.close();
  });
  assert.equal(browser.depth, 0);
  assert.equal(settings.asked, 0);
});

test("back over two levels at once closes both, the upper one first", async () => {
  const browser = await app();
  const order = [];
  const levels = ["page", "sub"].map((layer) => {
    const close = browser.pages.openLevel(layer, () => {
      order.push(layer);
      close();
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
  await null;
  await null;
  await browser.tap(notes.show);
  assert.deepEqual([notes.open, notes.asked, browser.depth], [true, 0, 1]);
  await browser.back();
  assert.deepEqual([notes.open, browser.depth, browser.gone], [false, 0, false]);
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

test("a page that stays gets a new entry, with the next tap", async () => {
  const browser = await app();
  const dialog = page(browser, "dialog", "dialog", { stays: true });
  await browser.tap(dialog.show);
  browser.tapped = true;
  await browser.back();
  assert.deepEqual([dialog.open, dialog.asked, browser.depth], [true, 1, 0]);
  await browser.tap();
  assert.equal(browser.depth, 1);
  await browser.back();
  assert.deepEqual([dialog.asked, browser.gone], [2, false]);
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
    // An app writes its state, over ours: `null`.
    history.replaceState(null, "", "#new");
    if (way === "arrow") await browser.tap(measure.close);
    if (way === "back") await browser.back();
    if (way === "reload") await browser.start();
    assert.deepEqual([way, browser.depth, location.href], [way, 0, "https://app/#new"]);
    // The app never hears of the address in between.
    assert.deepEqual([way, browser.loaded], [way, []]);
    // Newer than the entry ahead, which "forward" passes.
    history.replaceState(null, "", "#newer");
    await browser.forward();
    assert.deepEqual([browser.depth, location.href], [0, "https://app/#newer"]);
    assert.deepEqual(browser.loaded, []);
  }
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

test("the app's own entries and states stay as they are", async () => {
  const browser = await app();
  history.replaceState({ mine: 1 }, "");
  const notes = page(browser, "notes");
  await browser.tap(notes.show);
  assert.deepEqual(history.state, { mine: 1 });
  // An entry of the app's on top of the page's.
  history.pushState({ mine: 2 }, "", "#there");
  await browser.tap(notes.close);
  assert.deepEqual([history.state, browser.now.url], [{ mine: 2 }, "https://app/#there"]);
  // Back from it: over the closed page's entry, too.
  await browser.back();
  assert.deepEqual([browser.depth, history.state], [0, { mine: 1 }]);
  assert.equal(notes.asked, 0);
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
