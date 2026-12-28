// Tells the hub the user left a page, so a finished one they read is archived, with Undo. The notice
// names the thread, so the title is the one the page showed when it closes.
import { useEffect, useRef } from "react"
import { Dimensions } from "react-native"
import { isWideLayout } from "../logic/layout.ts"
import { useServers } from "../ui/servers.tsx"

// The layout right now, read live: a rotation unmounts the screen that showed the page, so no
// render of it sees the new layout.
const wideNow = () => {
  const { width, height } = Dimensions.get("window")
  return isWideLayout(width, height)
}

export function useLeave(server: string | null, id: string | null, title: string): void {
  const { entry } = useServers()
  // The same for as long as the server is saved.
  const hub = server ? entry(server)?.hub : undefined
  const titled = useRef(title)
  titled.current = title
  useEffect(() => {
    if (!id || !hub) return
    const shownWide = wideNow()
    return () => {
      // A rotation only draws the same page in the other layout, so it is still open.
      if (wideNow() === shownWide)
        void hub.shelf.leave(id, titled.current, () => void hub.home.refresh())
    }
  }, [id, hub])
}
