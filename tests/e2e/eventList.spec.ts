import { expect, test } from "@playwright/test";
import { startApp } from "../helpers.ts";

test("a repeated event is listed once", async ({ page }) => {
  const app = await startApp();
  const event = { id: "evt_3", type: "order.created" };
  await app.deliver(event);
  await app.deliver(event);

  await page.goto(app.url);
  await expect(page.getByRole("listitem")).toHaveText(["evt_3 order.created"]);
  await app.stop();
});
