// The Finished block at the top of a finished page (design B1, docs/design/2026-12-28-finished): a
// ring with a tick, "Finished." with a green hand-drawn underline, how long the work took, the
// result, and a last row that opens the page's blocks. The underline draws once per finish in this
// app session (takeFinishStamp), like the web.
import { takeFinishStamp } from "@threadwrangler/core"
import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { DrawnUnderline } from "../ui/DrawnUnderline.tsx"
import { Icon, T } from "../ui/kit.tsx"
import { color } from "../ui/theme.ts"
import { type } from "./text.ts"

export function FinishCard(props: {
  // Names this finish, so its underline draws once: the thread and when it finished.
  stampKey: string
  took: string | null
  result: string | null
  // The blocks under the card, and whether they are open.
  count: number
  open: boolean
  onToggle: () => void
}) {
  const [play] = useState(() => takeFinishStamp(props.stampKey))
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.ring}>
          <Icon name="checkmark" size={16} tint={color.done} />
        </View>
        <View style={styles.title}>
          <View style={styles.word}>
            <T style={type.heading}>Finished.</T>
            <DrawnUnderline color={color.done} play={play} />
          </View>
          {props.took && <T style={[type.heading, type.muted]}>Took {props.took}.</T>}
        </View>
      </View>
      {props.result && <T style={type.body}>{props.result}</T>}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: props.open }}
        onPress={props.onToggle}
        style={styles.row}
      >
        <T style={type.small}>
          {props.open
            ? "Hide the page"
            : `Show the page · ${props.count} ${props.count === 1 ? "block" : "blocks"}`}
        </T>
        <Icon
          name={props.open ? "chevron.up" : "chevron.down"}
          size={14}
          tint={color.mutedForeground}
        />
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  card: { padding: 18, gap: 12, borderRadius: 18, borderWidth: 1, borderColor: color.border },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  ring: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.border,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    columnGap: 6,
  },
  word: { alignSelf: "flex-start" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.border,
  },
})
