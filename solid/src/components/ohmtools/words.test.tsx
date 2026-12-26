import { render } from "@solidjs/testing-library";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { Calendar } from "~/components/ui/calendar";
import { centeredToast, toast } from "~/lib/ohmtools/toasts";
import { type Locale, WORDS } from "~/lib/ohmtools/words";
import { AppShell } from "./app-shell";
import { Area } from "./area";
import { Page } from "./page";
import { PageEditor } from "./page-editor";
import { Panel } from "./panel";
import { PopupDialog } from "./popup-dialog";
import { PopupMenu, PopupItem } from "./popup-menu";
import { PopupPopover } from "./popup-popover";
import { PopupQuestion } from "./popup-question";
import { PopupSelect } from "./popup-select";
import { Views } from "./views";

const nothing = () => {};

/** Every part of the design. All the app says itself are numbers, so what has letters comes from the design. */
const Everything = (props: { locale: Locale }) => (
  <AppShell locale={props.locale} title="1" brand="2">
    <Views
      label="3"
      views={[{ value: "4", label: "4" }]}
      value="4"
      onValueChange={nothing}
    />
    <Calendar value="2026-12-10" onValueChange={nothing} />
    <PopupSelect
      title="5"
      options={[]}
      value={undefined}
      onValueChange={nothing}
    />
    <PageEditor title="6" summary="7" fits={false} children="8" />
    <PopupMenu
      open
      title="9"
      trigger={(trigger) => <button {...trigger}>10</button>}
    >
      <PopupItem onSelect={nothing}>11</PopupItem>
    </PopupMenu>
    <PopupPopover
      open
      title="12"
      trigger={(trigger) => <button {...trigger}>13</button>}
    >
      14
    </PopupPopover>
    <Panel
      open
      title="15"
      storageKey="words"
      onClose={nothing}
      onBack={nothing}
      children="16"
    />
    <Page open title="17" onClose={nothing} children="18" />
    <Area
      open
      onClose={nothing}
      title="19"
      section="20"
      onSectionChange={nothing}
      sections={[
        { value: "20", icon: () => <svg />, label: "20", content: () => "21" },
      ]}
    />
    <PopupDialog open page title="22" onCancel={nothing} />
    <PopupQuestion
      open
      title="23"
      action="24"
      onAction={nothing}
      cancel="25"
      onCancel={nothing}
    />
  </AppShell>
);

const SAID = [
  "aria-label",
  "aria-description",
  "aria-roledescription",
  "aria-valuetext",
];

/** All that somebody can read or hear, but what is as short as a day ("Mo") */
function said() {
  const texts = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_ELEMENT,
  );
  const all = new Set<string>();
  while (texts.nextNode()) {
    const one = texts.currentNode as Element;
    if (one.matches("script, style")) continue;
    for (const name of [...SAID, "title", "placeholder", "alt"])
      all.add(one.getAttribute(name) ?? "");
    for (const node of one.childNodes)
      if (node.nodeType === 3) all.add(node.nodeValue!.trim());
  }
  return [...all].filter((text) => /\p{L}{3}/u.test(text)).toSorted();
}

const TOASTS = [toast, centeredToast.top, centeredToast.bottom];

const all = async (locale: Locale) => {
  const texts = new Set<string>();
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    await page.viewport(width, height);
    const app = render(() => <Everything locale={locale} />);
    for (const raise of TOASTS) raise("26", { duration: Infinity });
    await expect.element(page.getByText("26").first()).toBeInTheDocument();
    for (const text of said()) texts.add(text);
    for (const { dismiss } of TOASTS) dismiss();
    app.unmount();
  }
  return texts;
};

afterEach(() => TOASTS.forEach(({ dismiss }) => dismiss()));

test("an app in one language has no name in another one left anywhere", async () => {
  const [german, english] = [await all("de"), await all("en")];
  // `reload` shows only where the toasts fail to load.
  const { locale: _, reload: __, ...words } = WORDS.en;
  for (const word of Object.values(words))
    expect([...english].filter((text) => text.startsWith(word))).not.toEqual(
      [],
    );
  expect([...german].filter((text) => english.has(text))).toEqual([]);
});
