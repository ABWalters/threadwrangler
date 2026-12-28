// Each device has its own grant family, so one device's reuse signs out that device only. A
// sign-in is extended by use and ends 90 days after it was made. Refusals are logged without tokens.
import { env } from "cloudflare:workers"
import { expect, test, vi } from "vitest"
import {
  APP_CLIENT_LIMIT,
  APP_REDIRECT,
  appClientId,
  appClientPrefix,
  appResource,
} from "../src/auth/app-client.ts"
import { createAuth } from "../src/auth/auth.ts"
import { devSender } from "../src/auth/dev-sender.ts"
import { digest } from "../src/auth/grants.ts"
import { agentToken, appToken, browser, ORIGIN, randomInstall } from "./support.ts"

const DAY = 86_400_000

const db = async () => (await createAuth(env, devSender).$context).adapter

const rowOf = async (token: string) =>
  (await db()).findOne<{ id: string; sessionId: string; authTime: Date }>({
    model: "oauthRefreshToken",
    where: [{ field: "token", value: await digest(token) }],
  })

const sessionOf = async (id: string) =>
  (await db()).findOne<{ id: string; expiresAt: Date; createdAt: Date; token: string }>({
    model: "session",
    where: [{ field: "id", value: id }],
  })

// Makes a rotated refresh token's reuse window long gone, as if a while had passed.
const closeReplayWindow = async (token: string) =>
  (await db()).update({
    model: "oauthRefreshToken",
    where: [{ field: "token", value: await digest(token) }],
    update: { rotationReplayExpiresAt: new Date(0) },
  })

const setSessionFields = async (id: string, update: Record<string, Date>) =>
  (await db()).update({ model: "session", where: [{ field: "id", value: id }], update })

const old = () => new Date(Date.now() - 91 * DAY)

test("one device's reuse signs out that device and no other", async () => {
  const phone = await appToken()
  const other = await appToken()
  const rotated = (await (await phone.refresh()).json()) as { refresh_token: string }
  await closeReplayWindow(phone.grant.refresh_token ?? "")

  // The first token again, after its window: reuse. The phone's family goes.
  expect((await phone.refresh()).status).toBe(400)
  expect((await phone.refresh(rotated.refresh_token)).status).toBe(400)

  // The other device's grant is untouched.
  const kept = await other.refresh()
  expect(kept.status).toBe(200)
  expect(((await kept.json()) as { access_token?: string }).access_token).toBeTruthy()
})

test("a lost refresh response is replayed within the reuse window", async () => {
  const device = await appToken()
  const first = (await (await device.refresh()).json()) as { refresh_token: string }
  // The reply to the first call never arrived, so the same request is sent again.
  const again = await device.refresh()
  expect(again.status).toBe(200)
  const replay = (await again.json()) as { refresh_token: string }
  expect(replay.refresh_token).toBe(first.refresh_token)
})

test("a sign-in that is used keeps going past its idle time", async () => {
  const device = await appToken()
  const { sessionId } = (await rowOf(device.grant.refresh_token ?? "")) ?? { sessionId: "" }
  // The session would end in a minute, as it would after 14 idle days.
  await setSessionFields(sessionId, { expiresAt: new Date(Date.now() + 60_000) })

  expect((await device.refresh()).status).toBe(200)
  const extended = await sessionOf(sessionId)
  expect(new Date(extended?.expiresAt ?? 0).getTime()).toBeGreaterThan(Date.now() + 13 * DAY)
})

test("a sign-in is refused at 90 days, however often it was used", async () => {
  const device = await appToken()
  const token = device.grant.refresh_token ?? ""
  const { sessionId } = (await rowOf(token)) as { sessionId: string }
  await (await db()).update({
    model: "oauthRefreshToken",
    where: [{ field: "token", value: await digest(token) }],
    update: { authTime: old() },
  })
  await setSessionFields(sessionId, { createdAt: old(), expiresAt: new Date(Date.now() + DAY) })
  expect((await device.refresh()).status).toBe(400)
})

test("a browser session older than 90 days ends when it is used", async () => {
  const { owner } = await agentToken()
  expect((await owner("/api/home")).status).toBe(200)
  // Every session in this test's storage was made just now; make them all 91 days old.
  const sessions = await (await db()).findMany<{ id: string }>({ model: "session", where: [] })
  expect(sessions.length).toBeGreaterThan(0)
  for (const { id } of sessions) await setSessionFields(id, { createdAt: old() })
  expect((await owner("/api/home")).status).toBe(401)
  // The session the browser used is ended; the rest are only ended when they are used.
  const left = await (await db()).findMany<{ id: string }>({ model: "session", where: [] })
  expect(left.length).toBeLessThan(sessions.length)
})

test("an over-age browser session is not asked to approve a client; it signs in again", async () => {
  const { owner } = await agentToken()
  const adapter = await db()
  const sessions = await adapter.findMany<{ id: string }>({ model: "session", where: [] })
  for (const { id } of sessions) await setSessionFields(id, { createdAt: old() })
  const res = await owner(
    `/api/auth/oauth2/authorize?${new URLSearchParams({
      response_type: "code",
      client_id: "https://claude.ai/oauth/claude-code-client-metadata",
      redirect_uri: "http://127.0.0.1:33418/callback",
      scope: "hub offline_access",
      resource: `${ORIGIN}/mcp`,
      state: "s",
      code_challenge: "a".repeat(43),
      code_challenge_method: "S256",
    })}`,
  )
  expect(new URL(res.headers.get("location") ?? "", ORIGIN).pathname).toBe("/login")
})

test("a refused refresh is logged by its reason, with no token or address", async () => {
  const lines: unknown[] = []
  const spy = vi.spyOn(console, "log").mockImplementation((line) => {
    lines.push(line)
  })
  try {
    const device = await appToken()
    // The first refresh rotates the token; the first token again, after its window, is reuse.
    await device.refresh()
    await closeReplayWindow(device.grant.refresh_token ?? "")
    await device.refresh()
  } finally {
    spy.mockRestore()
  }
  const refused = lines.filter(
    (l): l is { event: string; reason: string; client: string } =>
      typeof l === "object" && l !== null && (l as { event?: string }).event === "refresh_refused",
  )
  expect(refused.map((l) => [l.client, l.reason])).toContainEqual(["app", "reused"])
  const text = JSON.stringify(lines.filter((l) => typeof l === "object"))
  expect(text).not.toContain(env.OWNER_EMAIL)
  expect(text).not.toMatch(/"(access_token|refresh_token|token)"/)
})

test("an app client must name a well-formed install", async () => {
  const agent = await agentToken()
  const ask = (client: string) =>
    agent.owner(
      `/api/auth/oauth2/authorize?${new URLSearchParams({
        response_type: "code",
        client_id: client,
        redirect_uri: "threadwrangler://oauth/callback",
        scope: "app offline_access",
        resource: appResource(ORIGIN),
        state: "s",
        code_challenge: "a".repeat(43),
        code_challenge_method: "S256",
      })}`,
    )
  for (const install of ["not-an-install", "A".repeat(32), "a".repeat(31)]) {
    expect((await ask(`${ORIGIN}/oauth/app-client/${install}.json`)).status).toBe(400)
  }
  expect((await ask(appClientId(ORIGIN, randomInstall()))).status).not.toBe(400)
  expect((await browser()(`/oauth/app-client/${"a".repeat(31)}.json`)).status).toBe(404)
})

test("installs that never sign in are bounded, and an idle one makes room", async () => {
  const authorize = (install: string) =>
    browser()(
      `/api/auth/oauth2/authorize?${new URLSearchParams({
        response_type: "code",
        client_id: appClientId(ORIGIN, install),
        redirect_uri: "threadwrangler://oauth/callback",
        scope: "app offline_access",
        resource: appResource(ORIGIN),
        state: "s",
        code_challenge: "a".repeat(43),
        code_challenge_method: "S256",
      })}`,
    )
  // Rows as the first step of a sign-in leaves them, without the metadata fetches that make them.
  const adapter = await db()
  // Earlier tests in this file left their installs behind; this one counts from none.
  await adapter.deleteMany({
    model: "oauthClient",
    where: [{ field: "clientId", operator: "starts_with", value: appClientPrefix(ORIGIN) }],
  })
  const installs = Array.from({ length: APP_CLIENT_LIMIT }, randomInstall)
  for (const install of installs) {
    await adapter.create({
      model: "oauthClient",
      data: {
        clientId: appClientId(ORIGIN, install),
        redirectUris: [APP_REDIRECT],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    })
  }
  expect((await authorize(randomInstall())).status).toBe(429)

  // One that never got a token and is over an hour old makes room.
  await adapter.update({
    model: "oauthClient",
    where: [{ field: "clientId", value: appClientId(ORIGIN, installs[0] ?? "") }],
    update: { createdAt: new Date(Date.now() - 2 * 60 * 60_000) },
  })
  expect((await authorize(randomInstall())).status).toBe(302)
  expect(
    await adapter.findOne({
      model: "oauthClient",
      where: [{ field: "clientId", value: appClientId(ORIGIN, installs[0] ?? "") }],
    }),
  ).toBeNull()
})
