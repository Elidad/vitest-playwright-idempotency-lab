import { createHmac, timingSafeEqual } from "node:crypto";

export function sign(key: string, body: string): string {
  return createHmac("sha256", key).update(body).digest("hex");
}

export function verify(key: string, body: string, signature: string): boolean {
  const expected = Buffer.from(sign(key, body));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
