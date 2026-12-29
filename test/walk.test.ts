import { describe, expect, test } from "bun:test"
import type { HomeEntry } from "@threadwrangler/contract"
import { createWalk, leavingTo, nextThread, threadKey } from "@threadwrangler/core"

type Entry = HomeEntry & { server?: string }

// A thread in Home. `needs` is a question waiting on you.
const entry = (id: string, needs: boolean, server?: string): Entry =>
  ({
    thread: { id, title: id, owner: "ses_1", state: "active" },
    turn: { turn: needs ? "you" : "agent", since: null },
    needsYou: needs ? 1 : 0,
    question: needs ? `${id}?` : null,
    changes: { opened: true, fresh: 0, updated: 0 },
    ...(server ? { server } : {}),
  }) as unknown as Entry

const finished = (e: Entry) => ({ ...e, thread: { ...e.thread, state: "finished" } }) as Entry
const snoozed = (e: Entry) =>
  ({ ...e, thread: { ...e.thread, snoozed: { at: "", until: "" } } }) as Entry
const archived = (e: Entry) =>
  ({ ...e, thread: { ...e.thread, archived: { at: "", reason: "" } } }) as Entry
const answered = (e: Entry) =>
  ({ ...e, turn: { turn: "agent", since: null }, needsYou: 0, question: null }) as Entry

const memory = () => {
  const kept = new Map<string, string>()
  return {
    get: (key: string) => kept.get(key) ?? null,
    set: (key: string, value: string) => void kept.set(key, value),
  }
}

describe("the walk: one static order while you step through threads", () => {
  const home = [entry("a", true), entry("b", false), entry("c", true), entry("d", true)]

  test("Next goes to the next thread that needs you, in Home's order, and stops at the end", () => {
    const walk = createWalk()
    expect(walk.neighbours("a", home)).toEqual({ previous: null, next: "c" })
    expect(walk.neighbours("c", home)).toEqual({ previous: "b", next: "d" })
    expect(walk.neighbours("d", home)).toEqual({ previous: "c", next: null })
  })

  test("Next skips answered, finished, snoozed and archived threads", () => {
    const list = [
      entry("a", true),
      answered(entry("b", true)),
      finished(entry("c", true)),
      snoozed(entry("d", true)),
      archived(entry("e", true)),
      entry("f", true),
    ]
    expect(createWalk().neighbours("a", list).next).toBe("f")
  })

  test("Previous may revisit a thread that no longer waits on you", () => {
    const walk = createWalk()
    walk.neighbours("c", home)
    const after = home.map((e) => (e.thread.id === "b" ? answered(e) : e))
    expect(walk.neighbours("c", after).previous).toBe("b")
  })

  test("is null when nothing else waits on you", () => {
    const list = [entry("a", true), answered(entry("b", true))]
    expect(createWalk().neighbours("a", list).next).toBeNull()
    expect(createWalk().neighbours("a", [entry("a", true)]).next).toBeNull()
  })

  test("a thread that moves up Home does not reorder the walk", () => {
    const walk = createWalk()
    walk.neighbours("a", home)
    const moved = [entry("d", true), entry("a", true), entry("b", false), entry("c", true)]
    expect(walk.neighbours("a", moved).next).toBe("c")
    expect(walk.neighbours("c", moved)).toEqual({ previous: "b", next: "d" })
  })

  test("a new thread joins at the end of the walk", () => {
    const walk = createWalk()
    walk.neighbours("a", home)
    walk.neighbours("c", home)
    // Listed first on Home, yet it comes after "d" in the walk.
    const grown = [entry("new", true), ...home]
    expect(walk.neighbours("d", grown)).toEqual({ previous: "c", next: "new" })
  })

  test("a thread that leaves Home drops out; one that returns joins at the end", () => {
    const walk = createWalk()
    walk.neighbours("a", home)
    const without = home.filter((e) => e.thread.id !== "c")
    expect(walk.neighbours("a", without).next).toBe("d")
    expect(walk.neighbours("a", home).next).toBe("d")
    expect(walk.neighbours("d", home).next).toBe("c")
  })

  test("a link to a thread outside the walk starts Next at the top", () => {
    const walk = createWalk()
    walk.neighbours("a", home)
    expect(walk.neighbours("x", home)).toEqual({ previous: null, next: "a" })
  })

  test("a page filtered out of the list starts Next at the top, even if it was on the walk", () => {
    const walk = createWalk()
    walk.neighbours("old", [entry("old", true), entry("new", true)])
    // The filter now shows only newer threads, and the page on screen is not one of them.
    const filtered = [entry("new", true), entry("newer", true)]
    expect(walk.neighbours("old", filtered)).toEqual({ previous: null, next: "new" })
  })

  test("a fresh snapshot after reset follows the order Home shows now", () => {
    const walk = createWalk()
    walk.neighbours("a", home)
    walk.reset()
    const moved = [entry("d", true), entry("a", true), entry("c", true)]
    expect(walk.neighbours("a", moved).next).toBe("c")
    expect(walk.neighbours("c", moved)).toEqual({ previous: "a", next: null })
  })

  test("a page the walk did not offer takes a fresh snapshot", () => {
    const walk = createWalk()
    walk.neighbours("a", home)
    // From "a" the walk offered only "c", so "d" is opened from Home and starts a new walk.
    const moved = [entry("d", true), entry("a", true), entry("c", true)]
    expect(walk.neighbours("d", moved)).toEqual({ previous: null, next: "a" })
  })

  test("the walk outlives a page load", () => {
    const storage = memory()
    createWalk(storage).neighbours("a", home)
    expect(createWalk(storage).neighbours("c", home).previous).toBe("b")
  })

  test("nextThread is the card for the walk's next key", () => {
    expect(nextThread(home, "c")).toMatchObject({ id: "c", needs: 1, question: "c?" })
    expect(nextThread(home, null)).toBeNull()
  })

  test("threads with the same id on two servers are two steps of the walk", () => {
    const one = threadKey("https://one.example", "plan")
    const two = threadKey("https://two.example", "plan")
    const servers = [
      entry("plan", true, "https://one.example"),
      entry("plan", true, "https://two.example"),
    ]
    expect(createWalk().neighbours(one, servers).next).toBe(two)
  })
})

describe("leaving a page: the walk's next, or Home", () => {
  const list = [entry("a", true), entry("b", true), entry("c", true)]

  test("put away or done, the page goes to the walk's next thread", () => {
    const walk = createWalk()
    walk.neighbours("a", list)
    const archivedA = [archived(list[0] as Entry), list[1] as Entry, list[2] as Entry]
    expect(leavingTo(walk, archivedA, "a")).toBe("b")
    expect(
      leavingTo(
        walk,
        archivedA.map((e) => (e.thread.id === "b" ? finished(e) : e)),
        "b",
      ),
    ).toBe("c")
  })

  test("the last thread of the walk leaves to nothing, so Home is shown", () => {
    const walk = createWalk()
    walk.neighbours("c", list)
    expect(
      leavingTo(walk, [entry("a", true), entry("b", true), archived(list[2] as Entry)], "c"),
    ).toBeNull()
  })

  test("a thread that was answered is skipped, as Next skips it", () => {
    const walk = createWalk()
    walk.neighbours("a", list)
    const after = [archived(list[0] as Entry), answered(list[1] as Entry), list[2] as Entry]
    expect(leavingTo(walk, after, "a")).toBe("c")
  })
})
