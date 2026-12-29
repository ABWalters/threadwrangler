// The session filter as the open views see it, so a thread page beside the list follows a change.
import { createWalk, initialSessions } from "@threadwrangler/core"
import { createSignal } from "solid-js"
import { storage, tabStorage } from "./platform.ts"

const read = () => initialSessions(location.search, storage)

const [version, setVersion] = createSignal(0)

export const chosenSessions = () => {
  version()
  return read()
}
// A new filter is a new walk: the next thread opened takes its order from Home as it now shows.
export const filterChanged = () => {
  createWalk(tabStorage).reset()
  setVersion((n) => n + 1)
}
