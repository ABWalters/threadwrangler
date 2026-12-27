import { afterEach, describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Hub } from "../src/hub/hub.ts"
import { Store } from "../src/store/store.ts"

// A fake clock drives the day gap; each test gets its own store root.
const DAY = 24 * 60 * 60 * 1000
const START = Date.parse("2026-12-24T09:00:00Z")
const TEXT = "This thread has changed a lot since it was titled. Rename it, or start a new one?"

let cleanup: () => void = () => {}
afterEach(() => cleanup())

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "threadwrangler-title-"))
  cleanup = () => rmSync(root, { recursive: true, force: true })
  const clock = { at: START }
  const wake = async () => ({ delivered: true })
  const store = new Store(root)
  const open = () =>
    new Hub(new Store(root), wake, { holdMs: 60_000, now: () => new Date(clock.at) })
  const state = { hub: open() }
  state.hub.create({ title: "Billing: rate limits", id: "billing", owner: null })
  return {
    clock,
    store,
    get hub() {
      return state.hub
    },
    restart: () => {
      state.hub = open()
    },
  }
}

type Fixture = ReturnType<typeof fixture>

// An agent write, then the check that the server runs after it.
const write = (f: Fixture, block: string, mdx: string) => {
  f.hub.putBlock("billing", block, mdx)
  return f.hub.titleHint("billing")
}

// One page change: a new note with its own id.
const change = (f: Fixture, n: number) => write(f, `note-${n}`, `Note ${n}.`)

// Changes from `from` up to `to` (not included); returns the last reply.
const changes = (f: Fixture, from: number, to: number) => {
  let last = ""
  for (let i = from; i < to; i++) last = change(f, i)
  return last
}

describe("title hint", () => {
  test("a new thread gets no hint", () => {
    const f = fixture()
    expect(write(f, "progress", "Started.")).toBe("")
  })

  test("the hint comes on the twentieth page change, not before", () => {
    const f = fixture()
    expect(changes(f, 0, 19)).toBe("")
    expect(change(f, 19)).toBe(TEXT)
    expect(write(f, "after", "Carrying on.")).toBe("")
  })

  test("a change that keeps the same text does not count", () => {
    const f = fixture()
    for (let i = 0; i < 30; i++) f.hub.putBlock("billing", "note", "Same text.")
    expect(f.hub.titleHint("billing")).toBe("")
  })

  test("status notes never count", () => {
    const f = fixture()
    for (let i = 0; i < 40; i++) f.hub.notify("billing", `Progress note ${i}.`)
    expect(f.hub.titleHint("billing")).toBe("")
  })

  test("removing a block counts as a change", () => {
    const f = fixture()
    // Eighteen changes from writes and removals, then one more write, is nineteen: no hint yet.
    for (let i = 0; i < 9; i++) {
      change(f, i)
      f.hub.removeBlock("billing", `note-${i}`)
    }
    expect(change(f, 9)).toBe("")
    f.hub.removeBlock("billing", "note-9")
    expect(f.hub.titleHint("billing")).toBe(TEXT)
  })

  test("a reset rewrite counts as one change", () => {
    const f = fixture()
    for (let i = 0; i < 19; i++) {
      f.hub.putBlocks("billing", [{ id: "page", mdx: `Round ${i}.` }], true)
    }
    f.hub.putBlocks("billing", [{ id: "page", mdx: "Round 19." }], true)
    expect(f.hub.titleHint("billing")).toBe(TEXT)
  })

  test("a thread that already has revisions starts counting from them, not at once", () => {
    const f = fixture()
    changes(f, 0, 25)
    // An existing thread from before the count: its watch is missing.
    const page = f.store.readPage("billing")
    delete page.titleWatch
    f.store.writePage(page)
    expect(write(f, "after", "Carrying on.")).toBe("")
    expect(changes(f, 100, 118)).toBe("")
    expect(change(f, 118)).toBe(TEXT)
  })

  test("the next hint needs twenty more changes and a day to have passed", () => {
    const f = fixture()
    changes(f, 0, 19)
    expect(change(f, 19)).toBe(TEXT)
    // Same day: the changes are there again, but the day gap is not over.
    expect(changes(f, 20, 39)).toBe("")
    f.clock.at = START + DAY - 1
    expect(write(f, "tick", "Tick.")).toBe("")
    f.clock.at = START + DAY
    expect(write(f, "tick", "Tick.")).toBe(TEXT)
  })

  test("a second hint is the last one", () => {
    const f = fixture()
    changes(f, 0, 19)
    expect(change(f, 19)).toBe(TEXT)
    f.clock.at = START + DAY
    expect(changes(f, 20, 39)).toBe("")
    expect(change(f, 39)).toBe(TEXT)
    f.clock.at = START + 2 * DAY
    expect(changes(f, 100, 140)).toBe("")
  })

  test("renaming resets the count and the limit", () => {
    const f = fixture()
    changes(f, 0, 19)
    expect(change(f, 19)).toBe(TEXT)
    f.clock.at = START + DAY
    changes(f, 20, 39)
    f.hub.rename("billing", { title: "Billing: retry policy" })
    // The count starts again from the rename, so the next hint needs twenty more changes.
    expect(changes(f, 40, 59)).toBe("")
    expect(change(f, 59)).toBe(TEXT)
  })

  test("renaming drops a count that is not yet a hint", () => {
    const f = fixture()
    changes(f, 0, 19)
    f.hub.rename("billing", { title: "Billing: retry policy" })
    expect(change(f, 19)).toBe("")
  })

  test("renaming to the same title keeps the count", () => {
    const f = fixture()
    changes(f, 0, 19)
    f.hub.rename("billing", { title: "Billing: rate limits" })
    expect(change(f, 19)).toBe(TEXT)
  })

  test("the count survives a restart", () => {
    const f = fixture()
    changes(f, 0, 19)
    f.restart()
    expect(change(f, 19)).toBe(TEXT)
  })
})
