// The typed client reads a success with no body (a 204, such as a pin) without parsing JSON.
import { describe, expect, test } from "bun:test"
import { hubClient } from "@threadwrangler/contract"

describe("hubClient", () => {
  test("a 204 success resolves with no body", async () => {
    const client = hubClient(async () => new Response(null, { status: 204 }))
    await expect(
      client("POST /api/sessions/:id/pin", { params: { id: "s1" }, body: { pinned: true } }),
    ).resolves.toBeUndefined()
  })

  test("an error body becomes the thrown message", async () => {
    const client = hubClient(
      async () => new Response(JSON.stringify({ error: "no open thread" }), { status: 409 }),
    )
    await expect(
      client("POST /api/sessions/:id/pin", { params: { id: "s1" }, body: { pinned: true } }),
    ).rejects.toThrow("no open thread")
  })
})
