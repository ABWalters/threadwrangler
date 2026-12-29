// The walk through Home's threads, one for the whole app (core walk.ts). Home, a filter change and
// a pin change start a new one: call reset() there, and the next thread opened takes a fresh order.
import { createWalk } from "@threadwrangler/core"

export const walk = createWalk()
