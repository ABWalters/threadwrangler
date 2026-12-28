import { afterEach, describe, expect, test } from "bun:test"
import { BatchError, HubError } from "@threadwrangler/rules"
import { submitSeen, tempHub } from "./support.ts"

let cleanup: () => void = () => {}
afterEach(() => cleanup())

const ask = `<Ask question="Which path?">
  <Option id="a">Do A</Option>
  <Option id="b">Do B</Option>
</Ask>`

function page(holdMs?: number) {
  const fixture = tempHub({ delivered: true }, holdMs)
  cleanup = fixture.cleanup
  const { hub, woken } = fixture
  hub.create({ title: "Closing", owner: "ses_owner" })
  hub.putBlock("closing", "notes", "Some text the user is done with.")
  hub.putBlock("closing", "pick", ask)
  hub.putBlock("closing", "task", `<ActionRequired label="Done">Run it.</ActionRequired>`)
  return { ...fixture, hub, woken }
}

const closedIds = (hub: ReturnType<typeof page>["hub"]) =>
  hub
    .view("closing")
    .blocks.filter((b) => b.closed !== undefined)
    .map((b) => b.id)

describe("closing a block: it rides with a send", () => {
  test("a close on its own is refused: it never sends", () => {
    const { hub } = page()
    expect(() => submitSeen(hub, "closing", [{ kind: "close", block: "notes" }])).toThrow(
      BatchError,
    )
    expect(hub.responses({ thread: "closing" }).responses).toHaveLength(0)
  })

  test("a close goes with a reply and is applied when the send is delivered", async () => {
    const { hub, woken } = page()
    submitSeen(hub, "closing", [
      { kind: "close", block: "notes" },
      { kind: "reply", text: "Thanks, that is enough." },
    ])
    expect(closedIds(hub)).toEqual([])

    await hub.flushHeld()

    expect(closedIds(hub)).toEqual(["notes"])
    expect(woken).toHaveLength(1)
    expect(woken[0]?.text).toContain('Closed by the user: block "notes" is gone from their page')
    const kinds = hub.responses({ thread: "closing" }).responses.map((r) => r.kind)
    expect(kinds).toEqual(["close", "reply"])
  })

  test("Undo before the hold ends leaves the block open", () => {
    const { hub } = page(60_000)
    const batch = submitSeen(hub, "closing", [
      { kind: "close", block: "notes" },
      { kind: "reply", text: "Wait, not yet." },
    ])
    hub.undoBatch(batch.id)
    expect(closedIds(hub)).toEqual([])
  })

  test("a block closed by the user takes no new text from the agent", async () => {
    const { hub } = page()
    submitSeen(hub, "closing", [
      { kind: "close", block: "notes" },
      { kind: "reply", text: "Done." },
    ])
    await hub.flushHeld()

    expect(() => hub.putBlock("closing", "notes", "Rewritten.")).toThrow(HubError)
    expect(hub.view("closing").blocks.find((b) => b.id === "notes")?.closed).toBeDefined()
  })

  test("reopening brings the block back, and the agent may write it again", async () => {
    const { hub } = page()
    submitSeen(hub, "closing", [
      { kind: "close", block: "notes" },
      { kind: "reply", text: "Done." },
    ])
    await hub.flushHeld()
    submitSeen(hub, "closing", [
      { kind: "reopen", block: "notes" },
      { kind: "reply", text: "Actually, one more thing." },
    ])
    await hub.flushHeld()

    expect(closedIds(hub)).toEqual([])
    expect(() => hub.putBlock("closing", "notes", "Updated after reopen.")).not.toThrow()
  })

  test("a block the user is not allowed to close is refused", () => {
    const { hub } = page()
    expect(() =>
      submitSeen(hub, "closing", [
        { kind: "close", block: "task" },
        { kind: "reply", text: "x" },
      ]),
    ).toThrow(BatchError)
  })
})

describe("closing an Ask: its question is skipped in the same send", () => {
  test("an open Ask cannot be closed without its skip", () => {
    const { hub } = page()
    expect(() =>
      submitSeen(hub, "closing", [
        { kind: "close", block: "pick" },
        { kind: "reply", text: "x" },
      ]),
    ).toThrow(BatchError)
  })

  test("skip and close together: the Ask is answered and closed", async () => {
    const { hub } = page()
    submitSeen(hub, "closing", [
      { kind: "answer", block: "pick", choice: [], skipped: true },
      { kind: "close", block: "pick" },
    ])
    await hub.flushHeld()

    const view = hub.view("closing").blocks.find((b) => b.id === "pick")
    expect(view?.answered).toBe(true)
    expect(view?.closed).toBeDefined()
  })
})

describe("closing and the page's changes", () => {
  test("closing an updated block leaves no change mark behind", async () => {
    const { hub } = page()
    hub.markRead("closing", { action: "open" })
    hub.putBlock("closing", "notes", "Changed by the agent.")
    expect(hub.view("closing").changes.entries.some((e) => e.id === "notes")).toBe(true)

    submitSeen(hub, "closing", [
      { kind: "close", block: "notes" },
      { kind: "reply", text: "Done." },
    ])
    await hub.flushHeld()

    expect(hub.view("closing").changes.entries.some((e) => e.id === "notes")).toBe(false)
  })
})
