// One thread on a narrow screen: a native bar over the hub's page. A wide screen shows it
// beside the list instead.

import { isThreadId } from "@threadwrangler/contract"
import {
  leavingTo,
  openingHead,
  queueEntries,
  seeBack,
  splitKey,
  threadKey,
} from "@threadwrangler/core"
import { router, Stack, useLocalSearchParams } from "expo-router"
import { useEffect, useRef, useState } from "react"
import { ActionSheetIOS, StyleSheet, useWindowDimensions, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { archivePage, pageParts, shelve, snoozeChoices } from "../../dashboard/actions.ts"
import { useLeave } from "../../dashboard/useLeave.ts"
import { useWide } from "../../dashboard/useWide.ts"
import type { Head } from "../../page/NativeThread.tsx"
import { useHub, useStore } from "../../ui/hub.tsx"
import { headingServer, PageHeading } from "../../ui/PageHeading.tsx"
import { HubScope, useServers, useServersHome } from "../../ui/servers.tsx"
import type { Choice } from "../../ui/settings/choose.ts"
import { ThreadPage } from "../../ui/ThreadPage.tsx"
import { color } from "../../ui/theme.ts"
import { useQueue } from "../../ui/useQueue.ts"
import { walk } from "../../ui/walk.ts"

const home = () => router.dismissTo("/")

// A menu row for a choice. A plain function, not a component: Stack.Toolbar takes its items directly.
const item = ([label, run]: Choice) => (
  <Stack.Toolbar.MenuAction key={label} onPress={run}>
    {label}
  </Stack.Toolbar.MenuAction>
)

// The bar's margins: Back and five buttons (the queue's two, Snooze, Archive and ⋯). The title gets
// the rest: on iOS 26 a title left to fill the space runs under the right-hand buttons.
const BAR_REST = 336

// Which server a thread is on: the one named, by address or by its own id (a link), else the only
// one that has a thread of this id. Where several do, the user is asked.
function useServerOf(id: string, server?: string, from?: string): string | null {
  const { entries } = useServers()
  const state = useServersHome()
  const named = entries.find((e) => e.server.origin === server || (from && e.server.id === from))
  const usable = entries.filter((e) => e.signedIn)
  const having = usable.filter((e) => {
    const home = e.hub.home.getSnapshot()
    return [...home.all, ...home.away].some((x) => x.thread.id === id)
  })
  const waiting = !named && state.servers.some((s) => s.state === "loading")
  const only = having.length === 1 ? having[0] : usable.length === 1 ? usable[0] : undefined
  const found = named ?? (waiting ? undefined : only)
  const ask = !named && !waiting && !found
  // The sheet opens once; `having` is a new list on every render.
  const asked = useRef(false)
  useEffect(() => {
    if (!ask || asked.current) return
    asked.current = true
    if (having.length === 0) return home()
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: "Which server?",
        options: [...having.map((e) => e.label.name), "Cancel"],
        cancelButtonIndex: having.length,
      },
      (index) => {
        const picked = having[index]?.server.origin
        if (picked) router.setParams({ server: picked })
        else home()
      },
    )
  }, [ask, having])
  return found?.server.origin ?? null
}

export default function Screen() {
  const { id, server, from } = useLocalSearchParams<{
    id: string
    server?: string
    from?: string
  }>()
  const origin = useServerOf(id, server, from)
  if (!origin) return <View style={styles.screen} />
  return (
    <HubScope key={`${origin} ${id}`} server={origin}>
      <Page id={id} />
    </HubScope>
  )
}

function Page({ id }: { id: string }) {
  const hub = useHub()
  const servers = useServers()
  const server = hub.origin
  const state = useStore(hub.home)
  const wide = useWide()
  const [loads, setLoads] = useState(0)
  const [reading, setReading] = useState(false)
  const [head, setHead] = useState<Head | null>(null)
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const valid = isThreadId(id)
  const around = useQueue(server, id)
  const homes = useServersHome()
  const step = (to: { server: string; id: string }) =>
    router.replace({ pathname: "/thread/[id]", params: to })
  // Put away or done from the menu: the walk's next thread opens, and Home only when it has none.
  const leave = () => {
    const key = threadKey(server, id)
    const to = leavingTo(walk, queueEntries(homes), key)
    if (!to) return home()
    step(splitKey(to))
  }
  const row = [...state.all, ...state.away].find((e) => e.thread.id === id)
  const listed = row?.thread
  const thread = head?.thread ?? listed
  // Until the page speaks, its bar takes what Home knows of it, so the title is where it will stay.
  // With the web page (native pages off) the page draws its own bar, so this one stays away.
  const native = useStore(useHub().nativePage)
  const known = openingHead(row)
  const bar: Head | null = !native
    ? null
    : (head ??
      (listed && known
        ? { ...known.head, thread: listed, openEarlier: () => {}, past: false }
        : null))

  useLeave(server, !wide && valid ? id : null, thread?.title ?? "")
  // The menus' choices, built from the same lists the sheets on iPad use.
  const menu = thread
    ? pageParts(hub, thread, { reload: () => setLoads((n) => n + 1), after: leave, head })
    : null

  useEffect(() => {
    if (thread) seeBack(thread, hub.ports.storage)
  }, [thread, hub])
  useEffect(() => {
    if (!wide && valid) return
    if (valid) servers.selection.set({ server, id })
    home()
  }, [wide, valid, id, server, servers.selection])
  if (wide || !valid) return null

  return (
    <View style={[styles.screen, head && styles.tinted]}>
      <Stack.Screen
        options={{
          title: "",
          headerBackButtonDisplayMode: "minimal",
          // The bar takes the tint of the thread page's top (see PageBody).
          headerStyle: { backgroundColor: color.side },
          headerShown: !reading,
          gestureEnabled: !reading,
        }}
      />
      {bar && (
        <Stack.Title asChild>
          <PageHeading
            head={bar}
            width={width - insets.left - insets.right - BAR_REST}
            past={bar.past}
            statusAbove
            title={bar.thread.title}
            {...headingServer(servers, server)}
          />
        </Stack.Title>
      )}
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="chevron.left"
          accessibilityLabel="Previous in queue"
          disabled={!around.previous}
          onPress={() => around.previous && step(around.previous)}
        />
        <Stack.Toolbar.Button
          icon="chevron.right"
          accessibilityLabel="Next in queue"
          disabled={!around.next}
          onPress={() => around.next && step(around.next)}
        />
        {thread && (
          <Stack.Toolbar.Menu
            icon={thread.snoozed ? "moon.fill" : "moon"}
            accessibilityLabel={thread.snoozed ? "Change snooze" : "Snooze"}
          >
            {snoozeChoices(hub, thread.id, leave).map(item)}
          </Stack.Toolbar.Menu>
        )}
        {thread?.archived ? (
          <Stack.Toolbar.Button
            icon="tray.and.arrow.up"
            accessibilityLabel="Restore"
            onPress={() => void shelve(hub, thread.id, "restore")}
          />
        ) : (
          thread && (
            <Stack.Toolbar.Button
              icon="archivebox"
              accessibilityLabel="Archive"
              onPress={() => void archivePage(hub, thread, leave)}
            />
          )
        )}
        {menu && (
          <Stack.Toolbar.Menu icon="ellipsis" accessibilityLabel="More">
            {head && (
              <Stack.Toolbar.MenuAction
                disabled
                subtitle={[head.since, head.summary].filter(Boolean).join("\n")}
              >
                {head.owner}
              </Stack.Toolbar.MenuAction>
            )}
            {menu.earlier && item(menu.earlier)}
            {item(menu.reload)}
            {menu.pin && item(menu.pin)}
            <Stack.Toolbar.Menu title={menu.snooze.label}>
              {menu.snooze.choices.map(item)}
            </Stack.Toolbar.Menu>
            {menu.end && item(menu.end)}
            {menu.restore && item(menu.restore)}
            {menu.archive && item(menu.archive)}
          </Stack.Toolbar.Menu>
        )}
      </Stack.Toolbar>
      <ThreadPage
        key={loads}
        id={id}
        onReading={setReading}
        onHead={setHead}
        statusAbove
        title={thread?.title}
        entry={row}
        onHome={home}
        onPage={(next, on = server) => step({ server: on, id: next })}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  // Behind the native page, which alone reports a head: the tint of its top.
  tinted: { backgroundColor: color.side },
})
