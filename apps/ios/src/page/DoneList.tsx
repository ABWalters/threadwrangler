// The blocks the user is done with, listed at the end of the page with a Reopen for each. A reopen is
// a draft: it goes with the next Send.
import type { BlockView } from "@threadwrangler/contract"
import { blockLead } from "@threadwrangler/core"
import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { Icon, T } from "../ui/kit.tsx"
import { color } from "../ui/theme.ts"
import { type } from "./text.ts"

export function DoneList({
  blocks,
  onReopen,
}: {
  blocks: BlockView[]
  onReopen: (block: BlockView) => void
}) {
  const [open, setOpen] = useState(true)
  return (
    <View style={styles.list}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${blocks.length} done`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.head}
      >
        <Icon name="checkmark" size={13} tint={color.mutedForeground} />
        <T style={[type.small, type.strong]}>{blocks.length} done</T>
        <Icon
          name={open ? "chevron.down" : "chevron.right"}
          size={12}
          tint={color.mutedForeground}
        />
      </Pressable>
      {open
        ? blocks.map((block) => (
            <View key={block.id} style={styles.row}>
              <T style={[type.small, type.muted, styles.name]} numberOfLines={1}>
                {blockLead(block.tree) || "Block"}
              </T>
              <Pressable accessibilityRole="button" onPress={() => onReopen(block)} hitSlop={10}>
                <T style={[type.small, type.strong]}>Reopen</T>
              </Pressable>
            </View>
          ))
        : null}
    </View>
  )
}

const styles = StyleSheet.create({
  list: { marginTop: 24, borderTopWidth: 1, borderTopColor: color.border },
  head: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 44,
    borderTopWidth: 1,
    borderTopColor: color.border,
  },
  name: { flex: 1 },
})
