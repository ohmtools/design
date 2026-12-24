/** What covers the app: a page, a view on it, a dialog shown as a page, a popup */
export type Layer = "page" | "sub" | "dialog" | "popup";

/**
 * Opens a level of the browser's back and returns what closes it. Call it as soon as something is asked
 * open: browsers skip an entry that comes long after the press.
 */
export type OpenLevel = (
  layer: Layer,
  /** Runs when back has left the level. `false`: it stays open. */
  back: (shownByBrowser: boolean) => boolean,
  /** The number of its opening: of two pages or two popups the later one lies on top. A page's view has the page's. */
  order: number,
) => () => void;

type Level = { layer: Layer; back: (shownByBrowser: boolean) => boolean; order: number };
type Entry = Pick<NavigationHistoryEntry, "key" | "index" | "getState">;
type Address = { url: string; state: unknown };

type Doing =
  | { kind: "resting" }
  | { kind: "waitingForPress" }
  /** The browser is on its way for us. The app may add entries until it is there. */
  | { kind: "travelling"; to: string; isHeard: boolean; added: Address[] }
  /** Going anywhere would call it off. */
  | { kind: "leavingDocument"; untilPress: boolean };

const RESTING: Doing = { kind: "resting" };
const WAITING: Doing = { kind: "waitingForPress" };

/** The browser keeps it with an entry through reloads and other documents, and drops it at `replaceState`. */
const MARK = "ohmtools-level";
const isOurs = (entry: Entry) => entry.getState() === MARK;

const HEIGHT = { page: 0, sub: 0, dialog: 1, popup: 2 };

/** Those that get an entry, bottom to top: with nothing but popups open, back means the app. */
function levelsOf(open: readonly Level[]): readonly Level[] {
  if (open.every((one) => one.layer === "popup")) return [];
  return open.toSorted(
    (one, other) =>
      HEIGHT[one.layer] - HEIGHT[other.layer] ||
      one.order - other.order ||
      Number(one.layer === "sub") - Number(other.layer === "sub"),
  );
}

/** The entry of the app's own that is shown at `index`: this one or the nearest below */
const appEntryAt = (entries: readonly Entry[], index: number) =>
  entries.findLastIndex((one, i) => i <= index && !isOurs(one));

/**
 * Where to go on to from the entry of a closed level: to the next one up if the way came from below and
 * leads to something, else down to what is open.
 */
function wayOn(entries: readonly Entry[], held: readonly string[], from: number, here: number) {
  const isClosed = (one: Entry) => isOurs(one) && !held.includes(one.key);
  if (!entries.slice(here, here + 1).some(isClosed)) return undefined;
  const above = entries.slice(here + 1);
  if (from < here && !above.every(isClosed)) return above[0];
  return entries.slice(0, here).findLast((one) => !isClosed(one));
}

const firesHashchange = (oldURL: string, newURL: string) =>
  oldURL !== newURL && oldURL.split("#")[0] === newURL.split("#")[0];

/**
 * Keeps an entry in the window's history for each open level. A press of back comes in at `arrive`, which
 * asks the levels above to go; `settle` then makes entries and levels the same number again.
 */
export function followBack(browser: Window | undefined): OpenLevel {
  if (!browser?.navigation) return () => () => {};
  const { history, location, navigation, navigator } = browser;
  const here = () => navigation.currentEntry!.index;
  const address = (): Address => ({ url: location.href, state: history.state });

  let doing: Doing = RESTING;
  let open: readonly Level[] = [];
  /** The entries that stand for levels, bottom to top */
  let held: readonly string[] = [];
  /** What the app sees and is to go on seeing wherever we go */
  let seen = address();
  /** The entry the browser has just left, until `popstate` */
  let left: { index: number; url: string } | undefined;
  /** The moves whose `hashchange` the app must not hear */
  let unheard: readonly string[] = [];

  let timer: ReturnType<typeof setTimeout> | undefined;
  // WebKit tells of a reload only in a timer, and a traversal before that would call it off.
  function settleSoon() {
    clearTimeout(timer);
    timer = setTimeout(() => (timer = setTimeout(settle)));
  }

  function settle() {
    if (doing.kind === "travelling" || doing.kind === "leavingDocument") return;
    // WebKit loses it in a tab that has been to another site.
    if (!navigation.currentEntry) return;
    const levels = levelsOf(open);
    held = heldBelow().slice(0, levels.length);
    if (travelOn(here())) return;
    if (doing.kind === "resting" && !levels.slice(held.length).every(addEntry)) doing = WAITING;
  }

  function heldBelow() {
    const above = navigation.entries().slice(here() + 1);
    return held.filter((key) => !above.some((one) => one.key === key));
  }

  function addEntry() {
    // Chromium's back button skips what was added without a press.
    if (!navigator.userActivation.isActive) return false;
    const before = navigation.currentEntry!.key;
    try {
      history.pushState(history.state, "");
    } catch {
      // Safari throws after 100 changes in 30 seconds, Chromium ignores those after 200 in 10.
    }
    const { key } = navigation.currentEntry!;
    if (key === before) return false;
    navigation.updateCurrentEntry({ state: MARK });
    held = [...held, key];
    return true;
  }

  function travelOn(from: number) {
    const entries = navigation.entries();
    const to = wayOn(entries, held, from, here());
    if (!to) return false;
    const isHeard = appEntryAt(entries, to.index) !== appEntryAt(entries, here());
    const travel: Doing = { kind: "travelling", to: to.key, isHeard, added: [] };
    doing = travel;
    // Not to be called off in `navigate`: in WebKit the next back would then leave the app.
    navigation.traverseTo(to.key).committed?.catch(() => {
      if (doing !== travel) return;
      doing = RESTING;
      seen = address();
      settleSoon();
    });
    return true;
  }

  function arrive(event: PopStateEvent) {
    if (!left) return;
    const from = left;
    left = undefined;
    const { key, url } = navigation.currentEntry!;
    const entries = navigation.entries();
    const isBack = here() < from.index;
    const travel = doing.kind === "travelling" && doing.to === key ? doing : undefined;
    const isMoveOfApp = appEntryAt(entries, from.index) !== appEntryAt(entries, here());
    doing = RESTING;
    if (travel?.isHeard ?? isMoveOfApp) seen = address();
    else {
      event.stopImmediatePropagation();
      if (firesHashchange(from.url, url!)) unheard = [...unheard, `${from.url} ${url}`];
      show([seen, ...(travel?.added ?? [])]);
    }
    if (isBack && !travel && askToGo(event.hasUAVisualTransition)) doing = WAITING;
    travelOn(from.index);
    settleSoon();
  }

  /** The first on the entry the browser is at, the others on entries of their own */
  function show([first, ...others]: [Address, ...Address[]]) {
    try {
      if (first.url !== location.href || first.state !== history.state)
        history.replaceState(first.state, "", first.url);
      for (const { state, url } of others) history.pushState(state, "", url);
    } catch {
      // Safari's limit, as in `addEntry`
    }
  }

  /** As many levels as entries were left, and at least one that still waits for its entry */
  function askToGo(shownByBrowser: boolean) {
    const levels = levelsOf(open);
    const isOneWaiting = levels.length > held.length;
    const kept = heldBelow();
    const count = held.length - kept.length || Number(isOneWaiting);
    held = kept;
    for (const level of levels.toReversed().slice(0, count)) if (!level.back(shownByBrowser)) break;
    return count > 0;
  }

  navigation.addEventListener("currententrychange", ({ navigationType, from }) => {
    if (navigationType === "traverse") left = { index: from.index, url: from.url! };
    if (navigationType !== "push" && navigationType !== "replace") return;
    const added = doing.kind === "travelling" ? doing.added : undefined;
    if (added && navigationType === "push") added.push(address());
    else if (added?.length) added.splice(-1, 1, address());
    else seen = address();
    // `replaceState` drops the mark, a link to another place in the document takes it along.
    const keepsMark = navigationType === "replace" && isOurs(from);
    if (isOurs(navigation.currentEntry!) !== keepsMark)
      navigation.updateCurrentEntry({ state: keepsMark ? MARK : null });
  });
  // As this file loads, before the app's: Chromium calls a window's listeners in the order they came.
  browser.addEventListener("popstate", arrive);
  browser.addEventListener("hashchange", (event) => {
    const at = unheard.indexOf(`${event.oldURL} ${event.newURL}`);
    if (at === -1) return;
    event.stopImmediatePropagation();
    unheard = unheard.toSpliced(at, 1);
  });

  const press = () => {
    if (doing.kind === "waitingForPress" || (doing.kind === "leavingDocument" && doing.untilPress))
      doing = RESTING;
    settleSoon();
  };
  browser.addEventListener("pointerup", press, true);
  browser.addEventListener("keydown", press, true);

  navigation.addEventListener("navigate", ({ destination, downloadRequest, navigationType }) => {
    if (destination.sameDocument || typeof downloadRequest === "string") return;
    // A link may turn out to be a download, and then nothing tells.
    doing = { kind: "leavingDocument", untilPress: navigationType !== "reload" };
  });
  navigation.addEventListener("navigateerror", () => {
    // Not yet over: Chromium fires it, too, as the app writes its address during a reload that goes on.
    if (doing.kind === "leavingDocument") doing = { ...doing, untilPress: true };
  });
  browser.addEventListener("pageshow", ({ persisted }) => {
    if (!persisted) return;
    doing = RESTING;
    seen = address();
    settleSoon();
  });

  // After a reload the entry may be that of a page which is open no more.
  settleSoon();

  return (layer, back, order) => {
    const level: Level = { layer, back, order };
    open = [...open, level];
    settleSoon();
    return () => {
      open = open.filter((one) => one !== level);
      settleSoon();
    };
  };
}

export const openLevel = followBack(typeof window === "undefined" ? undefined : window);
