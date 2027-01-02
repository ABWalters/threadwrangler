// The ⋯ menu of Home and the unread activity the bell counts.
import { type ActivityRow, activityRows, markAllSeen } from "@threadwrangler/core"
import { router } from "expo-router"
import type { useServers } from "../ui/servers.tsx"
import { type Choice, choose } from "../ui/settings/choose.ts"

type Servers = ReturnType<typeof useServers>

// Each server is told about its own threads.
export function markSeen(servers: Servers, rows: ActivityRow[]): void {
  for (const { server, hub } of servers.entries) {
    const own = rows.filter((row) => row.server === server.origin)
    if (!own.some((row) => row.unread)) continue
    void markAllSeen(hub.ports.transport, own).then(hub.home.refresh, (error: Error) =>
      servers.notices.notify({ text: error.message }),
    )
  }
}

// Home's ⋯ choices. The native menu on a phone and the iPad sheet both use this list.
export function homeChoices(
  servers: Servers,
  settings: () => void = () => router.push("/settings"),
): Choice[] {
  return [
    ["Snoozed", () => servers.home.navigate("#snoozed")],
    ["Archived", () => servers.home.navigate("#archived")],
    [
      "Mark all seen",
      () => {
        const state = servers.home.getSnapshot()
        markSeen(servers, activityRows(state.all.filter(state.shows)))
      },
    ],
    ["Settings", settings],
  ]
}

export function homeMenu(servers: Servers, settings?: () => void) {
  choose(undefined, homeChoices(servers, settings))
}
