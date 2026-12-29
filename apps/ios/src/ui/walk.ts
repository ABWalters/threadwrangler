// The walk through Home's threads, one for the whole app (core walk.ts). Home and a filter change
// start a new one: call reset() there, and the next thread opened takes a fresh order.
import { createWalk } from "@threadwrangler/core"
import type { Hub } from "./hub.tsx"

export const walk = createWalk()

// A pin changes Home's order. The walk starts again only once Home has read the new order, and the
// page reloads after that, so its composer reads the new order too.
export async function pinAndRestart(
  hub: Hub,
  session: string,
  pinned: boolean,
  reread: () => void,
): Promise<boolean> {
  const done = await hub.shelf.pin(session, pinned, () => {})
  await hub.home.refresh()
  walk.reset()
  reread()
  return done
}
