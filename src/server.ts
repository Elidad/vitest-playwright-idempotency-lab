import { createHash, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { pathToFileURL } from "node:url";
import { IdempotencyStore } from "./idempotencyStore.ts";
import { verify } from "./signature.ts";

export type WebhookEvent = { id: string; type: string };

type Options = { key: string; handler?: (event: WebhookEvent) => Promise<void> };

const MAX_BYTES = 10_000;

export function createApp({ key, handler = async () => {} }: Options) {
  const store = new IdempotencyStore();
  const processed: WebhookEvent[] = [];

  return createServer(async (request, response) => {
    try {
      if (request.method === "GET" && request.url === "/") {
        const page = await readFile(new URL("./page.html", import.meta.url));
        response.writeHead(200, { "content-type": "text/html" }).end(page);
      } else if (request.method === "GET" && request.url === "/events") {
        send(response, 200, processed);
      } else if (request.method === "POST" && request.url === "/webhooks") {
        await receive(request, response);
      } else {
        send(response, 404, { error: "not found" });
      }
    } catch {
      send(response, 500, { error: "processing failed" });
    }
  });

  async function receive(request: IncomingMessage, response: ServerResponse) {
    const body = await readBody(request);
    if (body === null) return send(response, 413, { error: "body too large" });

    if (!verify(key, body, String(request.headers["signature"] ?? ""))) {
      return send(response, 401, { error: "bad signature" });
    }

    const event = parse(body);
    if (!event) return send(response, 400, { error: "invalid event" });

    const fingerprint = createHash("sha256").update(body).digest("hex");
    const outcome = await store.run(event.id, fingerprint, async () => {
      await handler(event);
      processed.push(event);
    });
    send(response, outcome === "conflict" ? 409 : 200, { status: outcome });
  }
}

async function readBody(request: IncomingMessage): Promise<string | null> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= MAX_BYTES) chunks.push(chunk);
  }
  return size > MAX_BYTES ? null : Buffer.concat(chunks).toString("utf8");
}

function parse(body: string): WebhookEvent | null {
  try {
    const { id, type } = JSON.parse(body) ?? {};
    return typeof id === "string" && id && typeof type === "string" ? { id, type } : null;
  } catch {
    return null;
  }
}

function send(response: ServerResponse, status: number, data: unknown) {
  response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(data));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const key = process.env.WEBHOOK_KEY ?? randomBytes(32).toString("hex");
  createApp({ key }).listen(3000, "127.0.0.1", () => console.log("http://127.0.0.1:3000"));
}
