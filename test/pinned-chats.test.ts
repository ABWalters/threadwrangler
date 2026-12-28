import { afterEach, describe, expect, test } from "bun:test"
import { hubRoute } from "@threadwrangler/rules"
import { Hub } from "../src/hub/hub.ts"
import { Store } from "../src/store/store.ts"
import { tempHub } from "./support.ts"

let cleanup: () => void = () => {}
afterEach(() => cleanup())

const order = async (hub: Hub) => (await hub.home()).home.map((e) => e.thread.id)

describe("pinned chats: Home's order", () => {
  test("a pinned chat's threads come first, even when they are older", async () => {
    const fixture = tempHub()
    cleanup = fixture.cleanup
    const { hub } = fixture
    hub.create({ title: "Older in pinned", id: "older", owner: "ses_pinned" })
    hub.create({ title: "Newer, not pinned", id: "newer", owner: "ses_other" })
    hub.pinChat("ses_pinned", true)

    expect(await order(hub)).toEqual(["older", "newer"])
    const home = await hub.home()
    expect(home.home.map((e) => e.pinned)).toEqual([true, false])
  })

  test("sessions list pinned chats first", async () => {
    const fixture = tempHub()
    cleanup = fixture.cleanup
    const { hub } = fixture
    hub.create({ title: "A", id: "a", owner: "ses_a" })
    hub.create({ title: "B", id: "b", owner: "ses_b" })
    hub.pinChat("ses_b", true)

    const [first] = (await hub.home()).sessions
    expect(first).toMatchObject({ id: "ses_b", pinned: true })
    expect((await hub.home()).sessions.find((s) => s.id === "ses_a")?.pinned).toBe(false)
  })

  test("the page says whether its chat is pinned", async () => {
    const fixture = tempHub()
    cleanup = fixture.cleanup
    const { hub } = fixture
    hub.create({ title: "Page", id: "page", owner: "ses_page" })
    expect((await hub.pageView("page")).pinned).toBe(false)
    hub.pinChat("ses_page", true)
    expect((await hub.pageView("page")).pinned).toBe(true)
  })
})

describe("pinned chats: storage and the pin's end", () => {
  test("pins are stored, so a reopened hub on the same root still shows them", () => {
    const fixture = tempHub()
    cleanup = fixture.cleanup
    fixture.hub.create({ title: "Kept", id: "kept", owner: "ses_kept" })
    fixture.hub.pinChat("ses_kept", true)

    const reopened = new Hub(new Store(fixture.root), async () => ({ delivered: false }), {})
    expect(new Store(fixture.root).readPins()).toEqual(["ses_kept"])
    expect(reopened.list().find((e) => e.thread.id === "kept")?.pinned).toBe(true)
  })

  test("a pin ends with the chat's last thread that is not archived", async () => {
    const fixture = tempHub()
    cleanup = fixture.cleanup
    const { hub } = fixture
    hub.create({ title: "One", id: "one", owner: "ses_end" })
    hub.create({ title: "Two", id: "two", owner: "ses_end" })
    hub.pinChat("ses_end", true)

    hub.shelf.act("one", "archive")
    expect(new Store(fixture.root).readPins()).toEqual(["ses_end"])
    hub.shelf.act("two", "archive")
    expect(new Store(fixture.root).readPins()).toEqual([])
    expect((await hub.home()).sessions.find((s) => s.id === "ses_end")?.pinned).toBe(false)
  })

  test("a snoozed thread leaves the list, but its chat stays pinned", async () => {
    const fixture = tempHub()
    cleanup = fixture.cleanup
    const { hub } = fixture
    hub.create({ title: "Sleeping", id: "sleeping", owner: "ses_snooze" })
    hub.pinChat("ses_snooze", true)
    hub.shelf.act("sleeping", "snooze", "reply")

    const home = await hub.home()
    expect(home.home.map((e) => e.thread.id)).toEqual([])
    expect(home.away?.find((e) => e.thread.id === "sleeping")?.pinned).toBe(true)
    expect(new Store(fixture.root).readPins()).toEqual(["ses_snooze"])
  })

  test("a chat with no thread that is not archived cannot be pinned", () => {
    const fixture = tempHub()
    cleanup = fixture.cleanup
    expect(() => fixture.hub.pinChat("ses_nobody", true)).toThrow(/no thread/)
  })

  test("unpinning removes the chat from the stored pins", async () => {
    const fixture = tempHub()
    cleanup = fixture.cleanup
    const { hub } = fixture
    hub.create({ title: "Pinned", id: "pinned", owner: "ses_un" })
    hub.pinChat("ses_un", true)
    hub.pinChat("ses_un", false)
    expect(new Store(fixture.root).readPins()).toEqual([])
    expect((await hub.home()).home[0]?.pinned).toBe(false)
  })
})

describe("pinned chats: the HTTP route", () => {
  test("POST /api/sessions/:id/pin pins a chat and answers 204", async () => {
    const fixture = tempHub()
    cleanup = fixture.cleanup
    fixture.hub.create({ title: "Routed", id: "routed", owner: "ses_route" })
    const reply = await hubRoute(fixture.hub, {
      method: "POST",
      parts: ["sessions", "ses_route", "pin"],
      read: async () => ({ pinned: true }),
    })
    expect(reply).toEqual({ status: 204 })
    expect(new Store(fixture.root).readPins()).toEqual(["ses_route"])
  })

  test("a pinned value that is not true or false is refused", async () => {
    const fixture = tempHub()
    cleanup = fixture.cleanup
    fixture.hub.create({ title: "Routed", id: "routed2", owner: "ses_bad" })
    await expect(
      hubRoute(fixture.hub, {
        method: "POST",
        parts: ["sessions", "ses_bad", "pin"],
        read: async () => ({ pinned: "yes" }),
      }),
    ).rejects.toThrow(/must be true or false/)
  })
})
