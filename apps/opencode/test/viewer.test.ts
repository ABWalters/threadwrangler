import assert from "node:assert/strict"
import { test } from "node:test"
import { needYouFrom } from "../src/shared/need-you.ts"
import {
  configuredBase,
  DEFAULT_BASE,
  homeUrl,
  openViewer,
  pillModel,
  pillText,
  requestHeaders,
  viewerUrl,
} from "../src/shared/viewer.ts"

test("the base is the local server unless a url is set", () => {
  assert.equal(configuredBase(undefined), DEFAULT_BASE)
  assert.equal(configuredBase("  "), DEFAULT_BASE)
  assert.equal(DEFAULT_BASE, "http://127.0.0.1:8780")
})

test("a set url must be an http or https URL; anything else is invalid", () => {
  assert.equal(configuredBase("https://tw.example.test/"), "https://tw.example.test")
  assert.equal(configuredBase("http://127.0.0.1:4321/base///"), "http://127.0.0.1:4321/base")
  assert.equal(configuredBase("ftp://tw.example.test"), null)
  assert.equal(configuredBase("not a url"), null)
  assert.equal(configuredBase(42), null)
})

test("the viewer's home and thread pages, and the home API", () => {
  assert.equal(viewerUrl("http://h"), "http://h/")
  assert.equal(viewerUrl("http://h", "abc-1"), "http://h/thread/abc-1")
  assert.equal(viewerUrl("http://h", "a/b"), "http://h/thread/a%2Fb")
  assert.equal(homeUrl("http://h"), "http://h/api/home")
})

test("a bearer token is sent only when one is set", () => {
  assert.deepEqual(requestHeaders(null), { accept: "application/json" })
  assert.deepEqual(requestHeaders("s3cret"), {
    accept: "application/json",
    authorization: "Bearer s3cret",
  })
})

test("the pill uses the viewer's wording for one and many", () => {
  assert.equal(pillText(1), "1 needs you")
  assert.equal(pillText(3), "3 need you")
})

test("the pill is hidden at zero, and lists the threads then the open-all row", () => {
  assert.equal(pillModel(needYouFrom({ home: [] })), null)

  const model = pillModel(
    needYouFrom({
      home: [
        {
          thread: { id: "a", title: "Deploy", state: "active" },
          turn: { turn: "you" },
        },
        { thread: { id: "b", state: "blocked" }, turn: { turn: "agent" } },
      ],
    }),
  )
  assert.deepEqual(model, {
    label: "2 need you",
    title: "2 need you. Open Threadwrangler",
    rows: [
      { id: "a", label: "Deploy", threadId: "a" },
      { id: "b", label: "b", threadId: "b" },
      { id: "all", label: "Open all threads", threadId: null },
    ],
  })
})

test("the system browser is used only when there is no side tab to open", () => {
  const run = (sessionId: string | null, canOpen: boolean | null) => {
    const opened: string[] = []
    const browser =
      canOpen === null
        ? null
        : { canOpen: () => canOpen, open: (id: string) => opened.push(`side ${id}`) }
    openViewer("http://h/", { sessionId, browser, systemBrowser: (url) => opened.push(url) })
    return opened
  }
  assert.deepEqual(run("s1", true), ["side s1"])
  assert.deepEqual(run(null, true), ["http://h/"])
  assert.deepEqual(run("s1", false), ["http://h/"])
  assert.deepEqual(run("s1", null), ["http://h/"])
})
