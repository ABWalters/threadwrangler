// New messages to a chat that listens: they travel on its answers subscription, wait while it is
// away, and are given out again until it creates the thread. Over files, with a fake clock.
import { afterEach, describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Hub } from "../src/hub/hub.ts"
import { Store } from "../src/store/store.ts"

const MINUTE = 60_000
const scope = { thread: "", session: "ses_chat" }
let cleanup: () => void = () => {}
afterEach(() => cleanup())

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "threadwrangler-listening-"))
  cleanup = () => rmSync(root, { recursive: true, force: true })
  let clock = Date.parse("2026-12-21T10:00:00Z")
  const woken: string[] = []
  let reachable = true
  const hub = new Hub(
    new Store(root),
    async (session) => {
      if (!reachable) return { delivered: false, reason: "closed" }
      woken.push(session)
      return { delivered: true }
    },
    { holdMs: 0, now: () => new Date(clock) },
  )
  const advance = (ms: number) => {
    clock += ms
  }
  const listen = async () => {
    await hub.listen("sub", scope)
    hub.desk.heard("ses_chat", "Backups chat")
  }
  const close = async () => {
    reachable = false
    await hub.unlisten("sub")
  }
  const read = (cursor: string) => hub.answersAfter(scope, cursor)
  const send = () => hub.desk.submit({ to: "ses_chat", text: "Check the backups" })
  return { hub, woken, advance, listen, close, read, send }
}

describe("a listening chat", () => {
  test("is listed by its name, online while it listens and kept when it leaves", async () => {
    const { hub, listen, close } = fixture()
    await listen()
    const listed = async () => (await hub.desk.sessions()).sessions
    expect(await listed()).toMatchObject([{ title: "Backups chat", status: "online" }])
    await close()
    expect(await listed()).toMatchObject([{ title: "Backups chat", listening: true }])
    expect((await listed())[0]?.status).not.toBe("online")
  })

  test("is told of a message on its subscription, not woken", async () => {
    const { woken, listen, read, send } = fixture()
    await listen()
    const request = await send()
    const { events } = await read("0")
    expect(events.map((e) => e.data)).toMatchObject([{ kind: "request", request: request.id }])
    expect(woken).toEqual([])
  })

  test("is told again after 5, 15 and 60 minutes, then not again, unless it creates the thread", async () => {
    const { hub, advance, listen, read, send } = fixture()
    await listen()
    const request = await send()
    let cursor = (await read("0")).cursor
    expect((await read(cursor)).events).toEqual([])

    const ids = new Set<string>()
    for (const wait of [5, 15, 60]) {
      advance(wait * MINUTE)
      const again = await read(cursor)
      expect(again.events).toHaveLength(1)
      ids.add(again.events[0]?.eventId ?? "")
      cursor = again.cursor
    }
    expect(ids.size).toBe(3)
    advance(60 * MINUTE)
    expect((await read(cursor)).events).toEqual([])

    hub.create({ title: "Backups", request: request.id, owner: "ses_chat" })
    advance(60 * MINUTE)
    expect((await read(cursor)).events).toEqual([])
    expect(() => hub.create({ title: "Again", request: request.id, owner: null })).toThrow(
      "already started",
    )
  })

  test("gets a message sent while it was offline once it is back", async () => {
    const { hub, advance, listen, close, read, send } = fixture()
    await listen()
    await close()
    const request = await send()
    await hub.runDue()
    advance(MINUTE)
    await hub.desk.flushHeld()
    expect((await hub.home()).requests).toMatchObject([
      { id: request.id, state: "waiting", toTitle: "Backups chat", toOffline: true },
    ])
    advance(24 * 60 * MINUTE)
    await listen()
    expect((await read("0")).events).toHaveLength(1)
  })

  test("a chat that does not listen is still woken directly", async () => {
    const { hub, woken, send } = fixture()
    hub.create({ title: "Old", id: "old", owner: "ses_chat" })
    await send()
    await hub.desk.flushHeld()
    expect(woken).toEqual(["ses_chat"])
  })
})
