// The working view: while the agent runs work, the work card and questions stay in view and the rest
// of the page folds; a thread with work running shows a spinner in the Agent list.
import { afterEach, describe, expect, test } from "bun:test"
import { type BlockView, type HomeEntry, isWorking } from "@threadwrangler/contract"
import { isRun, rowModel, workCards, workSegments } from "@threadwrangler/core"
import { isWorkProse } from "@threadwrangler/rules"
import { Hub } from "../src/hub/hub.ts"
import { Store } from "../src/store/store.ts"
import { tempHub } from "./support.ts"

const block = (id: string, extra: Partial<BlockView> = {}) =>
  ({ id, kind: "markdown", ...extra }) as BlockView
const work = (id: string) =>
  block(id, { kind: "WorkInProgress", work: { started: "2026-12-28T10:00:00Z" } })
const asks = (id: string) => block(id, { kind: "Ask" })

describe("isWorking", () => {
  test("running work on a page the hub does not say may have stopped", () => {
    expect(isWorking(["markdown", "WorkInProgress"], null)).toBe(true)
    expect(isWorking(["markdown"], null)).toBe(false)
    expect(isWorking(["WorkInProgress"], { why: "quiet", at: "2026-12-28T10:00:00Z" })).toBe(false)
  })
})

describe("workSegments", () => {
  const blocks = [block("intro"), work("progress"), block("notes"), asks("choice"), block("tail")]
  const keep = (b: BlockView) => b.kind === "WorkInProgress" || b.kind === "Ask"

  test("while work runs, the kept blocks come first and the rest is one folded run", () => {
    const runs = workSegments(blocks, keep, true)
    expect(runs.map((r) => [r.fold, r.blocks.map((b) => b.id)])).toEqual([
      [false, ["progress", "choice"]],
      [true, ["intro", "notes", "tail"]],
    ])
  })

  test("with no work running the page keeps its order and folds only what is not kept", () => {
    const runs = workSegments(blocks, keep, false)
    expect(runs.map((r) => [r.fold, r.blocks.map((b) => b.id)])).toEqual([
      [true, ["intro"]],
      [false, ["progress"]],
      [true, ["notes"]],
      [false, ["choice"]],
      [true, ["tail"]],
    ])
  })

  test("a page with only kept blocks has no folded run", () => {
    expect(workSegments([work("progress")], keep, true).map((r) => r.fold)).toEqual([false])
  })
})

describe("workCards", () => {
  test("neighbouring work blocks share one card; other blocks stand alone", () => {
    const items = workCards([work("a"), work("b"), block("note"), work("c")])
    expect(items.map((item) => (isRun(item) ? item.run.map((b) => b.id) : item.id))).toEqual([
      ["a", "b"],
      "note",
      ["c"],
    ])
  })
})

describe("the Agent list's spinner", () => {
  const entry = (turn: "you" | "agent", working: boolean): HomeEntry =>
    ({
      thread: {
        id: "offline-maps",
        title: "Offline maps",
        state: "active",
        summary: "",
        owner: null,
        createdBy: null,
        createdAt: "2026-12-28T09:00:00Z",
        updatedAt: "2026-12-28T10:00:00Z",
      },
      turn: { turn, since: null },
      needsYou: 0,
      latestNote: null,
      question: null,
      changes: { opened: true, fresh: 0, updated: 0 },
      sent: null,
      stale: null,
      working,
      nudge: null,
    }) as HomeEntry

  test("a thread on the agent's turn with work running shows it", () => {
    expect(rowModel(entry("agent", true)).working).toBe(true)
  })

  test("a thread waiting on the user does not, even with work running", () => {
    expect(rowModel(entry("you", true)).working).toBe(false)
  })

  test("a thread with no work running does not", () => {
    expect(rowModel(entry("agent", false)).working).toBe(false)
  })
})

describe("the Home list records work", () => {
  let cleanup = () => {}
  afterEach(() => cleanup())

  function setup() {
    const t = tempHub()
    cleanup = t.cleanup
    const hub = new Hub(new Store(t.root), t.wake, {
      probe: async () => ({ title: "", directory: "", status: "online" }),
    })
    const id = hub.create({ title: "Offline maps", owner: "ses_a" }).id
    return { hub, id }
  }

  test("a page with running work is working; a page of plain notes is not", () => {
    const { hub, id } = setup()
    hub.putBlock(id, "note", "Gates open at nine.")
    expect(hub.list()[0]?.working).toBe(false)
    hub.putBlock(
      id,
      "progress",
      '<WorkInProgress title="Drawing the map set">\nThree of five are done.\n</WorkInProgress>',
    )
    expect(hub.list()[0]?.working).toBe(true)
  })
})

describe("a block of prose that starts 'Working on'", () => {
  test("is recognised as work written as text, and only that", () => {
    expect(isWorkProse("markdown", "Working on the map packs.")).toBe(true)
    expect(isWorkProse("markdown", "  Working on it now.\n\nMore.")).toBe(true)
    expect(isWorkProse("markdown", "Worked on the map packs.")).toBe(false)
    expect(isWorkProse("markdown", "Plans: working on the map packs.")).toBe(false)
    expect(isWorkProse("WorkInProgress", "Working on the map packs.")).toBe(false)
  })
})
