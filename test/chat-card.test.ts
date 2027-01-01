// The chat card, end to end: the real tools over MCP, and the view's own script run against a fake
// MCP Apps host.
import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { createServer, type Server } from "node:http"
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client"
import { Window } from "happy-dom"
import { createHandler } from "../src/http/app.ts"
import { allowedHosts } from "../src/http/security.ts"
import { submitSeen, tempHub } from "./support.ts"

const URL_BASE = "http://127.0.0.1"
const ask = (q: string) => `<Ask question="${q}">
  <Option id="a">A</Option>
  <Option id="b">B</Option>
</Ask>`
const action = `<ActionRequired label="Merge it">Please merge.</ActionRequired>`

let server: Server
let client: Client
const fixture = tempHub()

beforeAll(async () => {
  server = createServer(
    createHandler({
      hub: fixture.hub,
      viewerDir: "/nonexistent",
      allowed: allowedHosts("127.0.0.1"),
      publicUrl: URL_BASE,
    }),
  )
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done))
  const port = (server.address() as { port: number }).port
  client = new Client({ name: "card-test", version: "1.0.0" })
  await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`)))
})

afterAll(async () => {
  await client.close()
  server.close()
  fixture.cleanup()
})

const call = (name: string, args: Record<string, unknown>) =>
  client.callTool({ name, arguments: args, _meta: { "ai.opencode/sessionID": "ses_card" } })
const cardOf = async (name: string, args: Record<string, unknown>) => {
  const result = await call(name, args)
  expect(result.structuredContent).toBeUndefined()
  return result._meta?.["threadwrangler/card"]
}

describe("which calls show a card", () => {
  test("only the tools that can need the user declare the view", async () => {
    const { tools } = await client.listTools()
    const withView = tools.filter((t) => t._meta?.ui).map((t) => t.name)
    expect(withView.sort()).toEqual(["finish_thread", "put_block", "put_blocks"])
    const resource = await client.readResource({ uri: "ui://threadwrangler/card" })
    expect(resource.contents[0]?.mimeType).toBe("text/html;profile=mcp-app")
  })

  test("a new question or action shows everything waiting; other writes show nothing", async () => {
    await call("create_thread", { title: "Ship" })
    const at = { thread: "ship" }
    expect(await cardOf("put_block", { ...at, id: "progress", mdx: "Hi" })).toBeUndefined()
    expect(await cardOf("put_block", { ...at, id: "q", mdx: ask("Which?") })).toMatchObject({
      kind: "waiting",
      title: "Ship",
      questions: 1,
      actions: 0,
      first: "Which?",
      kinds: ["q"],
      newBlocks: 0,
      messages: 0,
      url: `${URL_BASE}/thread/ship`,
    })
    expect(await cardOf("put_block", { ...at, id: "q", mdx: ask("Which?") })).toBeUndefined()
    expect(await cardOf("put_block", { ...at, id: "q", mdx: ask("Which now?") })).toBeDefined()
    const more = await cardOf("put_blocks", {
      ...at,
      blocks: [{ id: "merge", mdx: action }],
    })
    expect(more).toMatchObject({ questions: 1, actions: 1, first: "Which now?", kinds: ["q", "t"] })

    fixture.hub.markRead("ship", { action: "open" })
    const after = await cardOf("put_block", { ...at, id: "r", mdx: ask("Where?") })
    expect(after).toMatchObject({ newBlocks: 1 })
    await call("remove_block", { ...at, id: "r" })

    submitSeen(fixture.hub, "ship", [{ kind: "answer", block: "q", choice: ["a"] }])
    expect(await cardOf("put_block", { ...at, id: "progress", mdx: "More" })).toBeUndefined()

    expect(await cardOf("finish_thread", at)).toMatchObject({ kind: "finished", title: "Ship" })
  })

  test("the view carries its own typefaces", async () => {
    const [view] = (await client.readResource({ uri: "ui://threadwrangler/card" })).contents
    const html = (view as { text: string }).text
    expect(html).not.toMatch(/__SERIF__|__SANS__/)
    expect(html).not.toMatch(/https?:\/\//)
  })
})

type Message = { id?: number; method?: string; params?: Record<string, unknown> }

async function mount(hostContext: object, openReply: object = { result: {} }) {
  const html = await Bun.file(new URL("../packages/mcp/src/card.html", import.meta.url)).text()
  const window = new Window()
  const posted: Message[] = []
  const send = (data: object) =>
    window.dispatchEvent(
      Object.assign(new window.Event("message"), { data: { jsonrpc: "2.0", ...data } }),
    )
  window.parent.postMessage = (message: Message) => {
    posted.push(message)
    queueMicrotask(() => {
      if (message.method === "ui/initialize") send({ id: message.id, result: { hostContext } })
      if (message.method === "ui/open-link") send({ id: message.id, ...openReply })
    })
  }
  const script = html.match(/<script>([\s\S]*)<\/script>/)?.[1] as string
  window.document.write(html.replace(/<script>[\s\S]*<\/script>/, ""))
  new Function("window", "document", "ResizeObserver", script)(
    window,
    window.document,
    window.ResizeObserver,
  )
  await Bun.sleep(1)
  const show = (card: object | undefined) =>
    send({
      method: "ui/notifications/tool-result",
      params: card ? { _meta: { "threadwrangler/card": card } } : {},
    })
  const byId = (id: string) => window.document.getElementById(id) as unknown as HTMLElement
  return { window, posted, send, show, byId }
}

const base = {
  title: "Ship",
  url: `${URL_BASE}/thread/s`,
  mix: { core: "cobalt", sweep: "sky", glint: "coral", angle: 40 },
}
const waiting = {
  ...base,
  kind: "waiting",
  questions: 2,
  actions: 1,
  messages: 0,
  first: "Which?",
  kinds: ["q", "q", "t"],
  newBlocks: 4,
}
const finished = {
  ...base,
  kind: "finished",
  summary: "It shipped.",
  createdAt: "2020-03-04T10:00:00",
  finishedAt: "2020-03-04T13:10:00",
}

describe("the view", () => {
  test("follows the host theme, says what waits and opens the page through the host", async () => {
    const view = await mount({ theme: "dark" })
    view.show(waiting)
    expect(view.window.document.documentElement.getAttribute("data-theme")).toBe("dark")
    expect(view.byId("root").hidden).toBe(false)
    expect(view.byId("word").textContent).toBe("3 need you")
    expect(view.byId("what").textContent).toBe("Which?")
    expect(view.byId("title").textContent).toBe("Ship")
    view.byId("open").click()
    const opens = view.posted.filter((m) => m.method === "ui/open-link")
    expect(opens.map((m) => m.params)).toEqual([{ url: waiting.url }])
    view.send({ method: "ui/notifications/host-context-changed", params: { theme: "light" } })
    expect(view.window.document.documentElement.getAttribute("data-theme")).toBe("light")
  })

  test("one open item reads as Needs you, and the count is the sum of all kinds", async () => {
    const view = await mount({})
    view.show({ ...waiting, questions: 1, actions: 0, kinds: ["q"], newBlocks: 0 })
    expect(view.byId("word").textContent).toBe("Needs you")
    view.show({ ...waiting, questions: 9, actions: 3, messages: 2, kinds: Array(14).fill("q") })
    expect(view.byId("word").textContent).toBe("14 need you")
  })

  test("a finished card says so and shows its summary", async () => {
    const view = await mount({})
    view.show(finished)
    expect(view.byId("word").textContent).toBe("Finished")
    expect(view.byId("what").textContent).toBe("It shipped.")
    expect(view.byId("title").textContent).toBe("Ship")
    expect(view.window.document.getElementById("root")?.getAttribute("data-kind")).toBe("finished")
  })

  test("a result with nothing to show stays hidden and reports zero height", async () => {
    const view = await mount({ theme: "light" })
    view.show(undefined)
    expect(view.byId("root").hidden).toBe(true)
    const sizes = view.posted.filter((m) => m.method === "ui/notifications/size-changed")
    expect(sizes.at(-1)?.params?.height).toBe(0)
  })

  test("a click on the line or on Open each opens the page through the host", async () => {
    const view = await mount({})
    view.show(waiting)
    view.byId("root").click()
    view.byId("open").click()
    const opens = view.posted.filter((m) => m.method === "ui/open-link")
    expect(opens).toHaveLength(2)
  })

  test("selected text does not open the line, but Open still does", async () => {
    const view = await mount({})
    view.show(waiting)
    Object.assign(view.window, { getSelection: () => ({ toString: () => "Which" }) })
    view.byId("root").click()
    view.byId("open").click()
    const opens = view.posted.filter((m) => m.method === "ui/open-link")
    expect(opens).toHaveLength(1)
  })

  test.each([{ error: { code: 1 } }, { result: { isError: true } }])(
    "shows the address when the host will not open it: %o",
    async (refusal) => {
      const view = await mount({}, refusal)
      view.show(finished)
      view.byId("open").click()
      await Bun.sleep(1)
      expect(view.byId("address").hidden).toBe(false)
      expect(view.byId("address").textContent).toBe(base.url)
    },
  )
})
