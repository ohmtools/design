import { vi } from "vitest";
import { followBack, type OpenLevel } from "../page-history";

type Entry = {
  key: string;
  url: string;
  state: unknown;
  mark: unknown;
  doc: number;
};
type Listener = (event: object) => void;

export const settled = () => vi.runAllTimersAsync();

/**
 * A tab with one entry of another site. Fires the events in the order of the HTML standard and of
 * Chromium: `navigate`, `currententrychange`, `popstate`, `hashchange`. Needs fake timers.
 */
export class FakeBrowser {
  entries: Entry[] = [
    {
      key: "before",
      url: "https://else.where/",
      state: null,
      mark: undefined,
      doc: 0,
    },
  ];
  index = 0;
  tapped = false;
  hasNavigation = true;
  /** WebKit in a tab that has been to another site */
  hasLostItsPlace = false;
  keepsLeftDocuments = false;
  /** While it is, a `hashchange` waits for `idle()`. */
  busy = false;
  late: (() => void)[] = [];
  reloading = false;
  travelling = false;
  /** How often it was sent somewhere by script */
  travels = 0;
  /** What the app hears of */
  loaded: string[] = [];
  heard: unknown[] = [];

  window!: Window;
  openLevel!: OpenLevel;
  fire!: (type: string, event?: object) => void;
  private serial = 0;
  private doc = 0;

  static async at(url = "https://app/") {
    const browser = new FakeBrowser();
    await browser.load(url);
    return browser;
  }

  get now() {
    return this.entries[this.index]!;
  }

  get depth() {
    return this.index - 1;
  }

  get gone() {
    return this.index === 0;
  }

  get history() {
    return this.window.history;
  }

  get location() {
    return this.window.location;
  }

  async load(url: string, { replace = false } = {}) {
    const doc = ++this.serial;
    const key = replace ? this.now.key : `doc${doc}`;
    if (!replace) this.index++;
    this.entries = [
      ...this.entries.slice(0, this.index),
      { key, url, state: null, mark: undefined, doc },
    ];
    await this.start();
  }

  /** A new document on the entry shown, as after a reload */
  async start() {
    this.open();
    await settled();
  }

  private open() {
    this.doc = this.now.doc;
    // Called in the order they came, captured or not, as in Chromium.
    let listeners: { type: string; listener: Listener }[] = [];
    const target = {
      addEventListener: (type: string, listener: Listener) =>
        void listeners.push({ type, listener }),
      removeEventListener: (type: string, listener: Listener) =>
        void (listeners = listeners.filter(
          (one) => one.type !== type || one.listener !== listener,
        )),
    };
    this.fire = (type, event = {}) => {
      let stopped = false;
      Object.assign(event, {
        stopImmediatePropagation: () => (stopped = true),
      });
      for (const one of listeners)
        if (one.type === type && !stopped) one.listener(event);
    };
    const now = () => this.now;
    const shown = (entry: Entry) => this.shown(entry);
    const isTapped = () => this.tapped;
    const isLost = () => this.hasLostItsPlace;
    this.window = {
      ...target,
      history: {
        get state() {
          return now().state;
        },
        pushState: (state: unknown, _: string, url?: string) =>
          this.change("push", state, url),
        replaceState: (state: unknown, _: string, url?: string) =>
          this.change("replace", state, url),
      },
      location: {
        get href() {
          return now().url;
        },
      },
      navigator: {
        userActivation: {
          get isActive() {
            return isTapped();
          },
        },
      },
      navigation: this.hasNavigation && {
        ...target,
        get currentEntry() {
          return isLost() ? null : shown(now());
        },
        entries: () => this.entries.slice(1).map(shown),
        updateCurrentEntry: ({ state }: { state: unknown }) => {
          this.now.mark = structuredClone(state);
          this.fire("currententrychange", {
            navigationType: null,
            from: this.shown(this.now),
          });
        },
        traverseTo: (key: string) => this.traverseTo(key),
      },
    } as unknown as Window;
    this.openLevel = followBack(this.window);
    this.loaded = [];
    this.heard = [];
    this.window.addEventListener("hashchange", () =>
      this.loaded.push(this.location.href),
    );
    this.window.addEventListener("popstate", ({ state }) =>
      this.heard.push(state),
    );
  }

  /** Leaves the entry as it is now: a replaced one is in the list no more. */
  private shown(entry: Entry) {
    const { key, url, mark } = entry;
    const index = () => Math.max(-1, this.entries.indexOf(entry) - 1);
    return {
      key,
      url,
      getState: () => mark,
      get index() {
        return index();
      },
    };
  }

  // `pushState` and `replaceState` drop the entry's state of the Navigation API, a link takes it along.
  private change(
    navigationType: "push" | "replace",
    state: unknown,
    url = this.now.url,
    mark: unknown = undefined,
  ) {
    const replace = navigationType === "replace";
    // Chromium's: the reload goes on all the same.
    if (this.reloading) this.fire("navigateerror");
    this.fire("navigate", {
      destination: { sameDocument: true },
      navigationType,
    });
    const { now } = this;
    const from = this.shown(now);
    const entry: Entry = {
      key: replace ? now.key : `e${++this.serial}`,
      url: new URL(url, now.url).href,
      state: structuredClone(state),
      mark,
      doc: now.doc,
    };
    const at = replace ? this.index : this.index + 1;
    this.entries = [
      ...this.entries.slice(0, at),
      entry,
      ...(replace ? this.entries.slice(at + 1) : []),
    ];
    this.index = at;
    this.fire("currententrychange", { navigationType, from });
  }

  private traverseTo(key: string) {
    this.reloading = false;
    this.travelling = true;
    this.travels++;
    const committed = (async () => {
      // Longer than the shell's own timers
      await new Promise((done) => setTimeout(done, 10));
      this.travelling = false;
      const at = this.entries.findIndex((entry) => entry.key === key);
      if (at === -1 || this.reloading) throw new Error("AbortError");
      this.go(at - this.index);
    })();
    return { committed, finished: committed };
  }

  go(by: number, hasUAVisualTransition = false) {
    if (by === 0) return;
    const from = this.now;
    this.index += by;
    if (this.gone) return;
    if (this.now.doc !== this.doc) {
      this.navigateAway("traverse");
      if (!this.keepsLeftDocuments) this.open();
      return;
    }
    if (from.doc !== this.doc) {
      this.fire("pageshow", { persisted: true });
      return;
    }
    const newURL = this.now.url;
    this.fire("currententrychange", {
      navigationType: "traverse",
      from: this.shown(from),
    });
    this.fire("popstate", { state: this.now.state, hasUAVisualTransition });
    const [before, after] = [from.url, newURL].map((url) => url.split("#")[0]);
    if (before === after && from.url !== newURL) {
      const tell = () => this.fire("hashchange", { oldURL: from.url, newURL });
      if (this.busy) this.late.push(tell);
      else tell();
    }
  }

  async move(by: number, shownByBrowser = false) {
    this.go(by, shownByBrowser);
    await settled();
  }

  back(shownByBrowser = false) {
    return this.move(-1, shownByBrowser);
  }

  forward() {
    return this.move(1);
  }

  /** A link to another place in the same document */
  follow(url: string) {
    const oldURL = this.now.url;
    this.change("push", null, url, this.now.mark);
    this.fire("popstate", { state: null });
    this.fire("hashchange", { oldURL, newURL: this.now.url });
  }

  /** Until the browser is on its way for the shell */
  async untilTravelling() {
    while (!this.travelling && vi.getTimerCount() > 0)
      await vi.advanceTimersToNextTimerAsync();
    if (!this.travelling)
      throw new Error("the browser has not been sent anywhere");
  }

  /** The browser follows a link after the handlers and their microtasks. */
  async tap(
    action: () => void = () => {},
    { by = "pointerup", link }: { by?: string; link?: string } = {},
  ) {
    this.tapped = true;
    this.fire(by);
    action();
    for (let i = 0; i < 9; i++) await Promise.resolve();
    if (link) this.follow(link);
    await settled();
    this.tapped = false;
  }

  /** The app reloads or a link leads out of it; it takes a while. WebKit tells of it in a timer. */
  leave(navigationType: "reload" | "push", { asWebKit = false } = {}) {
    this.reloading = true;
    if (asWebKit) setTimeout(() => this.navigateAway(navigationType), 1);
    else this.navigateAway(navigationType);
  }

  private navigateAway(navigationType: "reload" | "push" | "traverse") {
    const destination = { sameDocument: false };
    this.fire("navigate", { destination, navigationType });
  }

  stopReload() {
    this.reloading = false;
    this.fire("navigateerror");
  }

  idle() {
    this.busy = false;
    for (const tell of this.late.splice(0)) tell();
  }
}
