import { button, expect, restingBox, test } from "./demo";

test.use({ scene: "controls" });

test("a day typed over another is the one typed, though the app skips empty ones", async ({
  demo,
}) => {
  test.fail(true, "React writes the old day back between two keys");
  const day = demo.getByLabel("Day");
  await day.fill("2027-02-03");
  await expect(day).toHaveValue("2027-02-03");
  await day.focus();
  await demo.keyboard.type("01052027");
  await expect(day).toHaveValue("2027-01-05", { timeout: 1000 });
});
