import { expect, test } from "bun:test"
import {
  authorizeUrl,
  clientId,
  codeFrom,
  isHostedDocument,
  type Tokens,
} from "../src/logic/oauth.ts"
import { createSession, type Post } from "../src/logic/session.ts"
import { lastDay } from "../src/logic/sign-in.ts"

const HUB = "https://hub.example.com"
const INSTALL = "0123456789abcdef0123456789abcdef"
const NOW = 1_000_000

const grant = (n: number) => ({ access_token: `a${n}`, refresh_token: `r${n}`, expires_in: 900 })

function setup(stored: Tokens | null, post?: Post, failSaves = false) {
  let saved = stored
  let renewals = 0
  const answer: Post = async () => ({ ok: true, status: 200, json: async () => grant(++renewals) })
  const session = createSession(
    HUB,
    {
      load: async () => saved,
      save: async (t) => {
        if (failSaves) throw new Error("keychain locked")
        saved = t
      },
      clear: async () => {
        saved = null
      },
      install: async () => INSTALL,
    },
    post ?? answer,
    () => NOW,
  )
  return { session, saved: () => saved, renewals: () => renewals }
}

const fresh = { access: "a0", refresh: "r0", expiresAt: NOW + 900_000 }
const stale = { ...fresh, expiresAt: NOW }
const refused =
  (status: number): Post =>
  async () => ({ ok: false, status, json: async () => ({}) })

test("the token goes to its own hub and nowhere else", async () => {
  const { session } = setup(fresh)
  expect(await session.headers(`${HUB}/api/home`)).toEqual({ authorization: "Bearer a0" })
  for (const url of [
    "https://elsewhere.example.com/api/home",
    "https://hub.example.com.evil.example/x",
    "http://hub.example.com/api/home",
    "/api/home",
  ]) {
    expect(await session.headers(url)).toEqual({})
  }
})

test("requests at once renew a lapsing token once", async () => {
  const { session, saved, renewals } = setup(stale)
  const seen = await Promise.all([1, 2, 3].map(() => session.headers(`${HUB}/a`)))
  expect(seen.map((h) => h.authorization)).toEqual(Array(3).fill("Bearer a1"))
  expect(renewals()).toBe(1)
  expect(saved()?.refresh).toBe("r1")
})

test("a refused token is renewed and the request sent once more", async () => {
  const { session } = setup(fresh)
  const sent: string[] = []
  const fetch = session.wrap(async (_url, init?: { headers?: Record<string, string> }) => {
    sent.push(init?.headers?.authorization ?? "")
    return { status: sent.length === 1 ? 401 : 200 }
  })
  expect((await fetch(`${HUB}/api/home`)).status).toBe(200)
  expect(sent).toEqual(["Bearer a0", "Bearer a1"])
})

test("a refused renewal signs out; a hub that is down does not", async () => {
  const gone = setup(stale, refused(400))
  let ended = 0
  gone.session.onEnded(() => ended++)
  expect(await gone.session.headers(`${HUB}/a`)).toEqual({})
  expect([ended, gone.saved()]).toEqual([1, null])

  for (const post of [refused(503), refused(429), () => Promise.reject(new Error("offline"))]) {
    const down = setup(stale, post)
    await down.session.headers(`${HUB}/a`)
    expect(down.saved()).toEqual(stale)
  }
})

test("signing out during a renewal stays signed out", async () => {
  let answer = () => {}
  const { session, saved } = setup(stale, async (url) => {
    if (url.endsWith("/token")) await new Promise<void>((done) => (answer = done))
    return { ok: true, status: 200, json: async () => grant(1) }
  })
  const request = session.headers(`${HUB}/a`)
  await Bun.sleep(0)
  await session.signOut()
  answer()
  expect(await request).toEqual({})
  expect(saved()).toBeNull()
})

test("the request asks for the app's scope and audience, and takes only its own answer", () => {
  const url = new URL(authorizeUrl(HUB, INSTALL, "challenge", "s1"))
  expect(url.searchParams.get("scope")).toBe("app offline_access")
  expect(url.searchParams.get("resource")).toBe(`${HUB}/api`)
  expect(url.searchParams.get("code_challenge_method")).toBe("S256")
  // Its own client: the device's id is in the client id, and no other device's is.
  expect(url.searchParams.get("client_id")).toBe(clientId(HUB, INSTALL))
  const back = "threadwrangler://oauth/callback?code=c&state="
  expect(codeFrom(`${back}s1`, HUB, "s1")).toBe("c")
  expect(() => codeFrom(`${back}other`, HUB, "s1")).toThrow()
  expect(() => codeFrom(`${back}s1&iss=https://evil.example/api/auth`, HUB, "s1")).toThrow()
  expect(() => codeFrom("threadwrangler://oauth/callback?state=s1", HUB, "s1")).toThrow()
})

test("only a server's own document marks it hosted", () => {
  expect(isHostedDocument(HUB, INSTALL, { client_id: clientId(HUB, INSTALL) })).toBe(true)
  expect(isHostedDocument(HUB, INSTALL, { client_id: clientId(HUB, "f".repeat(32)) })).toBe(false)
  expect(isHostedDocument(HUB, INSTALL, {})).toBe(false)
})

test("a sign-in keeps its first day", async () => {
  expect(lastDay(Date.UTC(2026, 11, 25, 12))).toBe("25 March")

  const { session, saved } = setup(null)
  await session.signIn(stale)
  await session.headers(`${HUB}/a`)
  expect(saved()).toMatchObject({ refresh: "r1", since: NOW })
})

test("a failed refresh is tried once more at once", async () => {
  let calls = 0
  const answer: Post = async () => {
    calls++
    if (calls === 1) throw new Error("connection reset")
    return { ok: true, status: 200, json: async () => grant(calls) }
  }
  const { session, saved } = setup(stale, answer)
  expect(await session.headers(`${HUB}/a`)).toEqual({ authorization: "Bearer a2" })
  expect([calls, saved()?.refresh]).toEqual([2, "r2"])
})

test("a busy hub is tried once more; a refusal is not retried", async () => {
  let calls = 0
  const busy: Post = async () => {
    calls++
    return calls === 1
      ? { ok: false, status: 503, json: async () => ({}) }
      : { ok: true, status: 200, json: async () => grant(calls) }
  }
  expect((await setup(stale, busy).session.headers(`${HUB}/a`)).authorization).toBe("Bearer a2")
  let refusals = 0
  const refuse: Post = async () => {
    refusals++
    return { ok: false, status: 400, json: async () => ({}) }
  }
  const gone = setup(stale, refuse)
  await gone.session.headers(`${HUB}/a`)
  expect([refusals, gone.saved()]).toEqual([1, null])
})

test("rotated tokens are kept when the device cannot store them, and stored on the next use", async () => {
  let failing = true
  let stored: Tokens | null = null
  let renewals = 0
  const session = createSession(
    HUB,
    {
      load: async () => stale,
      save: async (t) => {
        if (failing) throw new Error("keychain locked")
        stored = t
      },
      clear: async () => {
        stored = null
      },
      install: async () => INSTALL,
    },
    async () => ({ ok: true, status: 200, json: async () => grant(++renewals) }),
    () => NOW,
  )
  expect(await session.headers(`${HUB}/a`)).toEqual({ authorization: "Bearer a1" })
  expect(stored).toBeNull()
  failing = false
  expect(await session.headers(`${HUB}/a`)).toEqual({ authorization: "Bearer a1" })
  expect(stored).toMatchObject({ refresh: "r1" })
  expect(renewals).toBe(1)
})
