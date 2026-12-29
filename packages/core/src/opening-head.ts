// The top of a thread page while it opens: the same words the loaded page draws (pageHead for the
// bar, threadHeader for the title's line), filled from the Home row this device already has. With
// no row (a link), there is nothing to fill from, so the caller reserves the same space instead.
import type { HomeEntry } from "@threadwrangler/contract"
import { type PageHead, pageHead } from "./page-head.ts"
import { type ThreadHeader, threadHeader } from "./thread-header.ts"

export type OpeningHead = { head: PageHead; header: ThreadHeader }

export function openingHead(entry: HomeEntry | undefined, now = new Date()): OpeningHead | null {
  if (!entry) return null
  const { thread, turn, stale, latestNote } = entry
  // Home does not carry the session, the events or the archives; the header is drawn without them.
  const head = pageHead(
    { thread, turn, session: null, stale, stopped: null, archives: [], events: [] },
    [],
    now,
  )
  const header = threadHeader(
    thread,
    { head, note: latestNote, stale, finishedAt: null, server: null },
    now.getTime(),
  )
  return { head, header }
}
