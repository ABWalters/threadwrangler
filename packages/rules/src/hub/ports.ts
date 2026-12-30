// What the hub needs from where it runs. Storage is synchronous (files, or SQLite in a Durable
// Object), so a read followed by a write cannot interleave.
import type {
  Archive,
  Batch,
  BlockRef,
  FileEntry,
  Holder,
  HubEvent,
  PageSession,
  SessionStatus,
  Thread,
} from "@threadwrangler/contract"

import type { PlanHint } from "./plan-hint.ts"
import type { TitleWatch } from "./title-hint.ts"

// `revision` counts the writes that changed the page's blocks.
export type Page = Thread & {
  // When the user ended a snooze by hand. The quiet spell restarts then (tidy.ts); no notice.
  snoozeEnded?: string
  blocks: BlockRef[]
  holder?: Holder | null
  revision?: number
  // Hashes of Decisions that have left the page (decisions.ts).
  shownDecisions?: string[]
  // Blocks the user closed (Done), by id, with the time the close was sent. A closed block stays on
  // the page for reopening; the agent does not write to it.
  closed?: Record<string, string>
  // The user brought it back by hand: tidying leaves it until the agent writes.
  kept?: boolean
  // The revisions counted since the title was set (title-hint.ts). Missing counts from the current one.
  titleWatch?: TitleWatch
  // The plan hint for a thread with no milestones (plan-hint.ts). Missing means not yet due.
  planHint?: PlanHint
}

export type Snapshot = { version: number; mdx: string; at: string }

// A change already read, kept for its lasting mark and for "mark unread".
export type ReadMark = {
  kind: "new" | "updated" | "removed"
  changedAt: string
  before: Snapshot | null
}

// What the user last read of a thread, shared by every device.
export type ReadRecord = {
  blocks: Record<string, Snapshot>
  marks: Record<string, ReadMark>
  // Block ids in page order, removed ones kept at their old place.
  order: string[]
}

export type HubStore = {
  has(id: string): boolean
  listIds(): string[]
  readPage(id: string): Page
  writePage(page: Page): void
  removeThread(id: string): void
  readBlock(id: string, block: string): string | undefined
  writeBlock(id: string, block: string, mdx: string): void
  removeBlock(id: string, block: string): void
  readArchives(id: string): Archive[]
  writeArchive(id: string, archive: Archive): void
  appendEvent(id: string, event: HubEvent): void
  removeEvents(id: string, drop: (event: HubEvent) => boolean): void
  readEvents(id: string): HubEvent[]
  readBatches(id: string): Batch[]
  writeBatch(batch: Batch): void
  // When tidying first ran; `now` the first time.
  tidyStartedAt(now: number): number
  // The sessions of the chats the user pinned, for every device.
  readPins(): string[]
  writePins(sessions: string[]): void
  loadReads(id: string): ReadRecord | null
  saveReads(id: string, record: ReadRecord): void
  // Where a stored asset is (a path or a key), for whoever serves it.
  asset(id: string, name: string): string | undefined
  hasAsset(id: string, name: string): boolean
  assetBytes(id: string, name: string): Uint8Array | undefined
  uploadAsset(id: string, name: string, base64: string): string
  htmlAsset(id: string, body: string): string
  // Copies a file the agent names by path. A hub with no access to that disk throws.
  importAsset(id: string, file: string): string
}

// `refused`: the chat is gone, so the send will not succeed there. Any other failure may have been
// accepted, and is retried in the same chat with the same `key`, which the server takes only once.
export type WakeResult = { delivered: boolean; reason?: string; refused?: boolean }
export type Waker = (sessionID: string, text: string, key: string) => Promise<WakeResult>

export type Probe = { title: string; directory: string; status: SessionStatus }
export type SessionProbe = (session: string) => Promise<Probe>
export type RootOf = (session: string) => Promise<string>
export type SessionInfo = { title: string; directory: string }
export type SessionInfoOf = (session: string) => Promise<SessionInfo | undefined>

// The live `answers` subscriptions, by subscription id. A Map does; a hub that is evicted between
// calls keeps them in storage. Each names a session (all its threads) or one thread; the other
// field is "".
export type Listener = { thread: string; session: string }
export type ListenerBook = {
  get(id: string): Listener | undefined
  set(id: string, listener: Listener): void
  delete(id: string): void
  entries(): Iterable<[string, Listener]>
}

// Files the agent attached. Only a hub that can read the session's disk has them.
export type FilePort = {
  refs(id: string): BlockRef[]
  list(id: string): FileEntry[]
  // Reads every file again.
  refresh(id: string): void
  // Where a comment on a file lands. Throws when the file takes none.
  commentTarget(id: string, file: string, anchor?: string): { file: string; lines?: string }
}

export type RequestChange = { id: string; state: string; thread?: string }

// What the desk needs from the hub that owns it.
export type DeskDeps = {
  // Whether the chat's `answers` subscription is there now.
  live: (session: string) => boolean
  // A delivery number, shared with the answers.
  ticket: () => number
  holdMs: () => number
  graceMs: number
  roots: RootOf
  now: () => Date
  emit: (change: RequestChange) => void
  // The owner and holder of every thread page.
  pages: () => { owner: string | null; holder: Holder | null | undefined }[]
  // The sessions of the chats the user pinned.
  pinned: () => string[]
}
