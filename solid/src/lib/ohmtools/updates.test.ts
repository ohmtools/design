import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { takeWaiting } from "./newest";
import { askHourly, followUpdates } from "./updates";

type State = ServiceWorkerState;

class Worker extends EventTarget {
  state: State = "installing";
  messages: unknown[] = [];
  postMessage(message: unknown) {
    this.messages.push(message);
  }
  become(...states: State[]) {
    for (const state of states) {
      this.state = state;
      this.dispatchEvent(new Event("statechange"));
    }
  }
}

class Registration extends EventTarget {
  installing: Worker | null = null;
  waiting: Worker | null = null;
  active: Worker | null = null;
  find() {
    const worker = new Worker();
    this.installing = worker;
    this.dispatchEvent(new Event("updatefound"));
    return worker;
  }
  /** Installed, and waiting for its turn */
  finds() {
    const worker = this.find();
    this.installing = null;
    this.waiting = worker;
    worker.become("installed");
    return worker;
  }
  real = () => this as unknown as ServiceWorkerRegistration;
}

const workerIn = (state: State) => Object.assign(new Worker(), { state });

let registration: Registration;
let isAtRest = true;
const offer = vi.fn<(accept: () => void) => void>();
const reload = vi.fn();
const follow = (from?: Worker) =>
  followUpdates(registration.real(), {
    from: from as ServiceWorker | undefined,
    offer,
    isAtRest: () => isAtRest,
    reload,
  });

beforeEach(() => {
  vi.useFakeTimers();
  registration = new Registration();
  isAtRest = true;
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

test("the first worker is no new version, the next one is, each once", () => {
  registration.installing = new Worker();
  const first = registration.installing;
  follow();
  registration.installing = null;
  registration.active = first;
  first.become("installed", "activating", "activated");
  expect(offer).not.toHaveBeenCalled();
  registration.finds();
  expect(offer).toHaveBeenCalledOnce();
  registration.finds();
  expect(offer).toHaveBeenCalledTimes(2);
  expect(reload).not.toHaveBeenCalled();
});

test("one that waits already is offered, one that fails to install is not", () => {
  registration.active = workerIn("activated");
  registration.waiting = workerIn("installed");
  follow();
  expect(offer).toHaveBeenCalledOnce();
  registration.find().become("redundant");
  expect(offer).toHaveBeenCalledOnce();
});

test("one that came without an event is found by looking", () => {
  registration.active = workerIn("activated");
  const look = follow();
  registration.waiting = workerIn("installed");
  look();
  look();
  expect(offer).toHaveBeenCalledOnce();
});

test("accepted, it is let in, and the page is loaded anew once it is active", async () => {
  registration.active = workerIn("activated");
  follow();
  const worker = registration.finds();
  const [accept] = offer.mock.lastCall!;
  accept();
  accept();
  expect(worker.messages).toEqual([{ type: "SKIP_WAITING" }]);
  worker.become("activating");
  await vi.advanceTimersByTimeAsync(0);
  expect(reload).not.toHaveBeenCalled();
  worker.become("activated");
  await vi.runAllTimersAsync();
  expect(reload).toHaveBeenCalledOnce();
});

test("a worker that does not take over holds nobody up for more than 3 s", async () => {
  registration.waiting = workerIn("installed");
  void takeWaiting(registration.real(), reload);
  await vi.advanceTimersByTimeAsync(2900);
  expect(reload).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(200);
  expect(reload).toHaveBeenCalledOnce();
});

test.each([undefined, new Registration().real()])(
  "without one that waits the page is loaded anew at once",
  async (registration) => {
    await takeWaiting(registration, reload);
    expect(reload).toHaveBeenCalledOnce();
  },
);

test("let in by another tab, this one goes along if nothing is lost by it", async () => {
  registration.active = workerIn("activated");
  follow();
  const worker = registration.finds();
  registration.waiting = null;
  worker.become("activating", "activated");
  await vi.runAllTimersAsync();
  expect(reload).toHaveBeenCalledOnce();
});

test("else it is offered here, too, and nothing happens by itself", async () => {
  isAtRest = false;
  registration.active = workerIn("activated");
  follow();
  const worker = registration.finds();
  registration.waiting = null;
  worker.become("activating", "activated");
  isAtRest = true;
  await vi.runAllTimersAsync();
  expect(reload).not.toHaveBeenCalled();
  expect(offer).toHaveBeenCalledTimes(2);
  const [accept] = offer.mock.lastCall!;
  accept();
  await vi.runAllTimersAsync();
  expect(reload).toHaveBeenCalledOnce();
});

test("let in by another tab before this one asked, it is taken or offered here, too", () => {
  registration.active = workerIn("activated");
  follow(registration.active);
  expect(offer).not.toHaveBeenCalled();
  isAtRest = false;
  follow(workerIn("redundant"));
  expect(offer).toHaveBeenCalledOnce();
  expect(reload).not.toHaveBeenCalled();
  isAtRest = true;
  follow(workerIn("redundant"));
  expect(offer).toHaveBeenCalledOnce();
  return vi.waitFor(() => expect(reload).toHaveBeenCalledOnce());
});

test("it is asked for once an hour, only while the app is looked at and online", () => {
  const isSeen = vi.spyOn(document, "visibilityState", "get");
  const isOnline = vi.spyOn(navigator, "onLine", "get");
  isSeen.mockReturnValue("visible");
  isOnline.mockReturnValue(true);
  const ask = vi.fn();
  askHourly(ask);
  const comeBackAfter = (minutes: number) => {
    vi.setSystemTime(Date.now() + minutes * 60_000);
    document.dispatchEvent(new Event("visibilitychange"));
  };
  comeBackAfter(59);
  expect(ask).not.toHaveBeenCalled();
  comeBackAfter(2);
  expect(ask).toHaveBeenCalledOnce();
  comeBackAfter(30);
  expect(ask).toHaveBeenCalledOnce();
  isSeen.mockReturnValue("hidden");
  comeBackAfter(60);
  isSeen.mockReturnValue("visible");
  isOnline.mockReturnValue(false);
  comeBackAfter(1);
  expect(ask).toHaveBeenCalledOnce();
  isOnline.mockReturnValue(true);
  comeBackAfter(1);
  expect(ask).toHaveBeenCalledTimes(2);
  vi.advanceTimersByTime(80 * 60_000);
  expect(ask).toHaveBeenCalledTimes(3);
});

test("it is asked for once an hour, also after the device's clock was set back", () => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
  vi.setSystemTime("2026-10-23T10:00:00Z");
  const ask = vi.fn();
  askHourly(ask);
  vi.setSystemTime("2026-10-21T10:00:00Z");
  vi.advanceTimersByTime(3 * 60 * 60_000);
  expect(ask).toHaveBeenCalled();
});
