import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { toast } from "./toasts";
import { keepOffline } from "./updates";

vi.mock("./toasts", () => ({ toast: vi.fn() }));

beforeEach(() => vi.useFakeTimers({ toFake: ["setTimeout"] }));
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

const WAITING = { waiting: {} } as ServiceWorkerRegistration;
const NOTHING = {} as ServiceWorkerRegistration;

/** What the plugin and the browser report, then the look a while later */
function register(
  registration: ServiceWorkerRegistration,
  { isTold = false, isFirst = false } = {},
) {
  vi.spyOn(navigator.serviceWorker, "controller", "get").mockReturnValue(
    isFirst ? null : (new EventTarget() as ServiceWorker),
  );
  const skipWaiting = vi.fn(async () => {});
  keepOffline(
    ({ onNeedRefresh, onRegisteredSW }) => {
      queueMicrotask(() => {
        onRegisteredSW("sw.js", registration);
        if (isTold) onNeedRefresh();
      });
      return skipWaiting;
    },
    (key) => key,
  );
  return { skipWaiting, later: () => vi.runAllTimersAsync() };
}

it("a new version is offered once, also where the browser says nothing about it", async () => {
  await register(WAITING, { isTold: true }).later();
  expect(toast).toHaveBeenCalledOnce();
  await register(WAITING).later();
  expect(toast).toHaveBeenCalledTimes(2);
});

it("the first version and none are not offered", async () => {
  await register(WAITING, { isFirst: true }).later();
  await register(NOTHING).later();
  expect(toast).not.toHaveBeenCalled();
});

it("takes over only when the person wants it", async () => {
  const { skipWaiting, later } = register(WAITING, { isTold: true });
  await later();
  expect(skipWaiting).not.toHaveBeenCalled();
  const [title, options] = vi.mocked(toast).mock.lastCall!;
  expect(title).toBe("updateReady");
  const { label, onAction } = options!.action as {
    label: string;
    onAction: () => void;
  };
  expect(label).toBe("reload");
  onAction();
  expect(skipWaiting).toHaveBeenCalledOnce();
});
