// Snooze, Archive and pin: the choices a page, a card and a swipe offer. Phones show them as native
// menus built from these lists (thread/[id].tsx, Compact.tsx, Card.tsx); a sheet serves the swipe
// and the iPad list, which have no header to hang a menu on.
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
import type { Head } from "../page/NativeThread.tsx"
import type { Hub } from "../ui/hub.tsx"
import { type Choice, choose } from "../ui/settings/choose.ts"
import { pinAndRestart } from "../ui/walk.ts"

export const shelve = (hub: Hub, id: string, action: ShelfAction, until?: string) =>
  hub.shelf.shelve(id, action, until, hub.home.refresh)

// A page's Archive, from its bar or its menu: the page leaves once the hub has put it away.
export async function archivePage(hub: Hub, thread: Thread, after: () => void) {
  if (await shelve(hub, thread.id, "archive")) after()
}

// The snooze times, Reply and a picker for a custom time.
export function snoozeChoices(hub: Hub, id: string, after?: () => void): Choice[] {
  const snooze = (until: string) => async () => {
    if (await shelve(hub, id, "snooze", until)) after?.()
  }
  return [
    ...snoozeTimes(new Date()).map(
      (t): Choice => [`${t.label} · ${sayTime(t.at)}`, snooze(t.at.toISOString())],
    ),
    [REPLY_CHOICE, snooze(UNTIL_REPLY)],
    [
      "Pick a time…",
      () => router.push({ pathname: "/snooze", params: { id, server: hub.origin } }),
    ],
  ]
}

export function chooseSnooze(hub: Hub, id: string, after?: () => void) {
  choose("Snooze", snoozeChoices(hub, id, after))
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

// Pins or unpins the chat of a thread: from a card's menu, or nothing when it has no chat.
export function pinChoice(hub: Hub, thread: Thread): Choice | null {
  const chat = chatOf(hub, thread)
  if (!chat) return null
  return [
    pinWords(chat.title, chat.pinned),
    () => void pinAndRestart(hub, chat.session, !chat.pinned, hub.home.refresh),
  ]
}

export type PageOptions = { reload: () => void; after: () => void; head: Head | null }

// A page's menu, in parts: the native menu on a phone lays them out itself, and the sheet below
// flattens them. Snooze is a sub-menu of its own times.
export function pageParts(hub: Hub, thread: Thread, { reload, after, head }: PageOptions) {
  const choices = shelfChoices(thread)
  const back = (action: "end" | "restore") => () => void shelve(hub, thread.id, action)
  const chat = chatOf(hub, thread)
  return {
    earlier: head?.earlier
      ? ([
          `Earlier version (${head.earlier.blocks === 1 ? "1 block" : `${head.earlier.blocks} blocks`})`,
          head.openEarlier,
        ] as Choice)
      : null,
    reload: ["Reload page", reload] as Choice,
    pin: chat
      ? ([
          pinWords(chat.title, chat.pinned),
          () => void pinAndRestart(hub, chat.session, !chat.pinned, reload),
        ] as Choice)
      : null,
    snooze: { label: choices.snooze, choices: snoozeChoices(hub, thread.id, after) },
    end: choices.end ? (["End snooze", back("end")] as Choice) : null,
    restore: choices.restore ? (["Restore", back("restore")] as Choice) : null,
    archive: choices.archive
      ? (["Archive", () => void archivePage(hub, thread, after)] as Choice)
      : null,
  }
}

// The page's menu as a sheet: for the iPad list, whose page has no header.
export function pageMenu(hub: Hub, thread: Thread, options: PageOptions) {
  const { head } = options
  const parts = pageParts(hub, thread, options)
  const snooze = parts.snooze.label
  const items: Choice[] = [
    parts.earlier,
    parts.reload,
    parts.pin,
    [snooze, () => choose(snooze, parts.snooze.choices)],
    parts.end,
    parts.restore,
    parts.archive,
  ].filter((item): item is Choice => item !== null)
  choose(
    head?.owner,
    items,
    head ? [head.since, head.summary].filter(Boolean).join("\n") : undefined,
  )
}
