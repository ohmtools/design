import { expect, mock, test } from "bun:test";

mock.module("react", () => ({ useSyncExternalStore: () => {} }));
const { COMPACT_QUERY, SHORT_QUERY, WIDE_QUERY } = await import("../steps.ts");

test("the steps are the variants of the stylesheet", async () => {
  const css = await Bun.file(
    new URL("../../../styles/ohmtools.css", import.meta.url),
  ).text();
  expect(css).toContain(`@media ${COMPACT_QUERY} {`);
  expect(css).toContain(`@custom-variant wide (@media ${WIDE_QUERY});`);
  expect(css).toContain(`@custom-variant short (@media ${SHORT_QUERY});`);
});
