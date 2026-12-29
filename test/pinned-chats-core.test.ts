import { describe, expect, test } from "bun:test"
import type {
  HomeEntry,
  HomeResponse,
  KnownSession,
  SessionSummary,
} from "@threadwrangler/contract"
import {
  arrange,
  createWalk,
  deriveHome,
  deriveServers,
  orderSessions,
  parseRoute,
  pinWords,
  type ServerReading,
} from "@threadwrangler/core"

const entry = (
  id: string,
  o: {
    owner?: string | null
    pinned?: boolean
    state?: HomeEntry["thread"]["state"]
    at?: string
    read?: boolean
  } = {},
): HomeEntry => ({
  thread: {
    id,
    title: id,
    state: o.state ?? "active",
    summary: "",
    owner: o.owner === undefined ? `ses_${id}` : o.owner,
    createdBy: null,
    createdAt: "2026-12-21T09:00:00Z",
    updatedAt: o.at ?? "2026-12-21T09:00:00Z",
  },
  turn: { turn: "agent", since: null },
  needsYou: 0,
  latestNote: null,
  question: null,
  // Read before, with nothing changed since, unless said otherwise.
  changes:
    o.read === false
      ? { opened: false, fresh: 0, updated: 0 }
      : { opened: true, fresh: 0, updated: 0 },
  sent: null,
  stale: null,
  nudge: null,
  working: false,
  pinned: o.pinned ?? false,
})

const response = (home: HomeEntry[]): HomeResponse => ({
  home,
  away: [],
  sessions: [],
  requests: [],
})

describe("pinned chats: Next and Previous", () => {
  test("the walk keeps Home's order, where a pinned chat's thread is listed first", () => {
    const waiting = (e: HomeEntry): HomeEntry => ({
      ...e,
      turn: { turn: "you", since: null },
      needsYou: 1,
    })
    const current = waiting(entry("current", { owner: null }))
    const lifted = waiting(entry("lifted", { pinned: true, at: "2026-12-21T09:30:00Z" }))
    const plain = waiting(entry("plain", {}))
    const { next, previous } = createWalk().neighbours(current.thread.id, [lifted, current, plain])
    expect(previous).toBe("lifted")
    expect(next).toBe("plain")
  })
})

describe("pinned chats: Finished", () => {
  test("an unread pinned thread comes first; a read pinned one is not lifted", () => {
    const read = entry("read-pinned", {
      state: "finished",
      pinned: true,
      at: "2026-12-21T12:00:00Z",
      read: true,
    })
    const unreadPinned = entry("unread-pinned", {
      state: "finished",
      pinned: true,
      at: "2026-12-21T09:00:00Z",
      read: false,
    })
    const newer = entry("newer", { state: "finished", at: "2026-12-21T11:00:00Z", read: false })
    const home = deriveHome(response([read, newer, unreadPinned]), [], parseRoute(""))
    expect(home.finished.map((e) => e.thread.id)).toEqual(["unread-pinned", "read-pinned", "newer"])
  })
})

describe("pinned chats: several servers", () => {
  test("Home merges the servers with each one's pinned threads first", () => {
    const readings: ServerReading[] = [
      {
        origin: "https://one.example",
        name: "One",
        signedIn: true,
        read: response([entry("old-pinned", { pinned: true, at: "2026-12-21T08:00:00Z" })]),
        offline: false,
        readAt: 1,
      },
      {
        origin: "https://two.example",
        name: "Two",
        signedIn: true,
        read: response([entry("newest", { at: "2026-12-21T12:00:00Z" })]),
        offline: false,
        readAt: 1,
      },
    ]
    const state = deriveServers(readings, { servers: [], sessions: [] }, parseRoute(""))
    expect(state.all.map((e) => e.thread.id)).toEqual(["old-pinned", "newest"])
  })
})

describe("pinned chats: the session filter and To picker", () => {
  const summary = (id: string, title: string, pinned: boolean): SessionSummary => ({
    id,
    title,
    directory: "",
    threadCount: 1,
    needsYouCount: 0,
    pinned,
  })

  test("the session filter lists pinned chats first, then by name", () => {
    const listed = orderSessions([
      summary("b", "Bakery", false),
      summary("z", "Zoo notes", true),
      summary("a", "Atlas", false),
    ])
    expect(listed.map((s) => s.id)).toEqual(["z", "a", "b"])
  })

  test("the To picker's Recent leads with pinned chats", () => {
    const known = (id: string, pinned: boolean): KnownSession => ({
      id,
      title: id,
      directory: `/work/${id}`,
      project: id,
      lastSeen: null,
      status: "online",
      threads: 1,
      pinned,
    })
    const { recent } = arrange([known("one", false), known("two", false), known("pin", true)], "")
    expect(recent.map((s) => s.id)).toEqual(["pin", "one", "two"])
  })

  test("the pin row names its chat", () => {
    expect(pinWords("Trail map app", false)).toBe("Pin Trail map app")
    expect(pinWords("Trail map app", true)).toBe("Unpin Trail map app")
  })
})
