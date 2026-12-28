import { expect, test } from "bun:test"
import { type HeaderInput, headerServer, type PageHead, threadHeader } from "@threadwrangler/core"

// The top of a thread page: what the closed line says and what it opens to. Made-up sample data.
const now = Date.parse("2026-03-10T12:00:00")
const updated = new Date(now - 60_000).toISOString()

const head = (more: Partial<PageHead> = {}): PageHead => ({
  tone: "needs",
  status: "Waiting on you",
  time: "09:05",
  session: "Trail maps",
  project: "",
  sessionState: "",
  owner: "Trail maps",
  since: "",
  summary: null,
  earlier: null,
  ...more,
})

const waiting = {
  title: "Trail maps offline: tile downloads and search",
  goal: "Maps and search work without a signal",
  state: "active" as const,
  summary: "Downloads work; merge PR 23?",
  updatedAt: updated,
  createdAt: updated,
  milestones: [
    { text: "Downloads survive a lost signal", started: updated },
    { text: "Search works offline" },
    { text: "Maps open in under a second" },
  ],
}

const input = (more: Partial<HeaderInput> = {}): HeaderInput => ({
  head: head(),
  note: null,
  stale: null,
  finishedAt: null,
  server: null,
  ...more,
})

test("the closed line counts milestones and gives the turn's time", () => {
  const h = threadHeader(waiting, input(), now)
  expect(h.meta).toBe("0 of 3 · 09:05")
  expect(h.plan?.marks).toEqual(["you", "ahead", "ahead"])
  expect(h.status).toBe("Waiting on you")
  expect(h.title).toBe(waiting.title)
})

test("without milestones the line is only the time, and nothing opens to a list", () => {
  const h = threadHeader({ ...waiting, milestones: [] }, input(), now)
  expect(h.meta).toBe("09:05")
  expect(h.plan).toBeNull()
})

test("a thread with neither milestones nor a time names its session on the line", () => {
  const h = threadHeader({ ...waiting, milestones: [] }, input({ head: head({ time: null }) }), now)
  expect(h.meta).toBe("Trail maps")
})

test("a finished thread's line says when it finished, and what it left open", () => {
  const finished = {
    ...waiting,
    state: "finished" as const,
    createdAt: new Date(now - 6 * 3_600_000).toISOString(),
    milestones: [
      { text: "Downloads survive a lost signal", reached: updated },
      { text: "Maps open in under a second" },
    ],
  }
  const h = threadHeader(
    finished,
    input({
      head: head({ tone: "finished", status: "Finished", time: null }),
      finishedAt: new Date(now).toISOString(),
    }),
    now,
  )
  // The clock's form follows the locale, so only the parts are pinned. The duration is not here.
  expect(h.meta).toMatch(/^1 of 2 · .+$/)
  expect(h.meta).not.toContain("took")
  expect(h.plan?.leftOpen).toBe("Left open: Maps open in under a second")
  expect(h.status).toBe("Finished")
})

test("no goal leaves nothing to open to", () => {
  const h = threadHeader({ ...waiting, goal: undefined }, input(), now)
  expect(h.goal).toBeNull()
})

test("an unnamed server shows its address only when the line opens", () => {
  const unnamed = { name: "Buildbox", address: "buildbox.example.net:8787" }
  expect(threadHeader(waiting, input({ server: unnamed }), now).server).toEqual(unnamed)
  const named = { name: "Garden shed", address: null }
  expect(threadHeader(waiting, input({ server: named }), now).server).toEqual(named)
})

test("the note is the agent's newest words, with when it said them", () => {
  const note = {
    type: "notification" as const,
    id: "n1",
    at: new Date(now - 3 * 60_000).toISOString(),
    text: "Downloads work; merge PR 23?",
  }
  const h = threadHeader({ ...waiting, summary: "" }, input({ note }), now)
  expect(h.note).toBe("Downloads work; merge PR 23?")
  expect(h.said).toBe("Agent, 3 min ago")
})

test("the session names the project and its state when there are any", () => {
  const h = threadHeader(
    waiting,
    input({ head: head({ project: "Maps", sessionState: "ended" }) }),
    now,
  )
  expect(h.session).toBe("Trail maps · Maps · ended")
})

test("the header names a server only among several, and shows an address only if it has no name", () => {
  const list = [
    { origin: "https://garden.example.net", name: "", label: "Garden" },
    { origin: "https://buildbox.example.net:8787", name: "", label: "Buildbox" },
  ]
  expect(headerServer(list, "https://buildbox.example.net:8787")).toEqual({
    name: "Buildbox",
    address: "buildbox.example.net:8787",
  })
  const named = [{ ...list[0], name: "Garden shed" }, list[1]] as typeof list
  expect(headerServer(named, "https://garden.example.net")).toEqual({
    name: "Garden",
    address: null,
  })
  expect(headerServer([list[0]], "https://garden.example.net")).toBeNull()
})
