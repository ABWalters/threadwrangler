// Snooze and Archive from a swipe or a menu: the native sheet over the core's actions and times.
import { type Thread, UNTIL_REPLY } from "@threadwrangler/contract"
import {
  pinWords,
  REPLY_CHOICE,
  type ShelfAction,
  sayTime,
  shelfChoices,
  snoozeTimes,
} from "@threadwrangler/core"
import { router } from "expo-router"
import { ActionSheetIOS } from "react-native"
import type { Head } from "../page/NativeThread.tsx"
import type { Hub } from "../ui/hub.tsx"
import { pinAndRestart } from "../ui/walk.ts"

export const shelve = (hub: Hub, id: string, action: ShelfAction, until?: string) =>
  hub.shelf.shelve(id, action, until, hub.home.refresh)

// A page's Archive, from its bar or its menu: the page leaves once the hub has put it away.
export async function archivePage(hub: Hub, thread: Thread, after: () => void) {
  if (await shelve(hub, thread.id, "archive")) after()
}

export function chooseSnooze(hub: Hub, id: string, after?: () => void) {
  const times = snoozeTimes(new Date())
  const labels = times.map((t) => `${t.label} · ${sayTime(t.at)}`)
  const pick = labels.length + 1
  ActionSheetIOS.showActionSheetWithOptions(
    {
      title: "Snooze",
      options: [...labels, REPLY_CHOICE, "Pick a time…", "Cancel"],
      cancelButtonIndex: pick + 1,
    },
    async (index) => {
      const until = index === labels.length ? UNTIL_REPLY : times[index]?.at.toISOString()
      if (index === pick) router.push({ pathname: "/snooze", params: { id, server: hub.origin } })
      if (until && (await shelve(hub, id, "snooze", until))) after?.()
    },
  )
}

// The chat a thread belongs to, as the hub last listed it: its id, name and whether it is pinned.
export function chatOf(hub: Hub, thread: Thread) {
  if (!thread.owner) return null
  const state = hub.home.getSnapshot()
  return {
    session: thread.owner,
    title: state.sessions.find((s) => s.id === thread.owner)?.title ?? "this chat",
    pinned: state.all.find((e) => e.thread.id === thread.id)?.pinned ?? false,
  }
}

// Pins or unpins the chat of a thread from a long press on its card.
export function pinMenu(hub: Hub, thread: Thread) {
  const chat = chatOf(hub, thread)
  if (!chat) return
  ActionSheetIOS.showActionSheetWithOptions(
    {
      title: chat.title,
      options: [pinWords(chat.title, chat.pinned), "Cancel"],
      cancelButtonIndex: 1,
    },
    (index) => {
      if (index === 0) void pinAndRestart(hub, chat.session, !chat.pinned, hub.home.refresh)
    },
  )
}

// A page's menu: what it is about, its earlier version, and what can be done with it now.
export function pageMenu(
  hub: Hub,
  thread: Thread,
  { reload, after, head }: { reload: () => void; after: () => void; head: Head | null },
) {
  const choices = shelfChoices(thread)
  const back = (action: "end" | "restore") => () => void shelve(hub, thread.id, action)
  const earlier: [string, () => void][] = head?.earlier
    ? [
        [
          `Earlier version (${head.earlier.blocks === 1 ? "1 block" : `${head.earlier.blocks} blocks`})`,
          head.openEarlier,
        ],
      ]
    : []
  const chat = chatOf(hub, thread)
  const items: [string, () => void][] = [
    ...earlier,
    ["Reload page", reload],
    ...(chat
      ? [
          [
            pinWords(chat.title, chat.pinned),
            () => void pinAndRestart(hub, chat.session, !chat.pinned, reload),
          ] as [string, () => void],
        ]
      : []),
    [choices.snooze, () => chooseSnooze(hub, thread.id, after)],
  ]
  if (choices.end) items.push(["End snooze", back("end")])
  if (choices.restore) items.push(["Restore", back("restore")])
  if (choices.archive) items.push(["Archive", () => void archivePage(hub, thread, after)])
  ActionSheetIOS.showActionSheetWithOptions(
    {
      ...(head && {
        title: head.owner,
        message: [head.since, head.summary].filter(Boolean).join("\n"),
      }),
      options: [...items.map(([label]) => label), "Cancel"],
      cancelButtonIndex: items.length,
    },
    (index) => items[index]?.[1](),
  )
}
