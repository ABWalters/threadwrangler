// The top of a thread page: the title, the agent's newest words and one small line. The line opens in
// place to the goal, the milestones, the server and the session, so the page starts with the words.
// Every word comes from the core (threadHeader). The bar above keeps the status. While the page opens
// with nothing known (no Home row), the same lines are kept, blank, so nothing moves when it arrives.
import type { Notification, Stale, Thread } from "@threadwrangler/contract"
import { type PageHead, threadHeader } from "@threadwrangler/core"
import { useEffect, useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { Icon, T } from "../ui/kit.tsx"
import { Mark } from "../ui/PageHeading.tsx"
import { color, font, pt } from "../ui/theme.ts"
import { PlanRows, Segments } from "./Plan.tsx"
import { type } from "./text.ts"

type Server = { name: string; address: string | null }

const BLANK = "\u00a0"

export function ThreadHead(props: {
  // Null while the page opens and this device has no Home row for the thread.
  thread: Thread | null
  head: PageHead | null
  note: Notification | undefined
  stale: Stale | null
  finishedAt: string | null
  // Whether the agent's words show (not while a send is on its way).
  words: boolean
  server: Server | null
  // The status (dot and label) on a line of its own above the title, for a phone, whose bar has no
  // room for it. It is never cut short.
  statusAbove?: boolean
}) {
  const [now, setNow] = useState(() => Date.now())
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])
  const h =
    props.thread && props.head
      ? threadHeader(
          props.thread,
          {
            head: props.head,
            note: props.note,
            stale: props.stale,
            finishedAt: props.finishedAt,
            server: props.server,
          },
          now,
        )
      : null
  return (
    <View>
      {props.statusAbove && (
        <View style={[styles.status, !h && styles.blank]} accessibilityElementsHidden={!h}>
          <Mark tone={props.head?.tone ?? "quiet"} />
          <T style={[styles.statusWord, props.head?.tone === "needs" && { color: color.agentInk }]}>
            {h ? h.status : BLANK}
          </T>
        </View>
      )}
      <T accessibilityRole="header" style={[type.title, !h && styles.blank]}>
        {h ? h.title : BLANK}
      </T>
      <View style={styles.say}>
        {props.words && !!h?.note && (
          <View>
            <T style={[styles.words, h.old && type.muted]}>{h.note}</T>
            {h.old && <T style={[type.small, type.muted]}>{h.said}</T>}
          </View>
        )}
        {props.words && !h && <T style={[styles.words, styles.blank]}>{BLANK}</T>}
        {/* The row is 44 pt to tap; its padding is cancelled so the spacing is the design's. */}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open, disabled: !h }}
          accessibilityLabel={h ? `${h.meta}, ${open ? "hide" : "show"} details` : undefined}
          accessibilityElementsHidden={!h}
          disabled={!h}
          onPress={() => setOpen(!open)}
          style={[styles.line, !h && styles.blank]}
        >
          {h?.plan && <Segments plan={h.plan} short />}
          <T style={[type.small, type.muted]}>{h ? h.meta : BLANK}</T>
          <Icon name={open ? "chevron.up" : "chevron.down"} size={13} />
        </Pressable>
      </View>
      {open && h && (
        <View style={styles.opened}>
          {!!h.goal && (
            <T style={[type.body, type.muted]}>
              <T style={[type.body, styles.goalWord]}>Goal</T> {h.goal}
            </T>
          )}
          {h.plan && <PlanRows plan={h.plan} />}
          <View style={styles.where}>
            {h.server && <T style={[type.small, styles.serverName]}>{h.server.name}</T>}
            <T style={[type.small, type.muted]}>{h.session}</T>
            {h.server?.address && <T style={[type.small, type.muted]}>{h.server.address}</T>}
          </View>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  blank: { opacity: 0 },
  status: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
  statusWord: {
    fontFamily: font.bold,
    fontSize: pt(13),
    lineHeight: pt(17),
    color: color.foreground,
  },
  say: { marginTop: 10 },
  words: { fontFamily: font.medium, fontSize: 17, lineHeight: 24 },
  line: {
    minHeight: 44,
    marginTop: -10,
    marginBottom: -13,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  opened: {
    gap: 12,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderColor: color.border,
  },
  goalWord: { fontFamily: font.bold, color: color.foreground },
  where: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 2,
    columnGap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: color.border,
  },
  serverName: { fontFamily: font.medium, color: color.foreground },
})
