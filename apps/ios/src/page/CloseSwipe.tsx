// Swipe a block left for Done, as a Home card swipes to Snooze or Archive. An open Ask says "Skip and
// close": its question is skipped, then the block closes (core closing.ts). The close is a draft: it
// goes with the next Send.
import type { BlockView } from "@threadwrangler/contract"
import { closable } from "@threadwrangler/core"
import type { SFSymbol } from "expo-symbols"
import { type ReactNode, useRef } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable"
import { Icon, T } from "../ui/kit.tsx"
import { color, font, INSET, pt } from "../ui/theme.ts"
import { usePage } from "./context.ts"

// Whether a block can be swiped to Done here: the page is open, not finished, and the block closable.
export const swipeToClose = (block: BlockView, finished: boolean) => !finished && closable(block)

export function CloseSwipe({ block, children }: { block: BlockView; children: ReactNode }) {
  const { page } = usePage()
  const row = useRef<SwipeableMethods>(null)
  const open = block.interactive?.type === "ask" || block.interactive?.type === "asks"
  const skip = open && !block.answered
  const label = skip ? "Skip and close" : "Done"
  const close = () => {
    row.current?.close()
    page.closeBlock(block, "close")
  }
  const tray = () => (
    <View style={styles.tray}>
      <Action icon={skip ? "forward.end" : "checkmark"} label={label} onPress={close} />
    </View>
  )
  return (
    <View accessibilityActions={[{ name: label }]} onAccessibilityAction={close}>
      {/* The swipe row draws the tray behind its content at all times and clips to its own box. So the
          content is opaque, and the row reaches the sheet's edges to keep the change bar, which sits
          in the margin, inside it. */}
      <ReanimatedSwipeable
        ref={row}
        renderRightActions={tray}
        overshootRight={false}
        containerStyle={styles.row}
        childrenContainerStyle={styles.content}
      >
        {children}
      </ReanimatedSwipeable>
    </View>
  )
}

function Action(props: { icon: SFSymbol; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={styles.action}
    >
      <Icon name={props.icon} tint={color.onPrimary} />
      <T style={styles.label}>{props.label}</T>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { marginHorizontal: -INSET },
  content: { paddingHorizontal: INSET, backgroundColor: color.background },
  tray: { flexDirection: "row", paddingLeft: 8, paddingRight: INSET },
  action: {
    width: 88,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: color.primary,
    paddingHorizontal: 8,
  },
  label: {
    fontSize: pt(13),
    fontFamily: font.medium,
    color: color.onPrimary,
    textAlign: "center",
  },
})
