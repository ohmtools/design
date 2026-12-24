import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";
import { createCovers, ShellContext } from "./shell-context";

/** The frame of an app: header, views, content, panels, exactly one window high. */
export function AppShell(props: {
  /** The app's name, the page's only `<h1>`, for screen readers */
  title: string;
  /** Logo and name at the left of the header */
  brand: JSX.Element;
  /** Buttons at the right of the header, the settings last */
  actions?: JSX.Element;
  children: JSX.Element;
}) {
  const [views, setViews] = createSignal<HTMLElement>();
  const [aside, setAside] = createSignal<HTMLElement>();
  const [covers, setCovers] = createSignal<HTMLElement>();
  const { top, cover } = createCovers();
  return (
    <ShellContext value={{ views, aside, covers, top, cover }}>
      <div class="relative isolate grid h-dvh grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)_auto] compact:grid-cols-[max-content_minmax(0,1fr)_max-content] compact:grid-rows-[auto_minmax(0,1fr)]">
        <header class="contents" inert={top() !== undefined}>
          <h1 class="sr-only">{props.title}</h1>
          <div class="flex h-14 min-w-0 items-center gap-2 pl-4 short:h-12 compact:pl-6">
            {props.brand}
          </div>
          <div
            ref={setViews}
            class="col-span-full row-start-3 flex flex-col gap-3 border-t p-4 empty:hidden compact:col-span-1 compact:col-start-2 compact:row-start-1 compact:flex-row compact:items-center compact:gap-4 compact:border-t-0 compact:px-4 compact:py-0"
          />
          <div class="flex items-center gap-2 pr-2 compact:col-start-3 compact:pr-4">
            {props.actions}
          </div>
        </header>
        <div class="col-span-full row-start-2 flex min-h-0 border-t">
          <main
            inert={top() !== undefined}
            class="relative isolate flex min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto"
          >
            {props.children}
          </main>
          <div ref={setAside} class="flex max-w-1/2 shrink-0" />
        </div>
        <div ref={setCovers} />
      </div>
    </ShellContext>
  );
}
