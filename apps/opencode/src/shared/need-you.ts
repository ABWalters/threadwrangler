// Counts the threads that need the user, from Home's reply. Home lists only threads that are not
// snoozed or archived, so the count skips those as well.
//
// This folder is loaded alone by the OpenCode host, which refuses imports that leave it. So the
// rule is copied here, not imported from packages/contract. test/contract-parity.test.ts fails if
// the copy drifts from the contract's `needsYou`.

// `owner` is the main chat (its OpenCode session id) that the thread answers to. Null when unknown.
export type HomeThread = { id: string; title?: string; state: string; owner?: string | null }
export type HomeEntry = { thread: HomeThread; turn: { turn: string } }

export type NeedYouThread = { id: string; title: string; owner: string | null }

// What the composer pill, the sidebar and the menu show. `error` is set when the server could not
// be read.
export type NeedYou = {
  count: number
  threads: NeedYouThread[]
  error: string | null
}

export const NONE: NeedYou = { count: 0, threads: [], error: null }

// Same result as the contract's `needsYou`: a finished thread never needs the user, a blocked one
// always does, and otherwise the turn must be with the user.
export function needsYou(entry: HomeEntry): boolean {
  const { state } = entry.thread
  if (state === "finished") return false
  return state === "blocked" || entry.turn.turn === "you"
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
    const owner = entry.thread.owner
    threads.push({
      id: entry.thread.id,
      title: entry.thread.title || entry.thread.id,
      owner: typeof owner === "string" && owner !== "" ? owner : null,
    })
  }
  return { count: threads.length, threads, error: null }
}

// The threads that need the user and belong to one main chat, in Home's order. No owner, no threads.
export function ownedBy(need: NeedYou, owner: string | null): NeedYouThread[] {
  if (!owner) return []
  return need.threads.filter((thread) => thread.owner === owner)
}

// The main chat a session's threads belong to: the root of its parent chain. A subagent answers to
// its parent, and a subagent of a subagent to the main chat above both. `parentOf` reads a session's
// parent id from the host; a cycle stops the walk at the session where it was found.
export function ownerOf(
  sessionId: string,
  parentOf: (id: string) => string | null | undefined,
): string {
  const seen = new Set<string>()
  let id = sessionId
  while (!seen.has(id)) {
    seen.add(id)
    const parent = parentOf(id)
    if (!parent) return id
    id = parent
  }
  return id
}
