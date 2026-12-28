// Home's title: how many threads need you. Its chevron opens the filter, and a second line names
// what the filter shows. A phone puts it in the bar (as the header title); an iPad puts it at the
// top of the list's column. Snoozed and Archived name their own list instead, with no filter.
import { type ServersSnapshot, titleWords } from "@threadwrangler/core"
import { router } from "expo-router"
import { Pressable, StyleSheet, View } from "react-native"
import { Icon, T } from "../ui/kit.tsx"
import { color, font, pt } from "../ui/theme.ts"

// What the bar says, from the core: the title, and the line under it when there is one.
function words(state: ServersSnapshot): { title: string; note: string } {
  const view = state.awayView
  return titleWords({
    loading: state.loading,
    offline: state.offline,
    readAt: state.readAt,
    title: state.title,
    awayView: view,
    awayCount: view ? state[view].length : 0,
    snoozedUntil: state.snoozed[0]?.thread.snoozed?.until ?? null,
  })
}

export function HomeTitle({ state, filters }: { state: ServersSnapshot; filters: boolean }) {
  const { title, note } = words(state)
  // Nothing opens or filters until the list has loaded.
  const shut = state.loading || (state.offline && !state.readAt)
  // A filter still applies to Snoozed and Archived, so its line stays there too, and opens the
  // filter (where Show everything clears it). The chevron is for the open list only.
  const open = filters && !shut
  const label = open && state.label ? state.label : null
  const second = label ?? note
  return (
    <Pressable
      disabled={!open}
      accessibilityRole={open ? "button" : undefined}
      accessibilityLabel={
        open
          ? [title, label && `Showing ${label}`, "Change the filter"].filter(Boolean).join(". ")
          : undefined
      }
      onPress={() => router.push("/filter")}
      style={styles.block}
    >
      <View style={styles.row}>
        <T accessibilityRole="header" numberOfLines={1} style={styles.title}>
          {title}
        </T>
        {open && !state.awayView && (
          <Icon name="chevron.down" size={12} tint={color.mutedForeground} />
        )}
      </View>
      {!!second && (
        <View style={styles.row}>
          {!!label && (
            <Icon name="line.3.horizontal.decrease" size={13} tint={color.mutedForeground} />
          )}
          <T numberOfLines={1} style={[styles.second, label ? styles.label : null]}>
            {second}
          </T>
        </View>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  block: { flexShrink: 1, gap: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: {
    fontFamily: font.serif,
    fontSize: pt(24),
    lineHeight: pt(28),
    letterSpacing: -0.4,
    flexShrink: 1,
  },
  second: { fontSize: pt(13), lineHeight: pt(16), color: color.mutedForeground, flexShrink: 1 },
  label: { color: color.foreground, fontFamily: font.medium },
})
