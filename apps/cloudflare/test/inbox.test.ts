// A new message on the hosted hub: a signed-in machine listens under a name, the owner picks that
// name, and the chat it starts claims the request.
import { expect, test } from "vitest"
import { agentToken, mcpClient, post } from "./support.ts"

test("a message reaches the listening machine and its chat starts the thread", {
  timeout: 30_000,
}, async () => {
  const { token, owner } = await agentToken()
  const { client, events } = await mcpClient(token)
  const subscription = await events.subscribe<{ request: string; prompt: string }>({
    name: "inbox",
    arguments: { name: "homelab" },
    delivery: "poll",
  })
  const listed = async () => (await (await owner("/api/sessions")).json()) as object
  await expect.poll(listed).toMatchObject({
    sessions: [{ id: "inbox:homelab", status: "online", inbox: true }],
  })

  const image =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
  // As large as a photo: more than other API calls may send.
  const photo = btoa(atob(image) + "\0".repeat(300_000))
  const upload = await owner("/api/uploads", post({ name: "dot.png", base64: photo }))
  const { asset } = (await upload.json()) as { asset: string }
  const message = { to: "inbox:homelab", text: "Check the backups", images: [asset] }
  const sent = await owner("/api/requests", post(message))
  expect(sent.status).toBe(201)

  const next = await subscription[Symbol.asyncIterator]().next()
  const request = next.value?.data.request as string
  expect(next.value?.data.prompt).toContain("Check the backups")
  const picture = await client.callTool({ name: "get_asset", arguments: { request, asset } })
  expect(picture.isError).toBeFalsy()
  expect((await owner(`/api/uploads/${asset}`)).status).toBe(200)

  const made = await client.callTool({
    name: "create_thread",
    arguments: { id: "backups", title: "Backups", request },
  })
  expect(made.isError).toBeFalsy()
  const home = (await (await owner("/api/home")).json()) as { requests: object[] }
  expect(home.requests).toEqual([])
  await subscription.cancel()
  await client.close()
})
