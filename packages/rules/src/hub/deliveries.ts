// What the `answers` subscriptions need from the batches: the delivery numbers that are their
// cursor, and which threads still hold a batch a subscription could be told of. Every check of
// every subscription asks, so the hub does not read all of its threads each time.
import type { Batch } from "@threadwrangler/contract"
import type { HubStore } from "./ports.ts"

// A nudge nobody read is forgotten after this long.
const NUDGE_OPEN_MS = 24 * 60 * 60 * 1000

export class Deliveries {
  private last = 0
  // Built on first use: a hub may be woken often for things that need none of this.
  private threads: Set<string> | undefined

  constructor(
    private readonly store: HubStore,
    private readonly now: () => Date,
    private readonly failed: (thread: string, cause: unknown) => void,
  ) {}

  // The next delivery number: the time, and never one given out before.
  next(): number {
    this.last = Math.max(this.now().getTime(), this.last + 1)
    return this.last
  }

  saved(batch: Batch): void {
    this.threads?.add(batch.thread)
  }

  // Every batch still waiting to be routed or read.
  open(): Batch[] {
    this.threads ??= new Set(this.store.listIds())
    return [...this.threads].flatMap((thread) => {
      try {
        const open = this.store.has(thread)
          ? this.store.readBatches(thread).filter((b) => this.isOpen(b))
          : []
        if (open.length === 0) this.threads?.delete(thread)
        return open
      } catch (error) {
        this.failed(thread, error)
        this.threads?.delete(thread)
        return []
      }
    })
  }

  private isOpen(b: Batch): boolean {
    if (b.state === "held" || b.state === "undelivered") return !b.nudge
    if (b.state !== "sent" || b.pickedAt || b.wake?.via !== "event") return false
    return !b.nudge || this.now().getTime() - Date.parse(b.at) < NUDGE_OPEN_MS
  }
}
