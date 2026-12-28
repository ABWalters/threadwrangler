// The words of the Finished card: when the thread finished and how long it took. Pure, so the
// tests read them without rendering. Times are local, as the rest of the viewer shows them.
import type { HubEvent, Thread } from "@threadwrangler/contract"

// When the thread finished: its last change to the finished state, else its last update.
export function finishedAt(thread: Thread, events: HubEvent[]): string {
  const states = events.filter(
    (e): e is Extract<HubEvent, { type: "state" }> => e.type === "state" && e.state === "finished",
  )
  return states.at(-1)?.at ?? thread.updatedAt
}

// "under a minute", "12 min", "2 h 14 min", "3 d 4 h": the longest two units.
export function duration(ms: number): string {
  const minutes = Math.round(ms / 60_000)
  if (minutes < 1) return "under a minute"
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return minutes % 60 === 0 ? `${hours} h` : `${hours} h ${minutes % 60} min`
  const days = Math.floor(hours / 24)
  return hours % 24 === 0 ? `${days} d` : `${days} d ${hours % 24} h`
}

// "2 h 14 min" from creation to the finish, or null when the clock gives no sensible span.
export function finishedTook(thread: Thread, events: HubEvent[]): string | null {
  const took = new Date(finishedAt(thread, events)).getTime() - new Date(thread.createdAt).getTime()
  return took > 0 ? duration(took) : null
}

// "22:59", or "Mon 14 Dec, 22:59" when it was not today.
export function whenLabel(iso: string, now: Date): string {
  const at = new Date(iso)
  const time = at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  if (at.toDateString() === now.toDateString()) return time
  const day = at.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })
  return `${day}, ${time}`
}
