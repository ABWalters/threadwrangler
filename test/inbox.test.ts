// New messages to a machine that listens: they wait while it is away, are given out again until a
// chat creates the thread, and are listed as recipients. Over files, with a fake clock.
import { afterEach, describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Hub } from "../src/hub/hub.ts"
import { Store } from "../src/store/store.ts"

const MINUTE = 60_000
let cleanup: () => void = () => {}
afterEach(() => cleanup())

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "threadwrangler-inbox-"))
  cleanup = () => rmSync(root, { recursive: true, force: true })
  let clock = Date.parse("2026-12-21T10:00:00Z")
  const woken: string[] = []
  const hub = new Hub(
    new Store(root),
    async (session) => {
      woken.push(session)
      return { delivered: true }
    },
    { holdMs: 0, now: () => new Date(clock) },
  )
  const advance = (ms: number) => {
    clock += ms
  }
  const read = (cursor: string | null) => hub.desk.inboxAfter("homelab", cursor)
  return { hub, woken, advance, read }
}

async function sent() {
  const f = fixture()
  await f.read(null)
  const request = await f.hub.desk.submit({ to: "inbox:homelab", text: "Check the backups" })
  return { ...f, request }
}

describe("a machine that listens", () => {
  test("is listed as a recipient, and as unknown once it has been quiet", async () => {
    const { hub, advance, read } = fixture()
    await read(null)
    const listed = async () => (await hub.desk.sessions()).sessions
    expect(await listed()).toMatchObject([{ id: "inbox:homelab", status: "online" }])
    advance(10 * MINUTE)
    expect(await listed()).toMatchObject([{ id: "inbox:homelab", status: "unknown" }])
  })

  test("gets a message once it is back, with the prompt for a new chat", async () => {
    const { woken, advance, read, request } = await sent()
    advance(24 * 60 * MINUTE)
    const start = await read(null)
    const { events } = await read(start.cursor)
    expect(events.map((e) => e.data.request)).toEqual([request.id])
    expect(events[0]?.data.prompt).toContain("Check the backups")
    expect(woken).toEqual([])
  })

  test("is told again, later each time, until a chat creates the thread", async () => {
    const { hub, advance, read, request } = await sent()
    const first = await read("0")
    expect(first.events).toHaveLength(1)
    expect((await read(first.cursor)).events).toEqual([])

    advance(MINUTE)
    const second = await read(first.cursor)
    expect(second.events.map((e) => e.data.request)).toEqual([request.id])
    expect(second.events[0]?.eventId).not.toBe(first.events[0]?.eventId)
    advance(MINUTE)
    expect((await read(second.cursor)).events).toEqual([])

    hub.create({ title: "Backups", request: request.id, owner: "ses_new" })
    advance(60 * MINUTE)
    expect((await read(second.cursor)).events).toEqual([])
    expect(() => hub.create({ title: "Again", request: request.id, owner: null })).toThrow(
      "already started",
    )
  })

  test("shows the request as waiting, and a retry gives it out at once", async () => {
    const { hub, read, request } = await sent()
    const first = await read("0")
    expect((await hub.home()).requests).toMatchObject([
      { id: request.id, state: "waiting", toTitle: "homelab", toStatus: "online" },
    ])
    await hub.desk.retry(request.id)
    expect((await read(first.cursor)).events).toHaveLength(1)
  })

  test("a name nobody listens under is refused", async () => {
    const { hub } = fixture()
    await expect(hub.desk.submit({ to: "inbox:nowhere", text: "hi" })).rejects.toThrow(
      "does not know",
    )
  })
})
