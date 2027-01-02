// The one snackbar: a send that can still be taken back, else the core's notices, one at a time. A
// notice's own Undo goes first. It floats above the composer on a thread page (inside its dock) and
// at the bottom of Home, never in the page's flow.
import { NOTICE_MS } from "@threadwrangler/core"
import { useEffect } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { useStore } from "../ui/hub.tsx"
import { T } from "../ui/kit.tsx"
import { useServers } from "../ui/servers.tsx"
import { color, font } from "../ui/theme.ts"
import { Ring } from "./Ring.tsx"
import { SendSnack, useSendPill } from "./SendSnack.tsx"

// `here` is the thread on screen, null on Home.
export function Snack({ here = null }: { here?: string | null }) {
  const { notices } = useServers()
  const sent = useSendPill(here)
  const notice = useStore(notices)[0]
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => notices.dismiss(notice.id), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice, notices])
  if (sent && !notice?.undo) return <SendSnack {...sent} />
  if (!notice) return null
  return (
    <View style={styles.snack} accessibilityRole="alert">
      {notice.undo && <Ring key={notice.id} left={NOTICE_MS} ms={NOTICE_MS} />}
      <T style={styles.text}>{notice.text}</T>
      {notice.action && (
        <Pressable
          accessibilityRole="button"
          hitSlop={12}
          onPress={() => {
            notice.action?.run()
            notices.dismiss(notice.id)
          }}
        >
          <T style={[styles.text, styles.action]}>{notice.action.label}</T>
        </Pressable>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  snack: {
    flexDirection: "row",
    gap: 16,
    alignItems: "center",
    alignSelf: "center",
    marginBottom: 8,
    marginHorizontal: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: color.primary,
  },
  text: { color: color.onPrimary, flexShrink: 1 },
  action: { fontFamily: font.bold },
})
