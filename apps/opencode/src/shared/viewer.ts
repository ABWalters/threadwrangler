// URLs, auth headers and the pill's content. Pure: the window half passes the results to the host.
import type { NeedYou } from "./need-you.ts"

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

// What the composer pill shows, or null when no thread needs the user (the pill is then hidden).
export function pillModel(need: NeedYou): PillModel | null {
  if (need.count === 0) return null
  const label = pillText(need.count)
  const rows: PillRow[] = need.threads.map((thread) => ({
    id: thread.id,
    label: thread.title,
    threadId: thread.id,
  }))
  rows.push({ id: "all", label: "Open all threads", threadId: null })
  return { label, title: `${label}. Open Threadwrangler`, rows }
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
