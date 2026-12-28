// Home's order, shared by the hub and every client. A thread that was written, or came back, most
// recently is first; a pinned chat's threads come before the rest.
import type { HomeEntry, Thread } from "./types.ts"

export const rank = ({ thread: w }: { thread: Thread }): string =>
  w.back && w.back.at > w.updatedAt ? w.back.at : w.updatedAt

// Pinned first, then newest first. Use it wherever threads are listed in Home's order.
export function homeOrder(a: HomeEntry, b: HomeEntry): number {
  return Number(b.pinned) - Number(a.pinned) || rank(b).localeCompare(rank(a))
}
