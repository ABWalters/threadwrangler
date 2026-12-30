import assert from "node:assert/strict"
import { test } from "node:test"
import { needsYou, needYouFrom } from "../src/shared/need-you.ts"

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
      { id: "b", title: "Thread b" },
      { id: "c", title: "Thread c" },
    ],
    error: null,
  })
})

test("a thread without a title is named by its id", () => {
  const reply = {
    home: [{ thread: { id: "x1", state: "active" }, turn: { turn: "you" } }],
  }
  assert.deepEqual(needYouFrom(reply).threads, [{ id: "x1", title: "x1" }])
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
