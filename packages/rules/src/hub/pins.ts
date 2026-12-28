// The chats the user pinned. A pin lasts while its chat has a thread that is not archived, so the
// pin is dropped from storage as soon as the chat's last open thread is archived.
import type { HubStore } from "./ports.ts"

// Drops the pin of `session` when none of its threads is left open. Call it after a page of the
// session was written as archived.
export function endPinIfDone(store: HubStore, session: string | null): void {
  if (!session) return
  const pins = store.readPins()
  if (!pins.includes(session)) return
  const open = store.listIds().some((id) => {
    const page = store.readPage(id)
    return page.owner === session && !page.archived
  })
  if (!open) store.writePins(pins.filter((pin) => pin !== session))
}
