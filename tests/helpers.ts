import { randomBytes } from "node:crypto";
import type { AddressInfo } from "node:net";
import { createApp, type WebhookEvent } from "../src/server.ts";
import { sign } from "../src/signature.ts";

export async function startApp(handler?: (event: WebhookEvent) => Promise<void>) {
  const key = randomBytes(32).toString("hex");
  const server = createApp({ key, handler });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  async function deliver(event: WebhookEvent, signature?: string) {
    const body = JSON.stringify(event);
    const response = await fetch(`${url}/webhooks`, {
      method: "POST",
      headers: { signature: signature ?? sign(key, body) },
      body,
    });
    return { code: response.status, ...((await response.json()) as { status?: string }) };
  }

  async function stop() {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }

  return { url, deliver, stop };
}
