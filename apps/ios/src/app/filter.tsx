// What to show: whole servers, single sessions from any server, or both.
import { lastSegment, pinWords, splitKey } from "@threadwrangler/core"
import { router } from "expo-router"
import type { ReactNode } from "react"
import { Pressable, ScrollView, StyleSheet, View } from "react-native"
import { Button, Icon, T } from "../ui/kit.tsx"
import { ServerBadge } from "../ui/ServerBadge.tsx"
import { useServers, useServersHome } from "../ui/servers.tsx"
import { color, font, pt } from "../ui/theme.ts"
import { pinAndRestart, walk } from "../ui/walk.ts"

const threads = (n: number) => `${n} ${n === 1 ? "thread" : "threads"}`
const needs = (n: number) => `${n} ${n === 1 ? "needs" : "need"} you`

export default function Filter() {
  const { home, entries } = useServers()
  const state = useServersHome()
  // A chat is pinned on the server it came from.
  const pinSession = (key: string, id: string, pinned: boolean) => {
    const server = splitKey(key).server
    const hub = entries.find((e) => e.server.origin === server)?.hub
    if (hub) void pinAndRestart(hub, id, pinned, home.refresh)
  }
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      style={styles.screen}
    >
      {state.serverChoices.length > 0 && (
        <>
          <T accessibilityRole="header" style={styles.heading}>
            Servers
          </T>
          {state.serverChoices.map((s) => (
            <Check
              key={s.origin}
              checked={s.checked}
              title={<ServerBadge server={s.origin} size="row" full />}
              note={threads(s.threads)}
              count={s.needsYou}
              onPress={() => {
                walk.reset()
                home.toggleServer(s.origin)
              }}
            />
          ))}
        </>
      )}
      {state.sessionChoices.length > 0 && (
        <>
          <T accessibilityRole="header" style={styles.heading}>
            Sessions
          </T>
          {state.sessionChoices.map((s) => (
            <Check
              key={s.key}
              checked={s.checked}
              disabled={!!s.included}
              title={s.title}
              note={
                <View style={styles.from}>
                  {s.server && !s.included && (
                    <ServerBadge server={splitKey(s.key).server} size="meta" full />
                  )}
                  <T style={[styles.meta, styles.rest]} numberOfLines={1}>
                    {(s.included
                      ? [`Included with ${s.included}`, threads(s.threadCount)]
                      : [lastSegment(s.directory), threads(s.threadCount)]
                    )
                      .filter(Boolean)
                      .join(" · ")}
                  </T>
                </View>
              }
              count={s.needsYouCount}
              onPress={() => {
                walk.reset()
                home.toggleSession(s.key)
              }}
              pin={{
                pinned: s.pinned,
                label: pinWords(s.title, s.pinned),
                onPin: () => pinSession(s.key, s.id, !s.pinned),
              }}
            />
          ))}
        </>
      )}
      {state.filtered && state.count === 0 && (
        <T style={styles.meta}>No threads match this filter.</T>
      )}
      <Button label={`Show ${threads(state.count)}`} onPress={() => router.back()} />
      {state.filtered && (
        <Button
          quiet
          label="Show everything"
          onPress={() => {
            walk.reset()
            home.showAll()
          }}
        />
      )}
    </ScrollView>
  )
}

function Check(props: {
  checked: boolean
  disabled?: boolean
  title: ReactNode
  note: ReactNode
  count: number
  onPress: () => void
  pin?: { pinned: boolean; label: string; onPin: () => void }
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: props.checked, disabled: props.disabled }}
      disabled={props.disabled}
      onPress={props.onPress}
      style={[styles.row, props.disabled && styles.included]}
    >
      <Icon
        name={props.checked ? "checkmark.circle.fill" : "circle"}
        tint={props.checked ? color.primary : color.borderStrong}
        size={24}
      />
      <View style={styles.grow}>
        {typeof props.title === "string" ? <T numberOfLines={2}>{props.title}</T> : props.title}
        {typeof props.note === "string" ? <T style={styles.meta}>{props.note}</T> : props.note}
      </View>
      {props.count > 0 && <T style={styles.meta}>{needs(props.count)}</T>}
      {props.pin && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={props.pin.label}
          onPress={props.pin.onPin}
          style={styles.pin}
        >
          <Icon
            name={props.pin.pinned ? "pin.fill" : "pin"}
            size={18}
            tint={props.pin.pinned ? color.foreground : color.mutedForeground}
          />
        </Pressable>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  screen: { backgroundColor: color.background },
  content: { padding: 16, gap: 8 },
  heading: { fontFamily: font.serifMedium, fontSize: pt(20), marginTop: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52 },
  grow: { flex: 1 },
  included: { opacity: 0.5 },
  pin: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  meta: { fontSize: pt(13), color: color.mutedForeground },
  from: { flexDirection: "row", alignItems: "center", gap: 8 },
  rest: { flexShrink: 1 },
})
