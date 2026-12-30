import assert from "node:assert/strict"
import { test } from "node:test"
import { type Get, loadNeedYou } from "../src/shared/load.ts"

const base = "http://tw.test"

const home = {
  home: [
    {
      thread: { id: "a", title: "Deploy", state: "active" },
      turn: { turn: "you" },
    },
  ],
}

test("reads the home API once with the bearer token, and counts what needs the user", async () => {
  const calls: { url: string; headers: Record<string, string> }[] = []
  const get: Get = async (url, headers) => {
    calls.push({ url, headers })
    return { ok: true, status: 200, json: home }
  }
  const need = await loadNeedYou(base, "tok", get)
  assert.deepEqual(calls, [
    {
      url: "http://tw.test/api/home",
      headers: { accept: "application/json", authorization: "Bearer tok" },
    },
  ])
  assert.equal(need.count, 1)
  assert.equal(need.error, null)
})

test("a refused read is an empty state with the status, not a throw", async () => {
  const need = await loadNeedYou(base, null, async () => ({
    ok: false,
    status: 401,
  }))
  assert.deepEqual(need, {
    count: 0,
    threads: [],
    error: "Threadwrangler answered 401",
  })
})

test("an unreachable server is an empty state with a short error", async () => {
  const need = await loadNeedYou(base, null, async () => {
    throw new Error("connect ECONNREFUSED 10.0.0.1:4321")
  })
  assert.deepEqual(need, {
    count: 0,
    threads: [],
    error: "Threadwrangler is unreachable",
  })
})
