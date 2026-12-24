import { describe, expect, it } from "vitest";
import { startApp } from "../helpers.ts";

describe("concurrent delivery", () => {
  it("applies simultaneous deliveries once", async () => {
    let effects = 0;
    const app = await startApp(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
      effects += 1;
    });

    const event = { id: "evt_2", type: "order.created" };
    const results = await Promise.all(Array.from({ length: 10 }, () => app.deliver(event)));

    expect(results.filter((result) => result.status === "processed").length).toBe(1);
    expect(results.filter((result) => result.status === "duplicate").length).toBe(9);
    expect(effects).toBe(1);
    await app.stop();
  });
});
