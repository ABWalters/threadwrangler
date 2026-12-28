// The `inbox` event: a machine listens under a name, and each new message sent to that name is
// given out until a chat creates its thread. A client moves its cursor past an event even when
// handling it failed, so an unstarted message is given out again, later each time, with a new
// cursor and event id. While nobody listens nothing is given out: the message waits.
import type { KnownSession } from "@threadwrangler/contract"
import { HubError } from "../errors.ts"
import type { RequestChange } from "../hub/ports.ts"
import type { InboxName, RequestRecord, RequestStore } from "./ports.ts"
import { requestPrompt } from "./requests.ts"

const PREFIX = "inbox:"
export const isInbox = (to: string) => to.startsWith(PREFIX)

const NAME = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,39}$/u
// A listener asks every second or so; one quiet for this long is offline.
const ONLINE_MS = 2 * 60 * 1000
// A name not heard of for this long leaves the picker.
const FORGET_MS = 30 * 24 * 60 * 60 * 1000
const SAVE_EVERY_MS = 30 * 1000
// How long after each delivery an unstarted message is given out again; the last one repeats.
export const REDELIVER_MS = [1, 5, 15, 60].map((minutes) => minutes * 60 * 1000)

export type InboxEvent = {
  eventId: string
  timestamp: string
  data: { request: string; title: string; prompt: string }
}
export type InboxRead = { events: InboxEvent[]; cursor: string; hasMore: boolean }

export class Inbox {
  private last = 0

  constructor(
    private readonly store: RequestStore,
    private readonly now: () => Date,
    private readonly emit: (change: RequestChange) => void,
    private readonly redeliverMs: number[] = REDELIVER_MS,
  ) {}

  // A listener under this name is there now.
  heard(name: string): void {
    if (!NAME.test(name)) {
      throw new HubError("a listener name is 1 to 40 letters, digits, spaces, dots, - or _")
    }
    const now = this.now().getTime()
    const saved = this.store.inboxNames().find((n) => n.name === name)
    if (!saved || now - saved.seenAt >= SAVE_EVERY_MS) this.store.saveInboxName(name, now)
  }

  private names(): InboxName[] {
    const oldest = this.now().getTime() - FORGET_MS
    return this.store.inboxNames().filter((n) => n.seenAt > oldest)
  }

  // The names as the recipient picker lists them.
  recipients(): KnownSession[] {
    return this.names()
      .sort((a, b) => b.seenAt - a.seenAt)
      .map((n) => ({
        id: `${PREFIX}${n.name}`,
        title: n.name,
        directory: "",
        project: "New chat",
        lastSeen: new Date(n.seenAt).toISOString(),
        status: this.now().getTime() - n.seenAt < ONLINE_MS ? "online" : "unknown",
        threads: 0,
        inbox: true,
      }))
  }

  // What the listener of `name` is told after `cursor`, from the messages still waiting.
  read(
    waiting: RequestRecord[],
    name: string,
    cursor: string | null,
    maxEvents?: number,
  ): InboxRead {
    const from = cursor === null ? Number.NaN : Number(cursor)
    // A new listener hears of everything waiting.
    if (!Number.isSafeInteger(from) || from < 0) return { events: [], cursor: "0", hasMore: false }
    const given = waiting
      .filter((r) => r.to === `${PREFIX}${name}`)
      .map((r) => (this.due(r) ? this.give(r) : r))
      .filter((r) => (r.delivery ?? 0) > from)
      .sort((a, b) => (a.delivery ?? 0) - (b.delivery ?? 0))
    const page = given.slice(0, maxEvents ?? given.length)
    return {
      events: page.map(eventOf),
      cursor: String(page.at(-1)?.delivery ?? from),
      hasMore: given.length > page.length,
    }
  }

  private due(r: RequestRecord): boolean {
    if (!r.emittedAt) return true
    const step = Math.min((r.attempts ?? 1) - 1, this.redeliverMs.length - 1)
    const wait = this.redeliverMs[step] as number
    return this.now().getTime() - Date.parse(r.emittedAt) >= wait
  }

  private give(r: RequestRecord): RequestRecord {
    const at = this.now()
    this.last = Math.max(at.getTime(), this.last + 1)
    const given = {
      ...r,
      delivery: this.last,
      attempts: (r.attempts ?? 0) + 1,
      emittedAt: at.toISOString(),
      sentAt: r.sentAt ?? at.toISOString(),
    }
    this.store.write(given)
    if (!r.sentAt) this.emit({ id: r.id, state: "waiting" })
    return given
  }
}

function eventOf(r: RequestRecord): InboxEvent {
  const title = r.subject || r.text.split("\n")[0]?.slice(0, 60) || "New message"
  return {
    eventId: `${r.id}:${r.delivery}`,
    timestamp: r.emittedAt as string,
    data: { request: r.id, title, prompt: requestPrompt(r) },
  }
}
