export type Outcome = "processed" | "duplicate" | "conflict";

type Entry = { fingerprint: string; work: Promise<void> };

/* In memory, so it covers one process and forgets on restart. */
export class IdempotencyStore {
  private entries = new Map<string, Entry>();

  async run(id: string, fingerprint: string, handler: () => Promise<void>): Promise<Outcome> {
    const existing = this.entries.get(id);
    if (existing) {
      if (existing.fingerprint !== fingerprint) return "conflict";
      await existing.work;
      return "duplicate";
    }

    // Claim the ID before any await, so a simultaneous delivery sees it.
    const work = Promise.resolve().then(handler);
    this.entries.set(id, { fingerprint, work });
    try {
      await work;
      return "processed";
    } catch (error) {
      // Release the claim so the sender can retry.
      this.entries.delete(id);
      throw error;
    }
  }
}
