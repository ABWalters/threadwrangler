// "Start a thread" requests: a message from Home, held for a few seconds (undo), then sent: a
// listening chat is told on its subscription (listening.ts), another is woken directly. The chat
// answers by calling create_thread with the request id, which links the new thread.

import { HubError, notFound } from "../errors.ts"
import { eventId } from "../hub/ids.ts"
import type { RequestChange, WakeResult, Waker } from "../hub/ports.ts"
import type { RequestRecord, RequestStore } from "./ports.ts"

export const MAX_REQUEST_TEXT = 8000
export const MAX_SUBJECT = 120

export type RequestsOptions = {
  store: RequestStore
  wake?: Waker
  // Whether the chat's subscription is there now, and whether it ever gave its name.
  live: (session: string) => boolean
  listens: (session: string) => boolean
  holdMs: () => number
  graceMs: number
  emit: (change: RequestChange) => void
  now: () => Date
}

export class Requests {
  private readonly holds = new Map<string, ReturnType<typeof setTimeout>>()
  private readonly sending = new Set<Promise<void>>()
  private last = 0

  constructor(private readonly options: RequestsOptions) {}

  all(): RequestRecord[] {
    return this.options.store.all().sort((a, b) => a.at.localeCompare(b.at))
  }

  get(id: string): RequestRecord | undefined {
    return this.all().find((r) => r.id === id)
  }

  // The recipient the user last sent a request to, for the To default.
  lastRecipient(): string | null {
    return (
      this.all()
        .filter((r) => r.state !== "undone")
        .at(-1)?.to ?? null
    )
  }

  // Stores the request and holds it for holdMs. The caller has checked `to`. With `id`, one the
  // viewer made: the same id again gets the request already stored.
  submit(input: {
    id?: string
    to: string
    text: string
    subject?: string
    images?: string[]
  }): RequestRecord {
    const text = input.text.trim()
    const images = input.images ?? []
    if (!text && images.length === 0) throw new HubError("write a message first")
    if (text.length > MAX_REQUEST_TEXT) {
      throw new HubError(`the message is longer than ${MAX_REQUEST_TEXT} characters`)
    }
    const subject = (input.subject ?? "").trim()
    if (subject.length > MAX_SUBJECT) {
      throw new HubError(`the subject is longer than ${MAX_SUBJECT} characters`)
    }
    const { store, now, holdMs, emit } = this.options
    this.last = Math.max(now().getTime(), this.last + 1)
    const at = new Date(this.last)
    const record: RequestRecord = {
      id: input.id ?? `req_${eventId(at)}`,
      at: at.toISOString(),
      holdUntil: new Date(at.getTime() + holdMs()).toISOString(),
      state: "held",
      to: input.to,
      subject,
      text,
      ...(images.length > 0 ? { images } : {}),
      wake: null,
    }
    store.write(record)
    emit({ id: record.id, state: "held" })
    this.hold(record.id)
    return record
  }

  // The request a viewer's id already made, if any; an id the user took back is refused.
  repeat(id: string): RequestRecord | undefined {
    if (!/^req_[0-9A-HJKMNP-TV-Z]{26}$/.test(id)) throw new HubError(`"${id}" is not a request id`)
    const record = this.get(id)
    if (record?.state === "undone") throw new HubError(`request "${id}" was undone`, 409)
    return record
  }

  // Removes a request that is still in its hold. Nothing is sent.
  undo(id: string): void {
    const record = this.need(id)
    if (record.state === "undone") return
    const { now, graceMs, store, emit } = this.options
    const over = now().getTime() - graceMs >= Date.parse(record.holdUntil)
    if (record.state !== "held" || over) {
      throw new HubError(`request "${id}" was already sent; it can no longer be undone`, 409)
    }
    this.cancel(id)
    store.write({ ...record, state: "undone" })
    emit({ id, state: "undone" })
  }

  // Sends a request that was not delivered, or has waited with no thread, again now. `to`
  // moves it to another recipient (the caller has checked it).
  retry(id: string, to?: string): Promise<void> {
    const record = this.need(id)
    if (record.state !== "undelivered" && record.state !== "waiting") {
      throw new HubError(
        `request "${id}" is ${record.state}; only an undelivered or waiting one can be sent again`,
        409,
      )
    }
    const { delivery: _delivery, attempts: _attempts, emittedAt: _emittedAt, ...rest } = record
    this.options.store.write({ ...rest, to: to ?? record.to })
    return this.send(id)
  }

  // The request an agent names in create_thread. Throws when it cannot start a thread.
  check(id: string): RequestRecord {
    const record = this.get(id)
    if (!record) throw new HubError(`no request "${id}"; pass the request id from the message`, 404)
    if (record.state === "started") {
      throw new HubError(
        `request "${id}" already started thread "${record.thread}"; use that thread`,
        409,
      )
    }
    if (record.state === "undone") {
      throw new HubError(`request "${id}" was withdrawn by the user; do not start it`, 409)
    }
    return record
  }

  start(id: string, thread: string): void {
    const record = this.need(id)
    this.cancel(id)
    this.options.store.write({ ...record, state: "started", thread })
    this.options.emit({ id, state: "started", thread })
  }

  // When the next hold ends, for a runtime whose timers can be lost.
  nextDue(): number | undefined {
    const due = this.all()
      .filter((r) => r.state === "held")
      .map((r) => Date.parse(r.holdUntil) + this.options.graceMs)
    return due.length ? Math.min(...due) : undefined
  }

  // Sends every request whose hold is over.
  async runDue(): Promise<void> {
    const cutoff = this.options.now().getTime() - this.options.graceMs
    for (const record of this.all()) {
      if (record.state === "held" && Date.parse(record.holdUntil) <= cutoff) {
        await this.send(record.id)
      }
    }
  }

  // Sends every request still held when the process stopped, and waits for the wakes.
  async flushHeld(): Promise<void> {
    for (const record of this.all()) {
      if (record.state === "held") void this.send(record.id)
    }
    while (this.sending.size > 0) await Promise.all([...this.sending])
  }

  private hold(id: string): void {
    const delay = Math.max(0, this.options.holdMs() + this.options.graceMs)
    this.holds.set(
      id,
      setTimeout(() => void this.send(id), delay),
    )
  }

  private cancel(id: string): void {
    const timer = this.holds.get(id)
    if (timer) clearTimeout(timer)
    this.holds.delete(id)
  }

  private send(id: string): Promise<void> {
    this.cancel(id)
    const sent = this.deliver(id).finally(() => this.sending.delete(sent))
    this.sending.add(sent)
    return sent
  }

  private async deliver(id: string): Promise<void> {
    const record = this.get(id)
    if (!record || !["held", "undelivered", "waiting"].includes(record.state)) return
    const { store, emit, now, wake: waker } = this.options
    // A live subscription delivers it; there is no need to wake.
    if (this.options.live(record.to) && this.options.listens(record.to)) {
      this.await(record)
      return
    }
    let wake: WakeResult = { delivered: false, reason: "this server cannot wake a session" }
    try {
      if (waker)
        wake = await waker(record.to, requestPrompt(record), `msg_${record.id}_${record.to}`)
    } catch (error) {
      wake = { delivered: false, reason: (error as Error).message }
    }
    // The session may have created the thread while the wake was in flight.
    const fresh = this.get(id)
    if (!fresh || fresh.state === "started" || fresh.state === "undone") return
    // A listening chat that cannot be woken gets the message when it is back.
    if (!wake.delivered && this.options.listens(record.to)) {
      this.await(fresh)
      return
    }
    const state = wake.delivered ? "waiting" : "undelivered"
    store.write({
      ...fresh,
      state,
      wake,
      ...(wake.delivered ? { sentAt: now().toISOString() } : {}),
    })
    emit({ id, state })
  }

  private await(record: RequestRecord): void {
    this.options.store.write({ ...record, state: "waiting", wake: null })
    this.options.emit({ id: record.id, state: "waiting" })
  }

  private need(id: string): RequestRecord {
    const record = this.get(id)
    if (!record) throw notFound(`request "${id}"`)
    return record
  }
}

// What the chat receives. The first line is the ask; the rest is how to answer it.
export function requestPrompt(record: RequestRecord): string {
  const lines = [
    "Please start a thread based on this message:",
    "",
    `Request: ${record.id}`,
    ...(record.subject ? [`Subject: ${record.subject}`] : []),
    "From: the user, via Threadwrangler",
    "",
    record.text || "(no text; see the attached images)",
    ...(record.images?.length
      ? [
          "",
          `Attached ${record.images.length === 1 ? "image" : "images"}: ${record.images.join(", ")}.`,
          `Read each one with get_asset(request "${record.id}", asset <name>).`,
        ]
      : []),
    "",
    `Create the thread with create_thread and pass request: "${record.id}", so the user's`,
    "Home shows it as the answer to this message. Use the subject as the title if it fits, else",
    "name it. If this belongs to another project or you cannot take it on, still create it and say",
    "why in its first block, so the user gets an answer on Home. If you already created it, do",
    "nothing.",
  ]
  return lines.join("\n")
}
