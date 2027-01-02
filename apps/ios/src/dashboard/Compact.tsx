// One column: iPhone and a narrow Split View. Native bars over the list.
import { activityRows } from "@threadwrangler/core"
import { router, Stack, useFocusEffect } from "expo-router"
import { useCallback, useEffect } from "react"
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { useStore } from "../ui/hub.tsx"
import { useServers, useServersHome } from "../ui/servers.tsx"
import { color } from "../ui/theme.ts"
import { walk } from "../ui/walk.ts"
import { BottomBar } from "./BottomBar.tsx"
import { HomeTitle } from "./HomeTitle.tsx"
import { List } from "./List.tsx"
import { homeChoices } from "./menu.ts"
import { Snack } from "./Snack.tsx"

const open = (server: string, id: string) =>
  router.push({ pathname: "/thread/[id]", params: { id, server } })

export function Compact() {
  const servers = useServers()
  const state = useServersHome()
  const insets = useSafeAreaInsets()
  const unread = activityRows(state.all.filter(state.shows)).filter((row) => row.unread).length
  const filters = servers.entries.length > 1 || state.sessionChoices.length > 0
  // Coming back from a page: what it changed is read again.
  const { refresh } = servers.home
  // Being on Home also ends the walk: the next thread opened from here starts a new one.
  useFocusEffect(
    useCallback(() => {
      refresh()
      walk.reset()
    }, [refresh]),
  )
  // A page that was beside the list when the window became narrow stays on screen.
  const selected = useStore(servers.selection)
  useEffect(() => {
    if (!selected) return
    servers.selection.set(null)
    open(selected.server, selected.id)
  }, [selected, servers.selection])

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTransparent: true,
          title: "",
          // The title is the bar's title, from its left edge; its chevron opens the filter.
          headerTitleAlign: "left",
          headerTitle: () => <HomeTitle state={state} filters={filters} />,
        }}
      />
      <Stack.Toolbar placement="left">
        {state.awayView ? (
          <Stack.Toolbar.Button
            icon="chevron.left"
            onPress={() => servers.home.navigate("#needs")}
          />
        ) : null}
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          accessibilityLabel="Activity"
          onPress={() => router.push("/activity")}
        >
          <Stack.Toolbar.Icon sf="bell" />
          {unread > 0 && <Stack.Toolbar.Badge>{String(unread)}</Stack.Toolbar.Badge>}
        </Stack.Toolbar.Button>
        <Stack.Toolbar.Menu icon="ellipsis" accessibilityLabel="More">
          {homeChoices(servers).map(([label, run]) => (
            <Stack.Toolbar.MenuAction key={label} onPress={run}>
              {label}
            </Stack.Toolbar.MenuAction>
          ))}
        </Stack.Toolbar.Menu>
      </Stack.Toolbar>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 90 }]}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}
      >
        <List onOpen={open} />
      </ScrollView>
      <View
        pointerEvents="box-none"
        style={[styles.bottom, { bottom: Math.max(insets.bottom - 8, 10) }]}
      >
        <Snack />
        <BottomBar />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  content: { paddingHorizontal: 16, paddingTop: 8, gap: 18 },
  bottom: { position: "absolute", left: 0, right: 0 },
})
