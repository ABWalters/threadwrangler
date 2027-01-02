// An answer is confirmed by a read, not by a write. One that is not read is given out again on the
// subscription's next check, on the schedule of 5, 15 and 60 minutes, and gives up after four tries.
import { afterEach, expect, test } from "bun:test"
import { sentPhase, sentSummary } from "@threadwrangler/contract"
import { failedHeading, sentLine } from "@threadwrangler/core"
import { Hub } from "../src/hub/hub.ts"
import type { PushMessage, PushProvider } from "../src/push/expo.ts"
import { Push } from "../src/push/push.ts"
import { Store } from "../src/store/store.ts"
import { tempHub } from "./support.ts"

let cleanup: () => void = () => {}
afterEach(() => cleanup())

const MINUTE = 60_000
const reply = [{ kind: "reply" as const, text: "go" }]
const scope = { thread: "", session: "ses_owner" }

async function answered() {
  const fixture = tempHub()
  cleanup = fixture.cleanup
  let now = Date.parse("2026-12-30T10:00:00Z")
  const hub = new Hub(new Store(fixture.root), fixture.wake, {
    holdMs: 0,
    now: () => new Date(now),
  })
  hub.create({ id: "late", title: "Late", owner: "ses_owner" })
  await hub.listen("sub_1", scope)
  const batch = hub.submitBatch("late", reply)
  now += 1000
  await hub.runDue()
  return {
    hub,
    root: fixture.root,
    batch,
    later: (minutes: number) => {
      now += minutes * MINUTE
    },
    view: () => hub.view("late"),
    // The subscription's check: the events it is given after `cursor`.
    poll: async (cursor: string | null) => {
      const read = await hub.answersAfter(scope, cursor)
      return { cursor: read.cursor, seqs: read.events.map((e) => e.data.batch) }
    },
  }
}

test("an answer that was not read is given out again, and reading it stops that", async () => {
  const { hub, batch, later, poll } = await answered()
  const first = await poll("0")
  expect(first.seqs).toEqual([batch.seq])

  later(5)
  const again = await poll(first.cursor)
  expect(again.seqs).toEqual([batch.seq])
  expect(Number(again.cursor)).toBeGreaterThan(Number(first.cursor))

  hub.responses({ thread: "late", pickup: true })
  later(60)
  expect((await poll(again.cursor)).seqs).toEqual([])
})

test("an agent write that does not read the answer does not confirm it", async () => {
  const { hub, later, view } = await answered()
  later(1)
  hub.putBlock("late", "note", "Looking into it.")
  expect(view().sends[0]?.ackedAt).toBeNull()

  hub.responses({ thread: "late", pickup: true })
  hub.putBlock("late", "note2", "Done.")
  expect(view().sends[0]?.ackedAt).toBeTruthy()
})

test("the fourth try gives up once, and Try again starts the tries over", async () => {
  const { hub, batch, later, poll, view } = await answered()
  let cursor = (await poll("0")).cursor
  for (const wait of [5, 15, 60]) {
    later(wait)
    const read = await poll(cursor)
    expect(read.seqs).toEqual([batch.seq])
    cursor = read.cursor
  }

  later(60)
  expect((await poll(cursor)).seqs).toEqual([])
  const gave = view().sends[0]
  expect(gave?.gaveUp).toBe(true)
  const summary = sentSummary(view().sends)
  expect(summary && sentLine(summary, Date.now())).toBe("Not read after 4 tries")
  expect(sentPhase(view().sends)).toBe("failed")

  await hub.retry(batch.id)
  const fresh = await poll(cursor)
  expect(fresh.seqs).toEqual([batch.seq])
  expect(view().sends[0]?.gaveUp).toBeUndefined()
})

test("an answer nobody read after its last try pushes that the thread needs the user", async () => {
  const { hub, root, later, poll } = await answered()
  const sent: PushMessage[] = []
  const provider: PushProvider = {
    async send(message) {
      sent.push(message)
      return { gone: false, ticket: "t" }
    },
    async receipts(tickets) {
      return { done: tickets, gone: [] }
    },
  }
  const rules = () => ({
    quietDays: [],
    windows: [],
    zone: "UTC",
    pauseUntil: null,
    skipUntil: null,
    after: "summary" as const,
    notify: { needs: true, finished: false },
  })
  const push = new Push(root, hub, provider, () => Date.now(), rules)
  push.tokens.add("ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]")

  let cursor = (await poll("0")).cursor
  for (const wait of [5, 15, 60, 60]) {
    later(wait)
    cursor = (await poll(cursor)).cursor
  }
  await push.settled()
  expect(sent.filter((m) => m.body === "A thread needs you")).toHaveLength(1)
  push.close()
})

test("a holder that renewed its lease in the last 5 minutes holds the re-send, with no try", async () => {
  const { hub, later, poll, view } = await answered()
  const first = await poll("0")
  later(3)
  hub.renewLease("late", "ses_owner")
  later(2)
  const held = await poll(first.cursor)
  expect(held.seqs).toEqual([])

  later(5)
  expect((await poll(first.cursor)).seqs).toHaveLength(1)
  expect(view().sends[0]?.retryAt).toBeUndefined()
})

test("a restart does not confirm an answer that nobody read", async () => {
  const { hub, root, later, view } = await answered()
  later(1)
  hub.putBlock("late", "note", "Looking into it.")
  const restarted = new Hub(new Store(root), async () => ({ delivered: true }), {
    holdMs: 0,
    now: () => new Date(Date.parse("2026-12-30T10:20:00Z")),
  })
  await restarted.flushHeld()
  expect(restarted.view("late").sends[0]?.ackedAt).toBeNull()
  expect(view().sends).toHaveLength(1)
})

test("a gave-up answer is not sent again when a listener comes back, only by Try again", async () => {
  const { hub, batch, later, poll } = await answered()
  let cursor = (await poll("0")).cursor
  for (const wait of [5, 15, 60]) {
    later(wait)
    cursor = (await poll(cursor)).cursor
  }
  later(60)
  expect((await poll(cursor)).seqs).toEqual([])

  await hub.unlisten("sub_1")
  await hub.listen("sub_2", scope)
  expect((await poll(cursor)).seqs).toEqual([])
  expect(hub.getBatch(batch.id)?.gaveUpAt).toBeTruthy()
})

test("the failed heading says when the next try is, or that the hub gave up", () => {
  const send = (extra: object) =>
    ({ id: "s", at: "x", state: "sent", ackedAt: null, items: [], ...extra }) as never
  expect(failedHeading([send({ unread: true })])).toBe("Not read yet.")
  expect(failedHeading([send({ unread: true, retryAt: "2026-12-30T14:20:00.000Z" })])).toMatch(
    /^Not read yet\. Trying again at \d{1,2}:\d{2} [AP]M\.$/,
  )
  expect(failedHeading([send({ unread: true, gaveUp: true })])).toBe("Not read after 4 tries.")
  expect(failedHeading([send({ state: "undelivered" })])).toBe("Not delivered.")
})
