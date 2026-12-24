import { describe, expect, it } from "vitest";
import { startApp } from "../helpers.ts";

const event = { id: "evt_1", type: "order.created" };

describe("duplicate delivery", () => {
  it("applies a repeated event once", async () => {
    let effects = 0;
    const app = await startApp(async () => { effects += 1; });
    expect(await app.deliver(event)).toEqual({ code: 200, status: "processed" });
    expect(await app.deliver(event)).toEqual({ code: 200, status: "duplicate" });
    expect(effects).toBe(1);
    await app.stop();
  });

  it("rejects the same ID with a different body", async () => {
    const app = await startApp();
    await app.deliver(event);
    expect((await app.deliver({ ...event, type: "order.cancelled" })).code).toBe(409);
    await app.stop();
  });

  it("rejects a bad signature", async () => {
    const app = await startApp();
    expect((await app.deliver(event, "wrong")).code).toBe(401);
    await app.stop();
  });

  it("allows a retry after a failed attempt", async () => {
    let attempts = 0;
    const app = await startApp(async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("temporary");
    });
    expect((await app.deliver(event)).code).toBe(500);
    expect((await app.deliver(event)).status).toBe("processed");
    await app.stop();
  });
});
