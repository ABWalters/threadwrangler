// Refresh grants: what is checked before a refresh token is spent, how a sign-in is extended, and
// the log of each refusal. A log line holds a reason and a kind of client, never a token, an
// address or an error's message.
import { type AuthReason, logLine } from "@threadwrangler/rules"
import type { Auth } from "./auth.ts"
import { LIFETIMES } from "./lifetimes.ts"

type Context = Awaited<Auth["$context"]>
type Adapter = Context["adapter"]

type Row = {
  id: string
  sessionId?: string | null
  userId: string
  expiresAt: Date | string
  authTime?: Date | string | null
  revoked?: Date | string | null
  rotatedAt?: Date | string | null
  rotationReplayExpiresAt?: Date | string | null
}

const ms = (value: Date | string | null | undefined) => new Date(value ?? 0).getTime()

// Refresh tokens are stored as their SHA-256, base64url.
export async function digest(token: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")
}

// A sign-in older than the absolute lifetime gets nothing new.
export const tooOld = (signedIn: Date | string | null | undefined, now: number) =>
  now - ms(signedIn) > LIFETIMES.absolute * 1000

// Why the server would refuse this refresh token now, or null when it would accept it. A token
// rotated within the reuse window is accepted: the library replays its answer.
export async function refusal(
  adapter: Adapter,
  token: string,
  now: number,
  mayUse: (user: { email?: unknown } | null) => boolean,
): Promise<AuthReason | null> {
  const row = await adapter.findOne<Row>({
    model: "oauthRefreshToken",
    where: [{ field: "token", value: await digest(token) }],
  })
  if (!row) return "unknown_token"
  const replayable = !!row.rotatedAt && ms(row.rotationReplayExpiresAt) >= now
  if (row.revoked && !replayable) return "reused"
  if (ms(row.expiresAt) < now) return "expired"
  if (tooOld(row.authTime, now)) return "too_long"
  const user = await adapter.findOne<{ email?: unknown }>({
    model: "user",
    where: [{ field: "id", value: row.userId }],
  })
  if (!mayUse(user)) return "owner_changed"
  if (row.sessionId) {
    const session = await adapter.findOne<{ expiresAt: Date | string }>({
      model: "session",
      where: [{ field: "id", value: row.sessionId }],
    })
    if (!session || ms(session.expiresAt) < now) return "session_ended"
  }
  return null
}

// Moves the end of a refresh token's sign-in on by one idle lifetime, never past its absolute one.
export async function extendSignIn(adapter: Adapter, token: string, now: number): Promise<void> {
  const row = await adapter.findOne<Row>({
    model: "oauthRefreshToken",
    where: [{ field: "token", value: await digest(token) }],
  })
  if (!row?.sessionId) return
  const absolute = ms(row.authTime) + LIFETIMES.absolute * 1000
  const idle = now + LIFETIMES.session * 1000
  await adapter.update({
    model: "session",
    where: [{ field: "id", value: row.sessionId }],
    update: { expiresAt: new Date(Math.min(idle, absolute)), updatedAt: new Date(now) },
  })
}

export const logRefused = (client: "app" | "agent", reason: AuthReason) =>
  console.log(logLine({ event: "refresh_refused", client, reason }))

// Ends a browser session that is older than the absolute lifetime, and says so.
export async function endTooOld(
  context: { internalAdapter: { deleteSession(token: string): Promise<unknown> } },
  token: string,
): Promise<void> {
  await context.internalAdapter.deleteSession(token)
  console.log(logLine({ event: "signed_out", client: "browser", reason: "too_long" }))
}
