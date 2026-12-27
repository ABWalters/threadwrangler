// When a thread has had many page revisions since it was titled (or since the last hint), the
// agent's next page write is told to check the title: rename the thread, or start a new one for the
// new goal. The watch keeps the revision it counts from, so it survives a restart. Renaming starts
// it again. Pure: the hub stores the result.
import { guide } from "@threadwrangler/guidance"

export const TITLE_HINT_REVISIONS = 20
export const TITLE_HINT_MAX = 2
const DAY_MS = 24 * 60 * 60 * 1000

export const TITLE_HINT_TEXT = guide("hints/title").section("Text")

export type TitleWatch = {
  // The page revision the count starts from: when the title was set, or when the last hint was given.
  since: number
  // Hints given so far; no more after TITLE_HINT_MAX.
  hints: number
  // When the last hint was given; the next one waits a day.
  hintedAt?: string
}

export function startWatch(revision: number): TitleWatch {
  return { since: revision, hints: 0 }
}

// Whether the hint is due now, given the page's current revision. Revisions keep building while the
// day gap runs, so the hint comes on the first write after the gap.
export function titleHintDue(watch: TitleWatch, revision: number, nowMs: number): boolean {
  if (watch.hints >= TITLE_HINT_MAX) return false
  if (revision - watch.since < TITLE_HINT_REVISIONS) return false
  if (watch.hintedAt !== undefined && nowMs - Date.parse(watch.hintedAt) < DAY_MS) return false
  return true
}

// The state after a hint is given: the count restarts from the current revision, and the day gap
// starts.
export function firedWatch(watch: TitleWatch, revision: number, at: string): TitleWatch {
  return { since: revision, hints: watch.hints + 1, hintedAt: at }
}
