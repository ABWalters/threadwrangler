import { expect, test } from "bun:test"
import type { HomeEntry } from "@threadwrangler/contract"
import { mailRow, ringArcs } from "@threadwrangler/core"

const NOW = Date.parse("2026-12-29T12:00:00Z")

const entry = (over: Partial<HomeEntry> = {}, thread: Record<string, unknown> = {}): HomeEntry =>
  ({
    thread: {
      id: "t1",
      title: "Trail map",
      state: "active",
      summary: "",
      owner: "ses_a",
      ...thread,
    },
    turn: { turn: "agent", since: null },
    needsYou: 0,
    latestNote: { at: "2026-12-29T11:55:00Z", text: "Build 14 is on your phone." },
    question: null,
    changes: { opened: true, fresh: 0, updated: 0 },
    sent: null,
    stale: null,
    nudge: null,
    working: false,
    pinned: false,
    ...over,
  }) as HomeEntry

const milestones = [
  { text: "Read the calendar", reached: "2026-12-29T10:00:00Z" },
  { text: "Draft the form", started: "2026-12-29T11:00:00Z" },
  { text: "Send it" },
]

test("a row without milestones has no ring", () => {
  expect(mailRow(entry(), { now: NOW }).ring).toBeNull()
})

test("the ring marks reached, under way and ahead milestones", () => {
  const row = mailRow(entry({}, { milestones }), { now: NOW })
  expect(row.ring).toEqual(["done", "current", "remaining"])
})

test("the mark is a count of what needs you, and a dot for changes alone", () => {
  expect(mailRow(entry({ needsYou: 2 }), { now: NOW }).mark).toEqual({ kind: "count", count: 2 })
  const changed = entry({ changes: { opened: true, fresh: 0, updated: 3 } })
  expect(mailRow(changed, { now: NOW }).mark).toEqual({ kind: "dot" })
  expect(mailRow(entry(), { now: NOW }).mark).toBeNull()
})

test("a count wins over a dot, and the title is bold while changes wait", () => {
  const both = entry({ needsYou: 1, changes: { opened: true, fresh: 0, updated: 2 } })
  const row = mailRow(both, { now: NOW })
  expect(row.mark).toEqual({ kind: "count", count: 1 })
  expect(row.updated).toBe(true)
  expect(row.label).toContain("1 needs you")
  expect(row.label).toContain("2 updated")
  expect(mailRow(entry(), { now: NOW }).updated).toBe(false)
})

test("a finished thread has no mark and no bold title", () => {
  const done = entry(
    { needsYou: 2, changes: { opened: true, fresh: 0, updated: 2 } },
    {
      state: "finished",
    },
  )
  const row = mailRow(done, { now: NOW })
  expect(row.mark).toBeNull()
  expect(row.updated).toBe(false)
})

test("the host comes before the summary, and an unsent line replaces it", () => {
  const row = mailRow(entry(), { now: NOW, host: "Studio" })
  expect(row.host).toBe("Studio")
  expect(row.label.indexOf("Studio")).toBeLessThan(row.label.indexOf("Build 14"))
  const unsent = mailRow(entry(), { now: NOW, unsent: "Not sent yet" })
  expect(unsent.tone).toBe("unsent")
  expect(unsent.summary).toBe("Not sent yet")
})

test("a single milestone is a full ring; several are separate arcs", () => {
  const [one] = ringArcs(["done"])
  expect(one?.d.startsWith("M")).toBe(true)
  expect(ringArcs(["done", "current", "remaining"])).toHaveLength(3)
  expect(ringArcs([])).toEqual([])
})
