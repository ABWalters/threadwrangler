// The walk for the desk's keys and its put-away hand-over. A page's own bar reads the same walk
// (Page.tsx), so both show one order.
import type { HomeEntry } from "@threadwrangler/contract"
import { createWalk, filterEntries, type Neighbours } from "@threadwrangler/core"
import { chosenSessions } from "./filter.ts"
import { tabStorage } from "./platform.ts"

// The walk's neighbours of the page `id`, over Home's threads as the filter shows them.
export function walkAround(id: string, threads: HomeEntry[]): Neighbours {
  return createWalk(tabStorage).neighbours(id, filterEntries(threads, chosenSessions()))
}
