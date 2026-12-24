import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { sign, verify } from "../../src/signature.ts";

const key = randomBytes(32).toString("hex");

describe("signature", () => {
  it("accepts the signed body", () => {
    expect(verify(key, "sample", sign(key, "sample"))).toBe(true);
  });

  it("rejects a changed body", () => {
    expect(verify(key, "changed", sign(key, "sample"))).toBe(false);
  });

  it("rejects a missing signature", () => {
    expect(verify(key, "sample", "")).toBe(false);
  });
});
