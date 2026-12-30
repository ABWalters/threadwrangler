// iPad: the list beside the page. It opens on Today.
import {
  entryKey,
  leavingTo,
  openingHead,
  queueEntries,
  splitKey,
  threadKey,
} from "@threadwrangler/core"
import { router, Stack, useFocusEffect } from "expo-router"
import { useCallback, useState } from "react"
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import type { Head } from "../page/NativeThread.tsx"
import { alone, FilterStrip } from "../ui/FilterStrip.tsx"
import { useStore } from "../ui/hub.tsx"
import { Icon, IconButton, T } from "../ui/kit.tsx"
import { headingServer, PageHeading } from "../ui/PageHeading.tsx"
import { HubScope, useServers, useServersHome } from "../ui/servers.tsx"
import { SettingsScreen } from "../ui/settings/SettingsScreen.tsx"
import { ThreadPage } from "../ui/ThreadPage.tsx"
import { color, font, SIDE_WIDTH, shadow } from "../ui/theme.ts"
import { useQueue } from "../ui/useQueue.ts"
import { walk } from "../ui/walk.ts"
import { pageMenu } from "./actions.ts"
import { BottomBar } from "./BottomBar.tsx"
import { HomeTitle } from "./HomeTitle.tsx"
import { List } from "./List.tsx"
import { homeMenu } from "./menu.ts"
import { Overview } from "./Overview.tsx"
import { Snack } from "./Snack.tsx"
import { useLeave } from "./useLeave.ts"

export function Wide() {
  const servers = useServers()
  const state = useServersHome()
  const open = useStore(servers.selection)
  const insets = useSafeAreaInsets()
  const [side, setSide] = useState(true)
  const [loads, setLoads] = useState(0)
  const [head, setHead] = useState<Head | null>(null)
  const { refresh } = servers.home
  useFocusEffect(useCallback(() => refresh(), [refresh]))
  // Settings take the place of a page, beside the list.
  const [settings, setSettings] = useState(false)
  const select = (server: string, id: string) => {
    setSettings(false)
    servers.selection.set({ server, id })
  }
  // Put away or done from the menu: the walk's next thread opens beside the list; else Home.
  const leave = () => {
    if (!open) return clear()
    const key = threadKey(open.server, open.id)
    const to = leavingTo(walk, queueEntries(state), key)
    if (!to) return clear()
    const at = splitKey(to)
    select(at.server, at.id)
  }
  const clear = () => {
    walk.reset()
    setSettings(false)
    servers.selection.set(null)
  }
  const openSettings = () => {
    clear()
    setSettings(true)
  }
  const around = useQueue(open?.server ?? "", open?.id ?? "")
  const key = open ? threadKey(open.server, open.id) : null
  const hub = open ? servers.entry(open.server)?.hub : undefined
  const row = [...state.all, ...state.away].find((e) => entryKey(e) === key)
  const listed = row?.thread
  const thread = head?.thread ?? listed
  // Until the page speaks, its bar takes what Home knows of it (as on the phone). With the web page
  // (native pages off) the page draws its own bar, so this one stays away.
  const native = useStore(hub?.nativePage ?? servers.nativePage)
  const known = openingHead(row)
  const bar: Head | null = !native
    ? null
    : (head ??
      (listed && known
        ? { ...known.head, thread: listed, openEarlier: () => {}, past: false }
        : null))
  useLeave(open?.server ?? null, open?.id ?? null, thread?.title ?? "")
  const filters = servers.entries.length > 1 || state.sessionChoices.length > 0

  return (
    <View style={[styles.screen, head && styles.tinted, { paddingTop: insets.top }]}>
      <Stack.Screen options={{ headerShown: false }} />
      {side && (
        <View style={[styles.side, { marginBottom: Math.max(insets.bottom, 10) }]}>
          <View style={styles.bar}>
            {state.awayView ? (
              <IconButton
                icon="chevron.left"
                label="Back to Home"
                onPress={() => servers.home.navigate("#needs")}
              />
            ) : (
              <IconButton
                icon="sidebar.left"
                label="Hide the list"
                onPress={() => setSide(false)}
              />
            )}
            <View style={styles.grow} />
            <IconButton icon="bell" label="Activity" onPress={() => router.push("/activity")} />
            <IconButton
              icon="ellipsis"
              label="More"
              onPress={() => homeMenu(servers, openSettings)}
            />
          </View>
          <ScrollView
            contentContainerStyle={styles.list}
            refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}
          >
            {!state.awayView && (
              <Pressable
                accessibilityRole="button"
                onPress={clear}
                style={[styles.today, !open && styles.todayOn]}
              >
                <Icon name="calendar" />
                <T style={styles.todayText}>Today</T>
              </Pressable>
            )}
            <HomeTitle state={state} filters={filters} />
            <List open={key} onOpen={select} />
          </ScrollView>
          <Snack sends={!open} />
          <BottomBar />
        </View>
      )}
      <View style={styles.page}>
        {settings && !open ? (
          <SettingsScreen onClose={() => setSettings(false)} />
        ) : open && hub ? (
          <HubScope key={key} server={open.server}>
            <View style={styles.bar}>
              {!side && (
                <IconButton
                  icon="sidebar.left"
                  label="Show the list"
                  onPress={() => setSide(true)}
                />
              )}
              {bar ? (
                <PageHeading head={bar} wide {...headingServer(servers, open.server)} />
              ) : (
                <View style={styles.grow} />
              )}
              <IconButton
                icon="chevron.left"
                label="Previous in queue"
                disabled={!around.previous}
                onPress={() =>
                  around.previous && select(around.previous.server, around.previous.id)
                }
              />
              <IconButton
                icon="chevron.right"
                label="Next in queue"
                disabled={!around.next}
                onPress={() => around.next && select(around.next.server, around.next.id)}
              />
              {thread && (
                <IconButton
                  icon="ellipsis"
                  label="More"
                  onPress={() =>
                    pageMenu(hub, thread, {
                      reload: () => setLoads((n) => n + 1),
                      after: leave,
                      head,
                    })
                  }
                />
              )}
            </View>
            {!side && <FilterStrip inset note={alone(around)} />}
            <ThreadPage
              key={`${key} ${loads}`}
              id={open.id}
              title={thread?.title}
              entry={row}
              onHome={clear}
              onPage={(id, server = open.server) => select(server, id)}
              onHead={setHead}
            />
          </HubScope>
        ) : (
          <>
            {!side && (
              <View style={styles.bar}>
                <IconButton
                  icon="sidebar.left"
                  label="Show the list"
                  onPress={() => setSide(true)}
                />
              </View>
            )}
            <Overview state={state} onOpen={select} />
          </>
        )}
        {!side && <Snack sends={!open} />}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, flexDirection: "row", backgroundColor: color.background },
  // Behind a native thread page, which alone reports a head: the tint of its top.
  tinted: { backgroundColor: color.side },
  side: {
    width: SIDE_WIDTH,
    marginLeft: 10,
    marginTop: 6,
    paddingBottom: 12,
    borderRadius: 26,
    backgroundColor: color.side,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.borderStrong,
    ...shadow,
  },
  bar: { flexDirection: "row", gap: 8, padding: 10 },
  grow: { flex: 1 },
  list: { paddingHorizontal: 12, paddingBottom: 16, gap: 14 },
  today: { flexDirection: "row", gap: 10, alignItems: "center", padding: 12, borderRadius: 14 },
  todayOn: { backgroundColor: color.border },
  todayText: { fontFamily: font.bold },
  page: { flex: 1 },
})
