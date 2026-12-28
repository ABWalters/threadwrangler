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
  // The page on screen and its title. Set after the commit: React runs the old page's cleanup before
  // this effect for the new page, so the cleanup still reads the title of the page it leaves.
  const shown = useRef({ id, title })
  useEffect(() => {
    shown.current = { id, title }
  })
  useEffect(() => {
    if (!id || !hub) return
    const shownWide = wideNow()
    return () => {
      // A rotation only draws the same page in the other layout, so it is still open.
      if (wideNow() === shownWide)
        void hub.shelf.leave(id, shown.current.title, () => void hub.home.refresh())
    }
  }, [id, hub])
}
