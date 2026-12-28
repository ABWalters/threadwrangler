import { describe, expect, test } from "bun:test"
import type { BlockView } from "@threadwrangler/contract"
import {
  closable,
  countsOf,
  isClosed,
  openQuestions,
  staged,
  withoutSent,
  withRestored,
} from "@threadwrangler/core"
import { createDrafts } from "../src/ui/drafts.ts"

function memoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    get length() {
      return map.size
    },
    clear: () => map.clear(),
    key: (i: number) => [...map.keys()][i] ?? null,
  } as Storage
}

const tree = {
  type: "root",
  children: [{ type: "paragraph", children: [{ type: "text", value: "Lead words" }] }],
}

function view(id: string, extra: Partial<BlockView> = {}): BlockView {
  return {
    id,
    kind: "markdown",
    tree: tree as BlockView["tree"],
    interactive: null,
    answered: false,
    chosen: [],
    changed: null,
    comments: [],
    version: 1,
    createdAt: "2026-12-28T10:00:00.000Z",
    updatedAt: "2026-12-28T10:00:00.000Z",
    ...extra,
  }
}

const askBlock = view("pick", {
  kind: "Ask",
  interactive: {
    type: "ask",
    question: "Which path?",
    options: [{ id: "a", label: "A" }],
    multi: false,
  } as unknown as BlockView["interactive"],
  fingerprint: "fp-pick",
})

describe("closing: what a block can do", () => {
  test("text and questions can be closed; work and actions cannot", () => {
    expect(closable(view("notes"))).toBe(true)
    expect(closable(askBlock)).toBe(true)
    expect(closable(view("run", { work: { started: "2026-12-28T10:00:00.000Z" } }))).toBe(false)
    expect(
      closable(view("task", { interactive: { type: "action", label: "Do it", body: "" } })),
    ).toBe(false)
  })

  test("a block is closed by a draft first, then by the hub's record", () => {
    const closed = view("notes", { closed: "2026-12-28T11:00:00.000Z" })
    expect(isClosed(closed, undefined)).toBe(true)
    expect(isClosed(closed, "reopen")).toBe(false)
    expect(isClosed(view("notes"), "close")).toBe(true)
    expect(isClosed(view("notes"), undefined)).toBe(false)
  })

  test("closing an open Ask skips the question; an answered one needs nothing", () => {
    const none = () => undefined
    expect(openQuestions(askBlock, none)).toEqual([{ fingerprint: "fp-pick" }])
    expect(openQuestions({ ...askBlock, answered: true }, none)).toEqual([])
    expect(openQuestions(askBlock, () => ({ choice: [], text: "x" }))).toEqual([])
  })
})

describe("closing: drafts that travel with a send", () => {
  test("a close is one item, after the answers and before the reply", () => {
    const drafts = createDrafts("ws", memoryStorage())
    drafts.closeBlock(view("notes"), "close")
    drafts.pick("pick", "a", false)
    drafts.setReply("thanks")
    expect(drafts.items().map((i) => i.kind)).toEqual(["answer", "close", "reply"])
  })

  test("closing an open Ask sends its skip and the close together", () => {
    const drafts = createDrafts("ws", memoryStorage())
    drafts.closeBlock(askBlock, "close")
    expect(drafts.items()).toEqual([
      { kind: "answer", block: "pick", choice: [], skipped: true, fingerprint: "fp-pick" },
      { kind: "close", block: "pick" },
    ])
  })

  test("reopening drops the close and the skip it made", () => {
    const drafts = createDrafts("ws", memoryStorage())
    drafts.closeBlock(askBlock, "close")
    drafts.closeBlock(askBlock, "reopen")
    expect(drafts.items()).toEqual([])
    expect(drafts.state().closes).toEqual({})
  })

  test("reopening, then closing again before the send, cancels the reopen and sends nothing", () => {
    const drafts = createDrafts("ws", memoryStorage())
    const closed = view("notes", { closed: "2026-12-28T11:00:00.000Z" })
    drafts.closeBlock(closed, "reopen")
    drafts.closeBlock(closed, "close")
    expect(drafts.items()).toEqual([])
    expect(drafts.state().closes).toEqual({})
  })

  test("a question that changed after its close drops the close, so the block shows again", () => {
    const drafts = createDrafts("ws", memoryStorage())
    drafts.closeBlock(askBlock, "close")
    const changed = { ...askBlock, fingerprint: "fp-changed" }
    expect(drafts.dropStale([changed])).toBeGreaterThan(0)
    expect(drafts.items()).toEqual([])
    expect(drafts.state().closes).toEqual({})
  })

  test("reopening keeps a skip the user drafted by hand before the close", () => {
    const drafts = createDrafts("ws", memoryStorage())
    drafts.toggleSkip("pick", undefined, "fp-pick")
    drafts.closeBlock(askBlock, "close")
    drafts.closeBlock(askBlock, "reopen")
    expect(drafts.items()).toEqual([
      { kind: "answer", block: "pick", choice: [], skipped: true, fingerprint: "fp-pick" },
    ])
  })

  test("a close alone is not a send: it does not count as staged", () => {
    const drafts = createDrafts("ws", memoryStorage())
    drafts.closeBlock(view("notes"), "close")
    const counts = drafts.counts()
    expect(counts.closes).toBe(1)
    expect(staged(counts)).toBe(0)
  })

  test("closes survive a reload", () => {
    const storage = memoryStorage()
    createDrafts("ws", storage).closeBlock(view("notes"), "close")
    expect(createDrafts("ws", storage).state().closes).toEqual({ notes: "close" })
  })

  test("a sent close leaves the drafts; a close made since the send stays", () => {
    const drafts = createDrafts("ws", memoryStorage())
    drafts.closeBlock(view("notes"), "close")
    const sent = drafts.getSnapshot()
    drafts.closeBlock(view("plan"), "close")
    const after = withoutSent(drafts.getSnapshot(), sent)
    expect(after.closes).toEqual({ plan: "close" })
    expect(countsOf(withRestored(after, sent)).closes).toBe(2)
  })
})
