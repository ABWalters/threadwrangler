import { afterEach, describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Hub } from "../src/hub/hub.ts"
import { Store } from "../src/store/store.ts"

// The reply that tells an agent to set a goal and milestones, once per thread.
const TEXT =
  "This looks like work of several steps. Set a goal and milestones with set_state, or ignore this."

let cleanup: () => void = () => {}
afterEach(() => cleanup())

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "threadwrangler-plan-"))
  cleanup = () => rmSync(root, { recursive: true, force: true })
  const wake = async () => ({ delivered: true })
  const open = () => new Hub(new Store(root), wake, { holdMs: 60_000 })
  const state = { hub: open() }
  state.hub.create({ title: "Billing: rate limits", id: "billing", owner: null })
  return {
    get hub() {
      return state.hub
    },
    restart: () => {
      state.hub = open()
    },
  }
}

// An agent write, then the check that the server runs after it.
const write = (f: ReturnType<typeof fixture>, block: string, mdx: string) => {
  f.hub.putBlock("billing", block, mdx)
  return f.hub.planHint("billing")
}

const work = (text: string) => `<WorkInProgress title="Reading logs">\n${text}\n</WorkInProgress>`

describe("plan hint", () => {
  test("a work-in-progress block on a thread with no milestones gets the hint", () => {
    const f = fixture()
    expect(write(f, "progress", work("Two are in."))).toBe(TEXT)
  })

  test("a steps block gets the hint too", () => {
    const f = fixture()
    const steps =
      "<Steps>\n  <Step>Swap the theme</Step>\n  <Step>Update the screenshots</Step>\n</Steps>"
    expect(write(f, "plan", steps)).toBe(TEXT)
  })

  test("plain notes and questions do not", () => {
    const f = fixture()
    expect(write(f, "note", "Gates open at nine.")).toBe("")
  })

  test("the hint comes once per thread, even if the thread gets no milestones", () => {
    const f = fixture()
    expect(write(f, "progress", work("Two are in."))).toBe(TEXT)
    f.hub.removeBlock("billing", "progress")
    expect(write(f, "again", work("Three are in."))).toBe("")
    f.restart()
    expect(write(f, "later", work("Four are in."))).toBe("")
  })

  test("a thread with milestones never gets the hint", () => {
    const f = fixture()
    f.hub.setState("billing", "active", "Busy", { milestones: ["Retries agreed"] })
    expect(write(f, "progress", work("Two are in."))).toBe("")
  })

  test("re-writing a block that is already work does not count as adding it", () => {
    const f = fixture()
    f.hub.setState("billing", "active", "Busy", { milestones: ["Retries agreed"] })
    f.hub.putBlock("billing", "progress", work("Two are in."))
    f.hub.setState("billing", "active", "Busy", { milestones: [] })
    expect(write(f, "progress", work("Three are in."))).toBe("")
    expect(write(f, "other", work("Reading again."))).toBe(TEXT)
  })

  test("turning a plain block into work counts as adding it", () => {
    const f = fixture()
    f.hub.putBlock("billing", "progress", "Reading logs now.")
    expect(write(f, "progress", work("Reading logs now."))).toBe(TEXT)
  })

  test("no hint is given when nothing is pending", () => {
    const f = fixture()
    expect(f.hub.planHint("billing")).toBe("")
  })
})
