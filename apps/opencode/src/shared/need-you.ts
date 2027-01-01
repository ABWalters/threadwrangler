// Counts the threads that need the user, from Home's reply. The rule itself is the contract's
// `needsYou` (packages/contract/src/types.ts), the same one every client uses. Home lists only
// threads that are not snoozed or archived, so the count skips those as well.
import {
  needsYou as contractNeedsYou,
  type HomeEntry as WireHomeEntry,
} from "../../../../packages/contract/src/types.ts"

export type HomeThread = { id: string; title?: string; state: string }
export type HomeEntry = { thread: HomeThread; turn: { turn: string } }

export type NeedYouThread = { id: string; title: string }

// What the composer pill and the menu show. `error` is set when the server could not be read.
export type NeedYou = {
  count: number
  threads: NeedYouThread[]
  error: string | null
}

export const NONE: NeedYou = { count: 0, threads: [], error: null }

// The contract's rule reads only `thread.state` and `turn.turn`, which `isEntry` checks. The cast
// names the wire type the rule takes; the rest of the reply is not read here.
export function needsYou(entry: HomeEntry): boolean {
  return contractNeedsYou(entry as WireHomeEntry)
}

function isEntry(value: unknown): value is HomeEntry {
  if (!value || typeof value !== "object") return false
  const { thread, turn } = value as Partial<HomeEntry>
  return (
    !!thread &&
    typeof thread.id === "string" &&
    typeof thread.state === "string" &&
    !!turn &&
    typeof turn.turn === "string"
  )
}

// Reads a /api/home reply. A malformed entry is skipped; a reply without a `home` list is an error.
export function needYouFrom(reply: unknown): NeedYou {
  const home = reply && typeof reply === "object" ? (reply as { home?: unknown }).home : undefined
  if (!Array.isArray(home)) {
    return {
      count: 0,
      threads: [],
      error: "Threadwrangler sent an unexpected reply",
    }
  }
  const threads: NeedYouThread[] = []
  for (const entry of home) {
    if (!isEntry(entry) || !needsYou(entry)) continue
    threads.push({
      id: entry.thread.id,
      title: entry.thread.title || entry.thread.id,
    })
  }
  return { count: threads.length, threads, error: null }
}
