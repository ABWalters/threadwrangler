import { expect, test } from "bun:test"
import type { HubEvent, Thread } from "@threadwrangler/contract"
import {
  archivedNotice,
  finishedTook,
  markHeld,
  takeFinishStamp,
  takeStamp,
} from "@threadwrangler/core"

// The finished page's words and the underlines that play once. Made-up sample data.
const created = Date.parse("2026-03-10T10:00:00")
const finishedAt = created + 2 * 3_600_000 + 14 * 60_000
const thread = {
  id: "maps",
  title: "Offline maps: first release",
  state: "finished",
  summary: "All nine map packs are live.",
  createdAt: new Date(created).toISOString(),
  updatedAt: new Date(finishedAt).toISOString(),
} as unknown as Thread
const finish = {
  type: "state",
  state: "finished",
  at: new Date(finishedAt).toISOString(),
} as unknown as HubEvent

test("the archive notice names the thread it is about", () => {
  expect(archivedNotice("Offline maps: first release")).toBe(
    "Archived: Offline maps: first release",
  )
  expect(archivedNotice("")).toBe("Archived")
})

test("the finish card says how long the work took, from creation to the finish", () => {
  expect(finishedTook(thread, [finish])).toBe("2 h 14 min")
  const backwards = { ...thread, createdAt: new Date(finishedAt + 1_000).toISOString() } as Thread
  expect(finishedTook(backwards, [finish])).toBeNull()
})

test("a finish's underline plays once per finish in this tab", () => {
  expect(takeFinishStamp("maps@first")).toBe(true)
  expect(takeFinishStamp("maps@first")).toBe(false)
  expect(takeFinishStamp("maps@second")).toBe(true)
})

test("the Sent underline plays once, after its send is seen held", () => {
  expect(takeStamp(["send-held-1"])).toBe(false)
  markHeld("send-held-1")
  expect(takeStamp(["send-held-1"])).toBe(true)
  expect(takeStamp(["send-held-1"])).toBe(false)
})
