// URLs, auth headers and the pill's content. Pure: the window half passes the results to the host.
import { type NeedYou, ownedBy } from "./need-you.ts"

// The local server's default address (the server's own default port). Used when no `url` is set.
export const DEFAULT_BASE = "http://127.0.0.1:8780"

// The base URL from plugin options: an http or https origin, with an optional path. A missing or
// blank value means the local default. Null when the value is not a web URL; the plugin then
// stays idle and says so.
export function configuredBase(value: unknown): string | null {
  if (value === undefined || (typeof value === "string" && value.trim() === "")) {
    return DEFAULT_BASE
  }
  if (typeof value !== "string") return null
  try {
    const url = new URL(value.trim())
    if (url.protocol !== "http:" && url.protocol !== "https:") return null
    return url.toString().replace(/\/+$/, "")
  } catch {
    return null
  }
}

// The viewer's page for one thread, or its home page without an id.
export function viewerUrl(base: string, threadId?: string): string {
  return threadId ? `${base}/thread/${encodeURIComponent(threadId)}` : `${base}/`
}

export function homeUrl(base: string): string {
  return `${base}/api/home`
}

// The bearer token is optional: a local server has none.
export function requestHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = { accept: "application/json" }
  if (token) headers.authorization = `Bearer ${token}`
  return headers
}

// Threadwrangler's own wording for a count of threads that need the user.
export function pillText(count: number): string {
  return `${count} ${count === 1 ? "needs" : "need"} you`
}

export type PillRow = { id: string; label: string; threadId: string | null }
export type PillModel = { label: string; title: string; rows: PillRow[] }

// What the composer pill shows for one main chat: the threads that need the user and that chat
// owns. Null when there are none, so the pill is hidden.
export function pillModel(
  need: NeedYou,
  owner: string | null,
  sideOpen: boolean,
): PillModel | null {
  const threads = ownedBy(need, owner)
  if (threads.length === 0) return null
  const label = pillText(threads.length)
  const rows: PillRow[] = threads.map((thread) => ({
    id: thread.id,
    label: thread.title,
    threadId: thread.id,
  }))
  rows.push({ id: "all", label: "Open all threads", threadId: null })
  rows.push({
    id: "side",
    label: sideOpen ? "Hide side view" : "Show side view",
    threadId: null,
  })
  return { label, title: `${label}. Open Threadwrangler`, rows }
}

// Embeds accept only `https:` and a loopback `http:` address (the host's URL policy). A hosted
// viewer on another address cannot be embedded.
export function isEmbeddable(url: string): boolean {
  const parsed = new URL(url)
  if (parsed.protocol === "https:") return true
  return (
    parsed.protocol === "http:" &&
    ["127.0.0.1", "localhost", "[::1]"].includes(parsed.hostname)
  )
}

// Why the side view cannot show the viewer, or null when it can. An embed cannot send the bearer
// token, and it has none of the browser's cookies, so a hosted viewer that needs a token is refused.
export function sideViewProblem(base: string, token: string | null): string | null {
  if (token) return "The side view cannot sign in with a token. Open Threadwrangler in your browser."
  if (!isEmbeddable(base)) {
    return "The side view needs an https address or a local http address."
  }
  return null
}

// The part of the built-in browser plugin's `browser` contract that opens a session's side tab.
export type BrowserContract = {
  canOpen(sessionId: string): boolean
  open(sessionId: string, url: string): void
}

export type Openers = {
  sessionId: string | null
  browser: BrowserContract | null
  systemBrowser(url: string): void
}

// Opens the page in the session's side tab, else in the system browser: a new session with no
// message yet has no session id, and the browser plugin can be off.
export function openViewer(url: string, openers: Openers): "side" | "system" {
  const { sessionId, browser } = openers
  if (sessionId && browser?.canOpen(sessionId)) {
    browser.open(sessionId, url)
    return "side"
  }
  openers.systemBrowser(url)
  return "system"
}
