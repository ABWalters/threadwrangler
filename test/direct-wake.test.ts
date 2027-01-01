// A direct wake whose answer was lost may still have been accepted. It is retried in the same chat
// with the same key, which the server takes once, on the 5, 15, 60 minute schedule. Fake clock.
import { afterEach, expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { WakeResult } from "@threadwrangler/rules"
import { Hub } from "../src/hub/hub.ts"
import { Store } from "../src/store/store.ts"
import { submitSeen } from "./support.ts"

const MINUTE = 60_000
const reply = [{ kind: "reply" as const, text: "go" }]
let cleanup: () => void = () => {}
afterEach(() => cleanup())

// A fake OpenCode: `answer` says, for each call, what the client gets back and whether the server
// took the prompt. A key the server has taken returns the first answer again, and takes nothing new.
type Answer = { result: WakeResult; accepted: boolean }
function fakeServer(answer: (call: number) => Answer) {
  const taken = new Set<string>()
  const prompts: string[] = []
  const calls: { session: string; key: string }[] = []
  const wake = async (session: string, _text: string, key: string): Promise<WakeResult> => {
    calls.push({ session, key })
    if (taken.has(key)) return { delivered: true }
    const { result, accepted } = answer(calls.length)
    if (accepted) {
      taken.add(key)
      prompts.push(key)
    }
    return result
  }
  return { wake, prompts, calls }
}

const lostButTaken: Answer = { result: { delivered: false, reason: "timed out" }, accepted: true }
const lostNotTaken: Answer = { result: { delivered: false, reason: "timed out" }, accepted: false }

function fixture(answer: (call: number) => Answer) {
  const root = mkdtempSync(join(tmpdir(), "threadwrangler-wake-"))
  cleanup = () => rmSync(root, { recursive: true, force: true })
  let now = Date.parse("2026-12-30T10:00:00Z")
  const server = fakeServer(answer)
  const make = () => new Hub(new Store(root), server.wake, { holdMs: 0, now: () => new Date(now) })
  const hub = make()
  hub.create({ id: "late", title: "Late", owner: "ses_owner" })
  const batch = submitSeen(hub, "late", reply)
  now += 1000
  return {
    hub,
    batch,
    server,
    restart: make,
    later: (minutes: number) => {
      now += minutes * MINUTE
    },
    view: () => hub.view("late"),
  }
}

test("a timed-out wake that the server took makes one prompt, and the retry is not a second", async () => {
  const { hub, batch, later, server } = fixture((call) =>
    call === 1 ? lostButTaken : { result: { delivered: true }, accepted: true },
  )
  await hub.runDue()
  expect(hub.getBatch(batch.id)).toMatchObject({
    state: "undelivered",
    wake: { session: "ses_owner" },
    tries: 1,
  })

  later(5)
  await hub.runDue()
  const key = `msg_${batch.id}_ses_owner`
  expect(server.calls.map((c) => c.key)).toEqual([key, key])
  expect(server.prompts).toEqual([key])
  expect(hub.getBatch(batch.id)).toMatchObject({ state: "sent", wake: { delivered: true } })
})

test("a lost wake is retried in the same chat on the schedule, and gives up after four tries", async () => {
  const { hub, batch, later, server, view } = fixture(() => lostNotTaken)
  await hub.runDue()
  for (const wait of [5, 15, 60]) {
    later(wait)
    await hub.runDue()
  }
  expect(server.calls).toHaveLength(4)
  expect(new Set(server.calls.map((c) => c.session))).toEqual(new Set(["ses_owner"]))

  later(60)
  await hub.runDue()
  expect(server.calls).toHaveLength(4)
  expect(view().sends[0]?.gaveUp).toBe(true)

  await hub.retry(batch.id)
  expect(server.calls).toHaveLength(5)
  expect(hub.getBatch(batch.id)?.gaveUpAt).toBeUndefined()
})

test("a restart keeps the schedule: nothing goes before its time, and the retry then goes", async () => {
  const { hub, batch, later, server, restart } = fixture(() => lostButTaken)
  await hub.runDue()
  expect(hub.nextDue()).toBeDefined()

  const again = restart()
  await again.flushHeld()
  expect(server.calls).toHaveLength(1)

  later(5)
  await again.runDue()
  expect(server.calls.map((c) => c.key)).toEqual([
    `msg_${batch.id}_ses_owner`,
    `msg_${batch.id}_ses_owner`,
  ])
  expect(server.prompts).toHaveLength(1)
})

test("the local timer runs the retry at its time, without anything else calling the hub", async () => {
  const { batch, later, server, hub } = fixture(() => lostNotTaken)
  const timers: { run: () => void; wait: number }[] = []
  const real = globalThis.setTimeout
  globalThis.setTimeout = ((run: () => void, wait: number) => {
    timers.push({ run, wait })
    return 0
  }) as unknown as typeof setTimeout
  try {
    await hub.runDue()
  } finally {
    globalThis.setTimeout = real
  }
  expect(timers.map((t) => t.wait)).toEqual([5 * MINUTE])

  later(5)
  timers[0]?.run()
  await new Promise((done) => real(done, 0))
  expect(server.calls.map((c) => c.key)).toEqual([
    `msg_${batch.id}_ses_owner`,
    `msg_${batch.id}_ses_owner`,
  ])
})

test("a retry whose chat is gone goes on to the owner", async () => {
  const { hub, batch, later, server } = fixture((call) => {
    if (call === 1) return lostNotTaken
    if (call === 2) return { result: { delivered: false, refused: true }, accepted: false }
    return { result: { delivered: true }, accepted: true }
  })
  hub.renewLease("late", "ses_sub")
  await hub.runDue()
  later(5)
  await hub.runDue()
  expect(server.calls.map((c) => c.session)).toEqual(["ses_sub", "ses_sub", "ses_owner"])
  expect(server.calls[2]?.key).toBe(`msg_${batch.id}_ses_owner`)
  expect(hub.getBatch(batch.id)).toMatchObject({ state: "sent", wake: { delivered: true } })
})
