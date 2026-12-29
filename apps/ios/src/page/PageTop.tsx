// The top of a thread page: the header, and what sits under it. The loaded page and the page that is
// still opening draw it with this one component, so its place does not change when the page arrives.
import type { Notification, Stale, Thread } from "@threadwrangler/contract"
import type { PageHead } from "@threadwrangler/core"
import type { ReactNode } from "react"
import { StyleSheet, View } from "react-native"
import { color, INSET } from "../ui/theme.ts"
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
      <ThreadHead
        thread={props.thread}
        head={props.head}
        note={props.note}
        stale={props.stale}
        finishedAt={props.finishedAt}
        words={props.words}
        server={props.server}
      />
      {props.children}
    </View>
  )
}

const styles = StyleSheet.create({
  top: {
    marginHorizontal: -INSET,
    marginTop: -INSET,
    paddingHorizontal: INSET,
    paddingTop: 16,
    paddingBottom: 20,
    backgroundColor: color.side,
  },
})
