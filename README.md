# Idempotent Webhook Test Harness

A minimal webhook receiver that processes each event once, tested with Vitest and Playwright.

## Run it

You need Node 22.18 or newer.

```bash
npm install
npm test
npx playwright install chromium
npm run test:e2e
```

## What it shows

* A repeated event ID has no second effect
* Simultaneous deliveries produce one result
* The same ID with a different body is rejected
* A bad signature is rejected
* A failed attempt can be retried
* Tests generate their own signing key at run time, so none is committed

## Limits

This is a teaching example. Claims live in memory, so they cover one process and vanish on restart. A production receiver would keep them in a shared database with a unique constraint, expire old entries and check how old each message is.
