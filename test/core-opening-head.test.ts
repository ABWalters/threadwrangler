import { expect, test } from "bun:test"
import type { HomeEntry } from "@threadwrangler/contract"
import { openingHead } from "@threadwrangler/core"

// What a page shows while it opens, from the Home row already here. Made-up sample data.
const now = new Date("2026-03-10T12:00:00")
const updated = new Date(now.getTime() - 60_000).toISOString()

const entry = (more: Partial<HomeEntry> = {}): HomeEntry =>
  ({
    thread: {
      id: "t_sample",
      title: "Trail maps offline: tile downloads and search",
      goal: "Maps and search work without a signal",
      state: "active",
      summary: "Downloads work; merge PR 23?",
      updatedAt: updated,
      createdAt: updated,
      milestones: [{ text: "Downloads survive a lost signal" }, { text: "Search works offline" }],
    },
    turn: { turn: "you", since: updated },
    stale: null,
    latestNote: null,
    ...more,
  }) as unknown as HomeEntry

test("with the Home row, the page's own title and status show before the page arrives", () => {
  const opening = openingHead(entry(), now)
  expect(opening?.header.title).toBe("Trail maps offline: tile downloads and search")
  expect(opening?.head.status).toBe("Waiting on you")
  expect(opening?.header.meta).toBe("0 of 2 · 11:59 AM")
})

test("without a Home row there is nothing to fill from", () => {
  expect(openingHead(undefined, now)).toBeNull()
})
