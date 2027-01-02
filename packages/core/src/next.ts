// The thread Next goes to, as a card: the walk (walk.ts) picks its key, and this reads the entry
// for the page's toast, the Dock link and the composer. Pure, so every client shows the same one.
import type { HomeEntry } from "@threadwrangler/contract"
import { entryKey } from "./servers.ts"

// `needs` counts the items waiting on you there (0 when it is blocked rather than asking); `question`
// is the first of them, or null.
// `server` names it where the entries come from several.
export type NextThread = {
  id: string
  server?: string
  title: string
  needs: number
  question: string | null
}

// `next` is the key the walk chose, or null when nothing is left to walk to.
export function nextThread(
  entries: (HomeEntry & { server?: string })[],
  next: string | null,
): NextThread | null {
  const found = next ? entries.find((e) => entryKey(e) === next) : undefined
  if (!found) return null
  return {
    id: found.thread.id,
    ...(found.server ? { server: found.server } : {}),
    title: found.thread.title,
    needs: found.needsYou,
    question: found.question,
  }
}

export const nextHref = (next: NextThread) => `/thread/${encodeURIComponent(next.id)}`
