import { afterEach, beforeAll, describe, expect, mock, test } from "bun:test"
import { Window } from "happy-dom"

// A page while its agent works: the work card stays in view, the rest folds under "Show the page".
const win = new Window({ url: "http://hub.test/thread/ws" })
Object.assign(globalThis, {
  window: win,
  document: win.document,
  HTMLElement: win.HTMLElement,
  Node: win.Node,
  localStorage: win.localStorage,
  sessionStorage: win.sessionStorage,
  HTMLHeadElement: win.HTMLHeadElement,
  location: win.location,
  EventSource: undefined,
  IntersectionObserver: class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
})

let Page: typeof import("../src/ui/Page.tsx").Page
let render: typeof import("solid-js/web").render

beforeAll(async () => {
  Page = (await import("../src/ui/Page.tsx")).Page
  render = (await import("solid-js/web")).render
})

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
  win.localStorage.clear()
  win.sessionStorage.clear()
  win.document.body.innerHTML = ""
})

const tick = async () => {
  for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0))
}

const para = (text: string) => ({
  type: "root",
  children: [{ type: "paragraph", children: [{ type: "text", value: text }] }],
})
const prose = (id: string, text: string) => ({
  id,
  kind: "markdown",
  tree: para(text),
  answered: false,
  chosen: [],
  changed: null,
  comments: [],
  version: 1,
  createdAt: "2026-12-28T10:00:00Z",
  updatedAt: "2026-12-28T10:00:00Z",
  interactive: null,
})
const work = (id: string, title: string, line: string) => ({
  id,
  kind: "WorkInProgress",
  tree: {
    type: "root",
    children: [
      {
        type: "mdxJsxFlowElement",
        name: "WorkInProgress",
        attributes: [{ type: "mdxJsxAttribute", name: "title", value: title }],
        children: [{ type: "text", value: line }],
      },
    ],
  },
  work: { started: "2026-12-28T10:00:00Z" },
  answered: false,
  chosen: [],
  changed: null,
  comments: [],
  version: 1,
  createdAt: "2026-12-28T10:00:00Z",
  updatedAt: "2026-12-28T10:00:00Z",
  interactive: null,
})

function view(blocks: unknown[]) {
  return {
    thread: {
      id: "ws",
      title: "Offline maps: first release",
      state: "active",
      summary: "",
      owner: null,
      createdAt: "2026-12-28T09:00:00Z",
      updatedAt: "2026-12-28T10:00:00Z",
    },
    blocks,
    events: [],
    notes: [],
    archives: [],
    turn: { turn: "agent", since: "2026-12-28T10:00:00Z" },
    undelivered: [],
    changes: { opened: true, entries: [] },
    holder: null,
    stale: null,
    stopped: null,
    nudges: [],
    sends: [],
  }
}

async function open(blocks: unknown[]) {
  globalThis.fetch = mock(async (url: string) => {
    if (String(url) === "/api/home") return Response.json({ home: [], sessions: [] })
    if (String(url).startsWith("/api/threads/ws")) return Response.json(view(blocks))
    return new Response("{}", { status: 404 })
  }) as unknown as typeof fetch
  const host = win.document.createElement("div")
  win.document.body.appendChild(host)
  const dispose = render(() => <Page id="ws" />, host as unknown as HTMLElement)
  await tick()
  return { host, dispose }
}

describe("a page while its agent works", () => {
  test("the work list sits in a card, and the rest folds under one quiet row", async () => {
    const { host, dispose } = await open([
      prose("intro", "Walkers can open a map with no signal."),
      work("progress", "Drawing the next map set", "Three of five drawings are done."),
    ])
    const card = host.querySelector(".work-card")
    expect(card?.textContent).toContain("In progress")
    expect(card?.textContent).toContain("Drawing the next map set")
    expect(card?.textContent).toContain("Nothing for you to do")

    const row = [...host.querySelectorAll("button")].find((b) => b.textContent === "Show the page")
    expect(row?.getAttribute("aria-expanded")).toBe("false")
    expect(host.querySelector(".fold-body")?.className).not.toContain("open")
    // The row is the quiet kind: no count, and no pill of its own.
    expect(host.textContent).not.toContain("Show the page ·")
    dispose()
  })

  test("the row opens the page", async () => {
    const { host, dispose } = await open([
      prose("intro", "Walkers can open a map with no signal."),
      work("progress", "Drawing the next map set", "Three of five drawings are done."),
    ])
    const row = [...host.querySelectorAll("button")].find((b) => b.textContent === "Show the page")
    row?.click()
    await tick()
    expect(host.querySelector(".fold-body")?.className).toContain("open")
    dispose()
  })

  test("a page with no work running does not fold", async () => {
    const { host, dispose } = await open([prose("intro", "Walkers can open a map with no signal.")])
    expect(host.querySelector(".work-card")).toBeNull()
    expect(host.textContent).not.toContain("Show the page")
    dispose()
  })
})
