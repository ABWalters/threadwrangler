// The top of a thread page: the header, and what sits under it. The loaded page and the page that is
// still opening draw it with this one component, so its place does not change when the page arrives.
import type { Notification, Stale, Thread } from "@threadwrangler/contract"
import type { PageHead } from "@threadwrangler/core"
import type { ReactNode } from "react"
import { StyleSheet, View } from "react-native"
import { color, INSET } from "../ui/theme.ts"
import { column, SHEET_GAP } from "./column.ts"
import { ThreadHead } from "./ThreadHead.tsx"

type Server = { name: string; address: string | null }

export function PageTop(props: {
  // Null while the page opens with nothing from Home: the header keeps its place, blank.
  thread: Thread | null
  head: PageHead | null
  note: Notification | undefined
  stale: Stale | null
  finishedAt: string | null
  words: boolean
  server: Server | null
  // The status on a line above the title (a phone), see ThreadHead.
  statusAbove?: boolean
  // Under the header: the nudge and the undelivered line, on the loaded page only.
  children?: ReactNode
  // The header's bottom edge, in the scroll content's coordinates.
  onLayout?: (bottom: number) => void
}) {
  return (
    <View
      style={styles.top}
      onLayout={(e) => props.onLayout?.(e.nativeEvent.layout.y + e.nativeEvent.layout.height)}
    >
      {/* The tint goes on above the page, for a pull past its top. */}
      <View style={styles.above} />
      <View style={[column, styles.head]}>
        <ThreadHead
          thread={props.thread}
          head={props.head}
          note={props.note}
          stale={props.stale}
          finishedAt={props.finishedAt}
          words={props.words}
          server={props.server}
          statusAbove={props.statusAbove}
        />
        {props.children}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  top: { backgroundColor: color.side },
  above: {
    position: "absolute",
    bottom: "100%",
    left: 0,
    right: 0,
    height: 1000,
    backgroundColor: color.side,
  },
  // The title lines up with the sheet's text.
  head: { paddingTop: 16, paddingBottom: 20, paddingHorizontal: INSET + SHEET_GAP },
})
