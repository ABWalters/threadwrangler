// The signed-in state of one hosted hub: keeps a fresh access token and puts it on requests to that
// hub and nowhere else.
import {
  clientId,
  form,
  readTokens,
  refreshForm,
  revokeUrl,
  type Tokens,
  tokenUrl,
} from "./oauth.ts"

export type Vault = {
  load(): Promise<Tokens | null>
  save(tokens: Tokens): Promise<void>
  clear(): Promise<void>
  // This install's id, kept on this device: the same for every hub.
  install(): Promise<string>
}

export type Post = (
  url: string,
  form: string,
) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>

// Renewed this long before it lapses, so it does not lapse on the way.
const EARLY_MS = 60_000
// The hub refused the grant itself. Anything else (no network, 429, 5xx) may pass.
const REFUSED = new Set([400, 401, 403])

export type Session = ReturnType<typeof createSession>

export function createSession(origin: string, vault: Vault, post: Post, now = Date.now) {
  let tokens: Tokens | null | undefined
  let renewing: Promise<void> | null = null
  // A rotated token the device could not store yet: saved again before it is used.
  let unsaved = false
  // Bumped on sign-in and sign-out, so a renewal already on its way cannot undo them.
  let generation = 0
  const ended = new Set<() => void>()

  const load = async () => {
    if (tokens === undefined) {
      const stored = await vault.load()
      if (tokens === undefined) tokens = stored
    }
    return tokens
  }
  const end = async () => {
    generation++
    tokens = null
    unsaved = false
    await vault.clear()
    for (const listener of ended) listener()
  }
  // Keeps the rotated tokens in memory whatever the store does: the old ones are spent.
  const keep = async (next: Tokens) => {
    tokens = next
    unsaved = true
    await vault.save(next).then(
      () => {
        unsaved = false
      },
      () => {},
    )
  }
  const renew = async (from: Tokens) => {
    const mine = generation
    const install = await vault.install()
    const attempt = () =>
      post(tokenUrl(origin), refreshForm(origin, install, from.refresh)).catch(() => null)
    let res = await attempt()
    // No reply, or the hub is busy: try once more at once. A reply lost on the way is replayed.
    if (!res?.ok && !(res && REFUSED.has(res.status))) res = await attempt()
    const next = res?.ok ? readTokens(await res.json().catch(() => null), now()) : null
    if (mine !== generation) return
    if (next) {
      await keep(from.since === undefined ? next : { ...next, since: from.since })
    } else if (res && REFUSED.has(res.status) && tokens === from) {
      await end()
    }
  }
  // `stale` is a token the hub just refused: renewed unless that already happened.
  const access = async (stale?: string): Promise<string | null> => {
    const have = await load()
    if (!have) return null
    if (unsaved && tokens)
      await vault.save(tokens).then(
        () => (unsaved = false),
        () => {},
      )
    if (have.access === stale || have.expiresAt - now() < EARLY_MS) {
      renewing ??= renew(have).finally(() => {
        renewing = null
      })
      await renewing
    }
    return tokens?.access ?? null
  }
  const own = (url: string) => {
    try {
      return new URL(url).origin === origin && origin.startsWith("https:")
    } catch {
      return false
    }
  }

  return {
    origin,
    signedIn: async () => !!(await load()),
    // When the owner signed in here, if signed in.
    since: async () => (await load())?.since,
    async signIn(next: Tokens) {
      generation++
      tokens = { ...next, since: now() }
      unsaved = false
      await vault.save(tokens)
    },
    async signOut() {
      const have = await load()
      const gone =
        have &&
        post(
          revokeUrl(origin),
          form({
            client_id: clientId(origin, await vault.install()),
            token: have.refresh,
            token_type_hint: "refresh_token",
          }),
        ).catch(() => null)
      await end()
      await gone
    },
    // Told when the hub no longer accepts this sign-in.
    onEnded(listener: () => void): () => void {
      ended.add(listener)
      return () => void ended.delete(listener)
    },
    // What a request for `url` carries: nothing unless it is this hub's.
    async headers(url: string): Promise<Record<string, string>> {
      const token = own(url) ? await access() : null
      return token ? { authorization: `Bearer ${token}` } : {}
    },
    // `fetch` as the signed-in owner. A refused token is renewed and the request sent once more.
    wrap<I extends { headers?: Record<string, string> }, R extends { status: number }>(
      fetch: (url: string, init: I) => Promise<R>,
    ) {
      return async (url: string, init?: I): Promise<R> => {
        const token = own(url) ? await access() : null
        const send = (bearer: string | null) =>
          fetch(url, {
            ...init,
            ...(bearer
              ? {
                  headers: { ...init?.headers, authorization: `Bearer ${bearer}` },
                  credentials: "omit",
                }
              : {}),
          } as unknown as I)
        const response = await send(token)
        if (!token || response.status !== 401) return response
        const next = await access(token)
        return next && next !== token ? send(next) : response
      }
    },
  }
}
