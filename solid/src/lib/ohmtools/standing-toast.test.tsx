import { render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, it, vi } from "vitest";
import { AppShell } from "~/components/ohmtools/app-shell";
import { everythingLate } from "./late";
import { createStandingToast } from "./standing-toast";
import { toast } from "./toasts";

afterEach(() => {
  toast.dismiss();
  flush();
});

const TITLES = { de: "Neue Version", en: "New version" };
const says = (text: string) => () => screen.queryByText(text) !== null;

async function renderToast() {
  const [language, setLanguage] = createSignal<"de" | "en">("de");
  let raise!: (onAction: () => void) => () => void;
  render(() => {
    raise = createStandingToast("standing", (onAction: () => void) => ({
      title: TITLES[language()],
      action: { label: "Go", onAction },
    }));
    return (
      <AppShell locale={language()} title="Kit" brand="Kit">
        <p>Text</p>
      </AppShell>
    );
  });
  await everythingLate();
  flush();
  const speak = (language: "de" | "en") => {
    setLanguage(language);
    flush();
  };
  return { raise, speak };
}

it("follows the language, once, and still does its work", async () => {
  const work = vi.fn();
  const { raise, speak } = await renderToast();
  raise(work);
  await expect.poll(says(TITLES.de)).toBe(true);
  speak("en");
  await expect.poll(says(TITLES.en)).toBe(true);
  expect(says(TITLES.de)()).toBe(false);
  expect(toast.toasts()).toHaveLength(1);
  screen.getByRole("button", { name: "Go" }).click();
  await expect.poll(() => toast.toasts()).toHaveLength(0);
  expect(work).toHaveBeenCalledOnce();
  speak("de");
  expect(toast.toasts()).toHaveLength(0);
});

it("wiped away it does not come back with another language, only when it is raised again", async () => {
  const { raise, speak } = await renderToast();
  raise(() => {});
  await expect.poll(says(TITLES.de)).toBe(true);
  toast.dismiss("standing");
  flush();
  speak("en");
  expect(toast.toasts()).toHaveLength(0);
  raise(() => {});
  await expect.poll(says(TITLES.en)).toBe(true);
});

it("taken back it gives way to what it had taken the place of, but not what was raised since", async () => {
  const { raise } = await renderToast();
  const [first, second, third] = [vi.fn(), vi.fn(), vi.fn()];
  const work = async () => {
    await expect.poll(says(TITLES.de)).toBe(true);
    screen.getByRole("button", { name: "Go" }).click();
    flush();
  };
  raise(first);
  flush();
  const takeBack = raise(second);
  flush();
  takeBack();
  flush();
  await work();
  expect([first, second].map((one) => one.mock.calls.length)).toEqual([1, 0]);
  const takeBackLater = raise(second);
  flush();
  raise(third);
  flush();
  takeBackLater();
  flush();
  await work();
  expect(third).toHaveBeenCalledOnce();
  raise(second)();
  flush();
  await expect.poll(() => toast.toasts()).toHaveLength(0);
});

it("taken back while another stands over it, it does not come again when that one goes", async () => {
  const { raise } = await renderToast();
  const takeBack = raise(() => {});
  flush();
  const takeBackOther = raise(() => {});
  flush();
  takeBack();
  takeBackOther();
  flush();
  await expect.poll(() => toast.toasts()).toHaveLength(0);
});

it("tells its own `onDismiss` when it goes, as every toast does", async () => {
  const onDismiss = vi.fn();
  let raise!: (given: undefined) => () => void;
  render(() => {
    raise = createStandingToast("standing", () => ({
      title: TITLES.en,
      onDismiss,
    }));
    return (
      <AppShell locale="en" title="Kit" brand="Kit">
        <p>Text</p>
      </AppShell>
    );
  });
  await everythingLate();
  flush();
  raise(undefined);
  await expect.poll(says(TITLES.en)).toBe(true);
  toast.dismiss("standing");
  await expect.poll(() => toast.toasts()).toHaveLength(0);
  expect(onDismiss).toHaveBeenCalledOnce();
});
