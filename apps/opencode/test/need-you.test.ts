import assert from "node:assert/strict"
import { test } from "node:test"
import { needsYou, needYouFrom, ownedBy, ownerOf } from "../src/shared/need-you.ts"

const entry = (state: string, turn: string, id = "t1") => ({
  thread: { id, title: `Thread ${id}`, state },
  turn: { turn },
})

test("a thread waiting on the user's turn needs you", () => {
  assert.equal(needsYou(entry("active", "you")), true)
})

test("a blocked thread needs you, even when the agent holds the turn", () => {
  assert.equal(needsYou(entry("blocked", "agent")), true)
})

test("a finished thread never needs you, even with the user's turn", () => {
  assert.equal(needsYou(entry("finished", "you")), false)
})

test("a thread with the agent's turn does not need you", () => {
  assert.equal(needsYou(entry("active", "agent")), false)
})

test("the count and titles come from the threads that need you, in Home's order", () => {
  const reply = {
    home: [
      entry("active", "agent", "a"),
      entry("active", "you", "b"),
      entry("blocked", "agent", "c"),
    ],
  }
  assert.deepEqual(needYouFrom(reply), {
    count: 2,
    threads: [
      { id: "b", title: "Thread b", owner: null },
      { id: "c", title: "Thread c", owner: null },
    ],
    error: null,
  })
})

test("a thread without a title is named by its id", () => {
  const reply = {
    home: [{ thread: { id: "x1", state: "active" }, turn: { turn: "you" } }],
  }
  assert.deepEqual(needYouFrom(reply).threads, [{ id: "x1", title: "x1", owner: null }])
})

test("each thread carries the main chat it belongs to, when Home names one", () => {
  const reply = {
    home: [
      { ...entry("active", "you", "a"), thread: { id: "a", state: "active", owner: "ses_1" } },
      { ...entry("active", "you", "b"), thread: { id: "b", state: "active", owner: null } },
    ],
  }
  assert.deepEqual(
    needYouFrom(reply).threads.map((thread) => thread.owner),
    ["ses_1", null],
  )
})

test("only the threads a session owns are counted for its pill", () => {
  const need = needYouFrom({
    home: [
      { ...entry("active", "you", "a"), thread: { id: "a", state: "active", owner: "ses_1" } },
      { ...entry("active", "you", "b"), thread: { id: "b", state: "active", owner: "ses_2" } },
      { ...entry("blocked", "agent", "c"), thread: { id: "c", state: "blocked", owner: "ses_1" } },
    ],
  })
  assert.deepEqual(
    ownedBy(need, "ses_1").map((thread) => thread.id),
    ["a", "c"],
  )
  assert.deepEqual(ownedBy(need, "ses_9"), [])
  assert.deepEqual(ownedBy(need, null), [])
})

test("a subagent's session answers to the main chat at the top of its parent chain", () => {
  const parents: Record<string, string | null> = { sub: "main", grand: "sub", main: null }
  const parentOf = (id: string) => parents[id]
  assert.equal(ownerOf("sub", parentOf), "main")
  assert.equal(ownerOf("grand", parentOf), "main")
  assert.equal(ownerOf("main", parentOf), "main")
  assert.equal(
    ownerOf("loose", () => undefined),
    "loose",
  )
})

test("a cycle in the parent chain stops the walk instead of looping", () => {
  const parents: Record<string, string> = { a: "b", b: "a" }
  assert.equal(
    ownerOf("a", (id) => parents[id]),
    "a",
  )
})

test("a malformed entry is skipped, not fatal", () => {
  const reply = {
    home: [null, { thread: { id: 7 } }, entry("active", "you", "ok")],
  }
  assert.equal(needYouFrom(reply).count, 1)
})

test("a reply without a home list is an error with no count", () => {
  assert.deepEqual(needYouFrom({ sessions: [] }), {
    count: 0,
    threads: [],
    error: "Threadwrangler sent an unexpected reply",
  })
})
