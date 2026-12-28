// Who hears of a batch, and when: hold visibility, routing to one listener, cursors and pickup.
// Runs against the hub with a fake clock, so no timer decides the outcome.
import { afterEach, describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Hub } from "../src/hub/hub.ts"
import type { Waker } from "../src/hub/wake.ts"
import { Store } from "../src/store/store.ts"
import { submitSeen } from "./support.ts"

const HOLD = 5_000
const LEASE = 60_000
const ask = `<Ask question="Which?"><Option id="a">A</Option><Option id="b">B</Option></Ask>`
const comment = { kind: "comment" as const, block: "decide", text: "Why?" }

let cleanup: () => void = () => {}
afterEach(() => cleanup())

function fixture(options: { wakeFallback?: boolean } = {}) {
  const root = mkdtempSync(join(tmpdir(), "threadwrangler-answers-"))
  cleanup = () => rmSync(root, { recursive: true, force: true })
  let clock = Date.parse("2026-12-21T10:00:00Z")
  const woken: string[] = []
  const wake: Waker = async (session) => {
    woken.push(session)
    return { delivered: true }
  }
  const hub = new Hub(new Store(root), wake, {
    holdMs: HOLD,
    leaseMs: LEASE,
    now: () => new Date(clock),
    ...options,
  })
  hub.create({ title: "Route", id: "route", owner: "owner" })
  hub.putBlock("route", "decide", ask)
  const advance = (ms: number) => {
    clock += ms
  }
  // Submits a batch and lets its hold run out.
  const send = async () => {
    const batch = submitSeen(hub, "route", [comment])
    advance(HOLD + 100)
    await hub.runDue()
    return batch
  }
  const of = (session: string) => ({ thread: "", session })
  const read = (session: string, cursor: string | null = "0", opts = {}) =>
    hub.answersAfter(of(session), cursor, opts)
  const listen = (id: string, session: string) => hub.listen(id, of(session))
  const batches = async (session: string, cursor = "0") =>
    (await read(session, cursor)).events.map((e) => e.data.batch)
  return { hub, woken, advance, send, read, listen, batches, of }
}

describe("hold visibility", () => {
  test("a held batch is not visible until its hold passes, and an undone one never is", async () => {
    const { hub, advance, read, listen } = fixture()
    await listen("s1", "owner")
    const undone = submitSeen(hub, "route", [comment])
    expect((await read("owner")).events).toEqual([])
    hub.undoBatch(undone.id)
    advance(HOLD + 1)
    expect((await read("owner")).events).toEqual([])

    submitSeen(hub, "route", [comment])
    expect((await read("owner")).events).toEqual([])
    expect(hub.responses({ thread: "route" }).responses).toEqual([])
    advance(HOLD + 1)
    const seen = await read("owner")
    expect(seen.events.map((e) => e.data)).toEqual([{ thread: "route", batch: 2, count: 1 }])
    expect(hub.responses({ thread: "route" }).responses).toHaveLength(1)
  })
})

describe("one subscription per session", () => {
  test("it hears every thread the session owns, with one cursor", async () => {
    const { hub, advance, read, listen } = fixture()
    hub.create({ title: "Other", id: "other", owner: "owner" })
    hub.putBlock("other", "decide", ask)
    await listen("a", "owner")
    const start = await read("owner", null)
    for (const thread of ["other", "route"]) {
      submitSeen(hub, thread, [comment])
      advance(HOLD + 1)
    }
    const seen = await read("owner", start.cursor)
    expect(seen.events.map((e) => e.data.thread)).toEqual(["other", "route"])
    expect((await read("owner", seen.cursor)).events).toEqual([])
  })

  test("a session that neither owns nor worked on the thread is not told", async () => {
    const { send, listen, batches } = fixture({ wakeFallback: false })
    await listen("a", "stranger")
    await send()
    expect(await batches("stranger")).toEqual([])
  })

  test("a session that worked on the thread still hears after its lease lapsed", async () => {
    const { hub, advance, send, listen, batches } = fixture({ wakeFallback: false })
    hub.renewLease("route", "worker")
    advance(LEASE + 1)
    await listen("b", "worker")
    await send()
    expect(await batches("worker")).toEqual([1])
  })

  test("a subscription to the thread itself serves a client with no session id", async () => {
    const { hub, send } = fixture({ wakeFallback: false })
    const scope = { thread: "route", session: "" }
    await hub.listen("a", scope)
    await send()
    expect((await hub.answersAfter(scope, "0")).events).toHaveLength(1)
  })
})

describe("routing picks exactly one listener", () => {
  test("the fresh holder wins over the owner", async () => {
    const { hub, send, listen, batches } = fixture()
    await listen("a", "owner")
    await listen("b", "worker")
    hub.renewLease("route", "worker")
    await send()
    expect(await batches("worker")).toEqual([1])
    expect(await batches("owner")).toEqual([])
  })

  test("a batch rerouted after its listener left is ahead of a cursor that read past it", async () => {
    const { hub, send, read, listen } = fixture()
    await listen("a", "owner")
    await listen("b", "worker")
    hub.renewLease("route", "worker")
    await send()
    const seen = await read("owner")
    await hub.unlisten("b")
    expect((await read("owner", seen.cursor)).events).toHaveLength(1)
  })

  test("a peek read leaves the batch unread, so it is still announced", async () => {
    const { hub, send, listen, batches } = fixture()
    await listen("a", "owner")
    await send()
    hub.responses({ thread: "route", pickup: false })
    expect(await batches("owner")).toEqual([1])
  })

  test("the choice sticks: a holder that appears later does not take a routed batch", async () => {
    const { hub, send, listen, batches } = fixture()
    await listen("a", "owner")
    await send()
    await listen("b", "worker")
    hub.renewLease("route", "worker")
    expect(await batches("worker")).toEqual([])
    expect(await batches("owner")).toEqual([1])
  })

  test("with no listener the batch waits, says so, and goes to the next subscriber", async () => {
    const { hub, woken, send, listen, batches } = fixture({ wakeFallback: false })
    const batch = await send()
    expect(woken).toEqual([])
    expect(hub.view("route").sends.find((s) => s.id === batch.id)).toMatchObject({
      state: "undelivered",
      noListener: true,
    })
    await listen("late", "owner")
    expect(hub.view("route").sends[0]).toMatchObject({ state: "sent", noListener: false })
    expect(await batches("owner")).toEqual([1])
  })

  test("the direct wake is only a fallback for a batch nobody listens for", async () => {
    const { woken, send, listen } = fixture()
    await send()
    expect(woken).toEqual(["owner"])
    await listen("a", "owner")
    await send()
    expect(woken).toEqual(["owner"])
  })
})

describe("cursors and pickup", () => {
  test("a new subscription starts at what waits; a cursor resumes after what was seen", async () => {
    const { send, read, listen } = fixture()
    await listen("a", "owner")
    await send()
    const start = await read("owner", null)
    const first = await read("owner", start.cursor)
    expect(first.events.map((e) => e.data.batch)).toEqual([1])
    await send()
    const second = await read("owner", first.cursor)
    expect(second.events.map((e) => e.data.batch)).toEqual([2])
    expect((await read("owner", second.cursor)).events).toEqual([])
  })

  test("a page is limited by maxEvents and says when more wait", async () => {
    const { send, read, listen } = fixture()
    await listen("a", "owner")
    await send()
    await send()
    const page = await read("owner", "0", { maxEvents: 1 })
    expect(page.hasMore).toBe(true)
    expect((await read("owner", page.cursor)).events.map((e) => e.data.batch)).toEqual([2])
  })

  test("a batch older than maxAgeMs becomes one fresh event that counts them", async () => {
    const { hub, advance, send, read, listen } = fixture()
    await listen("a", "owner")
    await send()
    await send()
    advance(10 * 60_000)
    const { events } = await read("owner", "0", { maxAgeMs: 60_000 })
    expect(events).toHaveLength(1)
    expect(events[0]?.data).toEqual({ thread: "route", batch: 2, count: 2 })
    const latest = hub.view("route").sends.at(-1)
    expect((events[0]?.timestamp ?? "") > (latest?.holdUntil ?? latest?.at ?? "")).toBe(true)
  })

  test("pickup ends the event; a batch nobody read goes back when its listener leaves", async () => {
    const { hub, send, listen, batches } = fixture({ wakeFallback: false })
    await listen("a", "owner")
    await send()
    await send()
    hub.responses({ thread: "route", since: undefined })
    expect(await batches("owner")).toEqual([])

    await send()
    await hub.unlisten("a")
    expect(hub.view("route").sends.at(-1)).toMatchObject({ state: "undelivered", noListener: true })
    hub.renewLease("route", "other")
    await listen("b", "other")
    expect(await batches("other")).toEqual([3])
  })
})
