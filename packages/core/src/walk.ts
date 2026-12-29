// The walk: the one static order that moving between threads follows (Next, Previous, Shift+N, the
// composer's Next, send-and-next, done-and-next). A thread opened from Home takes a snapshot of
// Home's visible order. While the walk runs, that order does not change: new threads join at its
// end, and a thread that leaves Home stays where it was. Home itself, a filter change and a pin
// change take a fresh snapshot.
import type { HomeEntry } from "@threadwrangler/contract"
import { needsYou } from "@threadwrangler/contract"
import type { StoragePort } from "./ports.ts"
import { entryKey } from "./servers.ts"

export type Neighbours = { previous: string | null; next: string | null }

// With several servers the entries say which, and pages are named by server and id.
type Entry = HomeEntry & { server?: string }

// What Next can land on: a thread still waiting on you, not put away and not finished.
const open = (e: Entry) =>
  !e.thread.archived && !e.thread.snoozed && e.thread.state !== "finished" && needsYou(e)

type Kept = {
  // Every thread in the walk, by key, in walk order.
  list: string[]
  // The page last shown, and the neighbours offered from it: a page opened from one of these is
  // a step of the walk, and any other page opens a fresh snapshot.
  current: string | null
  offered: string[]
}

const KEY = "walk"
const EMPTY: Kept = { list: [], current: null, offered: [] }

// Kept in `storage` (a tab's, for a web page) so that every load and every instance reads the same
// walk. Without storage it lives in memory, so one instance must then be shared.
export function createWalk(storage?: StoragePort) {
  const memory = new Map<string, string>()
  const store: StoragePort = storage ?? {
    get: (key) => memory.get(key) ?? null,
    set: (key, value) => void memory.set(key, value),
  }
  const load = (): Kept => {
    try {
      return (JSON.parse(store.get(KEY) ?? "null") as Kept | null) ?? EMPTY
    } catch {
      return EMPTY
    }
  }

  return {
    // The neighbours of `current` in the walk. `entries` are what Home shows now (the session
    // filter and pins applied), away threads included; `current` need not be among them.
    neighbours(current: string, entries: Entry[]): Neighbours {
      if (!current) return { previous: null, next: null }
      const kept = load()
      const byKey = new Map(entries.map((e) => [entryKey(e), e]))
      const step = kept.current === current || kept.offered.includes(current)
      let list = step && kept.list.includes(current) ? kept.list : []
      list = list.filter((key) => byKey.has(key))
      for (const key of byKey.keys()) if (!list.includes(key)) list.push(key)

      const at = list.indexOf(current)
      const previous = at > 0 ? list[at - 1] : null
      // No wrap: past the last thread there is no Next. A page outside the walk starts at the top.
      const ahead = at >= 0 ? list.slice(at + 1) : list
      const next = ahead.find((key) => open(byKey.get(key) as Entry)) ?? null

      const offered = [previous, next].filter((key): key is string => key !== null)
      store.set(KEY, JSON.stringify({ list, current, offered }))
      return { previous, next }
    },
    // Home is shown, or the filter or pins changed: the next thread opened takes a fresh snapshot.
    reset(): void {
      store.set(KEY, JSON.stringify(EMPTY))
    },
  }
}

export type Walk = ReturnType<typeof createWalk>

// Where a page goes once it is put away or done, from any client: the walk's next key, or null
// when nothing is left and the client shows Home. The page may already be away in `entries`.
export function leavingTo(walk: Walk, entries: Entry[], id: string): string | null {
  return walk.neighbours(id, entries).next
}

export const threadHref = (id: string) => `/thread/${encodeURIComponent(id)}`
