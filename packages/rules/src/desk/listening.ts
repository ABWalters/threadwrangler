// Chats that can be sent a new message. A chat's `answers` subscription gives its name; a message
// to it travels over that same subscription, and is given out again until the chat creates its
// thread: a client moves its cursor past an event even when handling it failed. Each time it takes
// a new delivery number. While the chat is offline nothing is given out: the message waits.
import type { KnownSession } from "@threadwrangler/contract"
import type { ListeningChat, RequestRecord, RequestStore } from "./ports.ts"
import { requestPrompt } from "./requests.ts"

export const MAX_CHAT_NAME = 80
// A chat not heard from for this long leaves the picker.
const FORGET_MS = 30 * 24 * 60 * 60 * 1000
const SAVE_EVERY_MS = 30 * 1000
// How long after each delivery an unstarted message is given out again; the last one repeats.
export const REDELIVER_MS = [1, 5, 15, 60].map((minutes) => minutes * 60 * 1000)

// A message as the `answers` subscription of its chat is told of it.
export type RequestDelivery = {
  delivery: number
  event: {
    eventId: string
    timestamp: string
    data: {
      kind: "request"
      request: string
      text: string
      // A message is on no thread yet.
      thread?: never
      batch?: never
      count?: never
    }
  }
}

export type ListeningOptions = {
  store: RequestStore
  now: () => Date
  // A delivery number larger than every one given out so far, shared with the answers.
  ticket: () => number
  redeliverMs?: number[]
}

export class Listening {
  constructor(private readonly options: ListeningOptions) {}

  // The subscription of this chat is there now.
  heard(session: string, name: string): void {
    const title = name.trim().slice(0, MAX_CHAT_NAME)
    if (!title) return
    const now = this.options.now().getTime()
    const saved = this.options.store.chats().find((c) => c.session === session)
    if (!saved || saved.name !== title || now - saved.seenAt >= SAVE_EVERY_MS) {
      this.options.store.saveChat({ session, name: title, seenAt: now })
    }
  }

  chats(): ListeningChat[] {
    const oldest = this.options.now().getTime() - FORGET_MS
    return this.options.store
      .chats()
      .filter((c) => c.seenAt > oldest)
      .sort((a, b) => b.seenAt - a.seenAt)
  }

  find(session: string): ListeningChat | undefined {
    return this.chats().find((c) => c.session === session)
  }

  // The chats as the picker lists them: `known` are those this server can also see itself.
  recipients(known: KnownSession[], live: (session: string) => boolean): KnownSession[] {
    const chats = new Map(this.chats().map((c) => [c.session, c]))
    const named = (s: KnownSession, name: string): KnownSession => ({
      ...s,
      title: name,
      status: live(s.id) ? "online" : s.status,
      listening: true,
    })
    const merged = known.map((s) => {
      const chat = chats.get(s.id)
      chats.delete(s.id)
      return chat ? named(s, chat.name) : s
    })
    const unseen = [...chats.values()].map((c) =>
      named(
        {
          id: c.session,
          title: c.name,
          directory: "",
          project: "Listening chats",
          lastSeen: new Date(c.seenAt).toISOString(),
          status: "unknown",
          // The desk marks the pinned chats when it answers.
          pinned: false,
          threads: 0,
        },
        c.name,
      ),
    )
    return [...unseen, ...merged]
  }

  // The waiting messages for this chat's subscription, each with its delivery number. One whose
  // chat was woken directly is not repeated here.
  deliveries(waiting: RequestRecord[], session: string): RequestDelivery[] {
    return waiting
      .filter((r) => r.to === session && !r.wake?.delivered)
      .map((r) => (this.due(r) ? this.give(r) : r))
      .map((r) => ({
        delivery: r.delivery as number,
        event: {
          eventId: `${r.id}:${r.delivery}`,
          timestamp: r.emittedAt as string,
          data: { kind: "request" as const, request: r.id, text: requestPrompt(r) },
        },
      }))
  }

  private due(r: RequestRecord): boolean {
    if (!r.emittedAt) return true
    const steps = this.options.redeliverMs ?? REDELIVER_MS
    const wait = steps[Math.min((r.attempts ?? 1) - 1, steps.length - 1)] as number
    return this.options.now().getTime() - Date.parse(r.emittedAt) >= wait
  }

  private give(r: RequestRecord): RequestRecord {
    const at = this.options.now().toISOString()
    const given = {
      ...r,
      delivery: this.options.ticket(),
      attempts: (r.attempts ?? 0) + 1,
      emittedAt: at,
      sentAt: r.sentAt ?? at,
    }
    this.options.store.write(given)
    return given
  }
}
