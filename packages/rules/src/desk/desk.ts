// Home's "start a thread" desk: who a message can go to, and the messages sent. A recipient is a
// chat this server can wake itself, or a name a machine listens under (inbox.ts).
import {
  IMAGE_NAME,
  imageList,
  type KnownSession,
  type PageSession,
  type RequestView,
  type SessionsResponse,
} from "@threadwrangler/contract"
import { HubError } from "../errors.ts"
import type { DeskDeps } from "../hub/ports.ts"
import { Inbox, type InboxRead, isInbox } from "./inbox.ts"
import type { ChatSessions, RequestRecord, RequestStore } from "./ports.ts"
import { Requests } from "./requests.ts"

export type DeskOptions = DeskDeps & {
  store: RequestStore
  chats?: ChatSessions
  redeliverMs?: number[]
}

const OPEN = ["held", "waiting", "undelivered"]

export class Desk {
  private readonly requests: Requests
  private readonly inbox: Inbox

  constructor(private readonly options: DeskOptions) {
    const { store, chats, holdMs, graceMs, emit, now, redeliverMs } = options
    this.requests = new Requests({ store, wake: chats?.wake, holdMs, graceMs, emit, now })
    this.inbox = new Inbox(store, now, emit, redeliverMs)
  }

  // A call from this session: it counts as seen now.
  seen(session: string): void {
    this.options.chats?.seen(session)
  }

  async sessions(): Promise<SessionsResponse> {
    const known = await this.known()
    const last = this.requests.lastRecipient()
    const lastUsed = known.find((s) => s.id === last && s.status !== "gone")?.id ?? null
    return { sessions: known, lastUsed }
  }

  private async known(): Promise<KnownSession[]> {
    const recipients = this.requests
      .all()
      .map((r) => r.to)
      .filter((to) => !isInbox(to))
    const chats = await this.options.chats?.list(this.options.pages(), recipients)
    return [...this.inbox.recipients(), ...(chats ?? [])]
  }

  // The main chat a session belongs to, as the picker would list it, or undefined.
  async knownSession(id: string): Promise<KnownSession | undefined> {
    const known = await this.known()
    const root = isInbox(id) ? id : await this.options.roots(id).catch(() => id)
    return known.find((s) => s.id === root)
  }

  // The session a page's answers go to; null when this server cannot name it.
  async session(owner: string): Promise<PageSession | null> {
    return (await this.options.chats?.session(owner)) ?? null
  }

  async submit(input: Record<string, unknown>): Promise<RequestRecord> {
    if (typeof input.to !== "string" || !input.to) throw new HubError("choose a session to send to")
    if (typeof input.text !== "string") throw new HubError("write a message first")
    const id = typeof input.id === "string" ? input.id : undefined
    const known = id === undefined ? undefined : this.requests.repeat(id)
    if (known) return known
    const subject = typeof input.subject === "string" ? input.subject : ""
    let images: string[]
    try {
      images = imageList(input.images)
    } catch (error) {
      throw new HubError((error as Error).message)
    }
    const missing = images.find((name) => !this.uploadPath(name))
    if (missing) throw new HubError(`image "${missing}" was not uploaded; attach it again`)
    await this.reachable(input.to)
    // Asked again: a repeat may have been stored, or taken back, while that was looked up.
    const stored = id === undefined ? undefined : this.requests.repeat(id)
    if (stored) return stored
    return this.requests.submit({ id, to: input.to, text: input.text, subject, images })
  }

  putUpload(name: string, base64: string): string {
    return this.options.store.putUpload(name, base64)
  }

  uploadPath(name: string): string | undefined {
    return IMAGE_NAME.test(name) ? this.options.store.uploadPath(name) : undefined
  }

  undo(id: string): void {
    this.requests.undo(id)
  }

  async retry(id: string, to?: unknown): Promise<void> {
    if (to !== undefined && (typeof to !== "string" || !to)) throw new HubError("choose a session")
    if (typeof to === "string") await this.reachable(to)
    await this.requests.retry(id, to as string | undefined)
  }

  // A recipient the picker lists and that has not ended.
  private async reachable(to: string): Promise<void> {
    const found = (await this.known()).find((s) => s.id === to)
    if (!found)
      throw new HubError("the server does not know that session; choose one from the list")
    if (found.status === "gone") {
      throw new HubError(`"${found.title}" has ended; choose another session`, 409)
    }
  }

  // The requests Home shows a card for: not yet started, not withdrawn.
  async views(): Promise<RequestView[]> {
    const open = this.requests.all().filter((r) => OPEN.includes(r.state))
    const names = this.inbox.recipients()
    return Promise.all(
      open.map(async (r) => {
        const who = isInbox(r.to)
          ? names.find((n) => n.id === r.to)
          : await this.options.chats?.info(r.to)
        return {
          id: r.id,
          at: r.at,
          state: r.state,
          holdUntil: r.holdUntil,
          to: r.to,
          toTitle: who?.title || `session ${r.to.slice(-6)}`,
          toStatus: who?.status ?? "unknown",
          subject: r.subject,
          text: r.text,
          images: r.images ?? [],
          sentAt: r.sentAt ?? null,
          reason: r.wake && !r.wake.delivered ? (r.wake.reason ?? null) : null,
        }
      }),
    )
  }

  heard(name: string): void {
    this.inbox.heard(name)
  }

  // What the machine listening under `name` is told after `cursor`.
  async inboxAfter(name: string, cursor: string | null, maxEvents?: number): Promise<InboxRead> {
    this.inbox.heard(name)
    await this.requests.runDue()
    const waiting = this.requests.all().filter((r) => r.state === "waiting")
    return this.inbox.read(waiting, name, cursor, maxEvents)
  }

  check(id: string): void {
    this.requests.check(id)
  }

  start(id: string, thread: string): void {
    this.requests.start(id, thread)
  }

  nextDue(): number | undefined {
    return this.requests.nextDue()
  }

  runDue(): Promise<void> {
    return this.requests.runDue()
  }

  flushHeld(): Promise<void> {
    return this.requests.flushHeld()
  }
}
