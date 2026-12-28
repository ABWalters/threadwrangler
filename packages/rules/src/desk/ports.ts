// What the desk needs from where it runs.
import type { KnownSession, PageSession, RequestState } from "@threadwrangler/contract"
import type { Probe, WakeResult, Waker } from "../hub/ports.ts"

export type RequestRecord = {
  id: string
  at: string
  holdUntil: string
  state: RequestState
  // A session id, or "inbox:<name>" for a machine that listens for new messages.
  to: string
  subject: string
  text: string
  // Upload names of pictures attached to the request (read with get_asset).
  images?: string[]
  wake: WakeResult | null
  sentAt?: string
  // The thread the session created for this request.
  thread?: string
  // For an inbox recipient: the event last given out, how many so far, and when.
  delivery?: number
  attempts?: number
  emittedAt?: string
}

// A name a machine has listened under, and when it last asked.
export type InboxName = { name: string; seenAt: number }

export type RequestStore = {
  all(): RequestRecord[]
  write(record: RequestRecord): void
  inboxNames(): InboxName[]
  saveInboxName(name: string, seenAt: number): void
  // A picture sent with a request: there is no thread to hold it yet.
  putUpload(name: string, base64: string): string
  uploadPath(name: string): string | undefined
}

export type ThreadSessions = {
  owner: string | null
  holder: { session?: string } | null | undefined
}

// Chats the server can see and wake itself. A hosted server has none.
export type ChatSessions = {
  wake: Waker
  seen(session: string): void
  info(session: string): Promise<Probe>
  // The chats the picker lists: those of the threads, past recipients and callers.
  list(pages: ThreadSessions[], recipients: string[]): Promise<KnownSession[]>
  // The session a page's answers go to, as the page header names it.
  session(owner: string): Promise<PageSession>
}
