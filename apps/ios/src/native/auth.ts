// Signing in to a hosted hub: the system's sign-in browser for the hub's own pages, and the tokens
// in the keychain, on this device only.
import * as Crypto from "expo-crypto"
import * as SecureStore from "expo-secure-store"
import * as WebBrowser from "expo-web-browser"
import {
  authorizeUrl,
  base64url,
  clientId,
  codeFrom,
  exchangeForm,
  isHostedDocument,
  REDIRECT,
  readTokens,
  type Tokens,
  tokenUrl,
} from "../logic/oauth.ts"
import { createSession, type Post, type Session } from "../logic/session.ts"

const OPTIONS = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY }

const post: Post = (url, body) =>
  fetch(url, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
    credentials: "omit",
    signal: AbortSignal.timeout(15_000),
  })

// This install's id: 16 random bytes, kept in the keychain. Made once, the first time it is needed.
const INSTALL_KEY = "device.install"
let installing: Promise<string> | undefined
export const install = (): Promise<string> => {
  // A failed keychain call is not kept: the next call tries again.
  installing ??= readOrMakeInstall().catch((error) => {
    installing = undefined
    throw error
  })
  return installing
}
async function readOrMakeInstall(): Promise<string> {
  const kept = await SecureStore.getItemAsync(INSTALL_KEY, OPTIONS)
  if (kept) return kept
  const id = Array.from(Crypto.getRandomBytes(16), (b) => b.toString(16).padStart(2, "0")).join("")
  await SecureStore.setItemAsync(INSTALL_KEY, id, OPTIONS)
  return id
}

// One per hub, so two renewals never spend the same refresh token.
const sessions = new Map<string, Session>()

export function sessionFor(origin: string): Session {
  let session = sessions.get(origin)
  if (!session) {
    // Keychain names take letters, digits, ".", "-" and "_".
    const key = `session.${origin.replace(/[^a-zA-Z0-9.-]/g, "_")}`
    session = createSession(
      origin,
      {
        async load() {
          const text = await SecureStore.getItemAsync(key, OPTIONS)
          try {
            return text ? (JSON.parse(text) as Tokens) : null
          } catch {
            return null
          }
        },
        save: (tokens) => SecureStore.setItemAsync(key, JSON.stringify(tokens), OPTIONS),
        clear: () => SecureStore.deleteItemAsync(key, OPTIONS),
        install,
      },
      post,
    )
    sessions.set(origin, session)
  }
  return session
}

const json = async (url: string) => {
  const res = await fetch(url, { credentials: "omit", signal: AbortSignal.timeout(10_000) })
  return res.ok ? ((await res.json().catch(() => null)) as unknown) : null
}

// Which kind of hub is at an address, or null where none answers.
export async function probe(origin: string): Promise<"hosted" | "local" | null> {
  try {
    const id = await install()
    const document = await json(clientId(origin, id))
    if (isHostedDocument(origin, id, document)) return "hosted"
    return (await json(`${origin}/api/home`)) ? "local" : null
  } catch {
    return null
  }
}

const random = () =>
  Array.from(Crypto.getRandomBytes(32), (b) => b.toString(16).padStart(2, "0")).join("")

// False when the user closed the browser.
export async function signIn(origin: string): Promise<boolean> {
  const id = await install()
  const verifier = random()
  const state = random()
  const digest = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
    encoding: Crypto.CryptoEncoding.BASE64,
  })
  // Ephemeral: no cookie stays behind, so signing out of the app is signing out.
  const result = await WebBrowser.openAuthSessionAsync(
    authorizeUrl(origin, id, base64url(digest), state),
    REDIRECT,
    { preferEphemeralSession: true },
  )
  if (result.type !== "success") return false
  const code = codeFrom(result.url, origin, state)
  const res = await post(tokenUrl(origin), exchangeForm(origin, id, code, verifier))
  const tokens = res.ok ? readTokens(await res.json(), Date.now()) : null
  if (!tokens) throw new Error(`The server did not complete the sign-in (HTTP ${res.status}).`)
  await sessionFor(origin).signIn(tokens)
  return true
}
