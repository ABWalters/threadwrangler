// One thread, as a flat row (design A, docs/design/2026-12-29-home-mail): the orb in a ring of its
// milestones, the title (bold when it has changed), the host and the summary, and one mark at the
// right. What it says comes from the core's mailRow; this only draws it.
import type { HomeEntry } from "@threadwrangler/contract"
import { backLine, backUnseen, mailRow, type RowMark, unsentLine } from "@threadwrangler/core"
import { Link } from "expo-router"
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native"
import { useHub, useStore } from "../ui/hub.tsx"
import { Icon, T } from "../ui/kit.tsx"
import { MilestoneRing } from "../ui/MilestoneRing.tsx"
import { NudgeButton } from "../ui/NudgeButton.tsx"
import { Orb } from "../ui/Orb.tsx"
import { useOrbId, useServers } from "../ui/servers.tsx"
import { color, font, pt } from "../ui/theme.ts"
import { pinChoice } from "./actions.ts"
import { useWide } from "./useWide.ts"

type Props = {
  entry: HomeEntry
  selected?: boolean
  onOpen: (id: string) => void
  // Which server it is from, while more than one shows. Its name comes before the summary.
  from?: { server: string; offline: boolean } | undefined
}

export function Card({ entry, selected, onOpen, from }: Props) {
  const hub = useHub()
  const w = entry.thread
  const orb = useOrbId(w.id)
  const back = backUnseen(w, hub.ports.storage)
  const unsent = unsentLine(useStore(hub.tray), w.id, Date.now())
  // The server's name, as its badge says it (the origin is not a name).
  const servers = useServers()
  const row = mailRow(entry, {
    host: from ? (servers.entry(from.server)?.label.name ?? null) : null,
    unsent,
    back: back ? backLine(back).join(" · ") : null,
  })
  // A press opens the thread (the list's own handler, so Wide keeps its split view). Press and hold
  // shows the thread's preview, and the chat's pin menu beside it. No preview beside the list.
  const pin = pinChoice(hub, w)
  const wide = useWide()
  return (
    <Link
      href={{ pathname: "/thread/[id]", params: { id: w.id, server: hub.origin } }}
      asChild
      onPress={(event) => {
        event.preventDefault()
        onOpen(w.id)
      }}
    >
      <Link.Trigger>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={row.label}
          // One style object: Link merges a child's props, and a style array would not survive it.
          style={StyleSheet.flatten([styles.row, selected && styles.selected])}
        >
          <MilestoneRing ring={row.ring}>
            <Orb id={orb} size={32} />
          </MilestoneRing>
          <View style={styles.body}>
            <View style={styles.top}>
              <T
                style={[styles.title, row.updated ? styles.updated : styles.quiet]}
                numberOfLines={1}
              >
                {row.title}
              </T>
              {row.pinned && <Icon name="pin.fill" size={12} tint={color.mutedForeground} />}
              {row.working && <ActivityIndicator size="small" color={color.agent} />}
              <T style={styles.time}>{row.time}</T>
            </View>
            <T style={[styles.line, lineTone(row)]} numberOfLines={2}>
              {!!row.host && <T style={styles.host}>{`${row.host} · `}</T>}
              {row.summary}
            </T>
            {row.nudge && entry.stale && (
              <NudgeButton
                thread={w.id}
                stale={entry.stale}
                nudge={entry.nudge}
                onDone={hub.home.refresh}
              />
            )}
          </View>
          <Mark mark={row.mark} />
        </Pressable>
      </Link.Trigger>
      {!wide && <Link.Preview />}
      {pin && (
        <Link.Menu>
          <Link.MenuAction title={pin[0]} onPress={pin[1]} />
        </Link.Menu>
      )}
    </Link>
  )
}

// The summary's colour: the agent's while a message is on its way, the alert's when it is not sent,
// ink once the thread has changed, and quiet otherwise.
function lineTone(row: { tone: string; updated: boolean }) {
  if (row.tone === "unsent") return styles.unsent
  if (row.tone === "sending") return styles.sending
  return row.updated ? styles.updatedLine : styles.muted
}

// The one mark: a count of what needs you, or a dot when only changes wait.
function Mark({ mark }: { mark: RowMark | null }) {
  // A fixed column, so counts and dots line up.
  return (
    <View style={styles.slot}>
      {mark?.kind === "count" && (
        <View style={styles.count}>
          <T style={styles.countText}>{String(mark.count)}</T>
        </View>
      )}
      {mark?.kind === "dot" && <View style={styles.dot} />}
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingRight: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.border,
    backgroundColor: color.background,
  },
  selected: { backgroundColor: color.muted },
  body: { flex: 1, gap: 3 },
  top: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { flex: 1, fontSize: pt(16) },
  updated: { fontFamily: font.bold, color: color.foreground },
  quiet: { fontFamily: font.sans, color: color.foreground },
  time: { fontSize: pt(13), color: color.mutedForeground },
  line: { lineHeight: pt(20) },
  updatedLine: { color: color.foreground },
  muted: { color: color.mutedForeground },
  sending: { color: color.agentInk },
  unsent: { color: color.destructive },
  host: { color: color.mutedForeground },
  count: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.agent,
  },
  countText: { color: color.background, fontFamily: font.bold, fontSize: pt(12) },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.agent },
  slot: { width: 22, alignItems: "center", justifyContent: "center" },
})
