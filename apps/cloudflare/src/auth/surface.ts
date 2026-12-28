// The part of Better Auth that is reachable from outside. Anything not listed is a 404, so a
// plugin's other routes (registration, client management, password and email changes) do not exist.

import { installOf } from "./app-client.ts"
import type { Auth } from "./auth.ts"
import { logRefused, refusal } from "./grants.ts"

// What stands between a request for a code and a mail.
export type SendGuard = {
  human: (request: Request) => Promise<boolean>
  mayUse: (email: string) => boolean
  // Records one mail to the owner, or says that the budget is spent.
  takeSend: (owner: boolean) => Promise<boolean>
}

const BASE = "/api/auth"
const SEND = `POST ${BASE}/email-otp/send-verification-otp`
const SIGN_IN = `POST ${BASE}/sign-in/email-otp`
const TOKEN = `POST ${BASE}/oauth2/token`
const OPEN = new Set([
  SEND,
  SIGN_IN,
  `POST ${BASE}/sign-out`,
  `GET ${BASE}/oauth2/authorize`,
  TOKEN,
  `POST ${BASE}/oauth2/consent`,
  `POST ${BASE}/oauth2/revoke`,
  `GET ${BASE}/jwks`,
])

export async function serveAuth(
  auth: Auth,
  request: Request,
  guard: SendGuard,
  origin: string,
): Promise<Response> {
  const { pathname } = new URL(request.url)
  if (request.method === "GET" && pathname.startsWith("/.well-known/")) return auth.handler(request)
  const route = `${request.method} ${pathname}`
  if (!OPEN.has(route)) return new Response("Not found", { status: 404 })
  if (route === SEND) return send(auth, request, guard)
  if (route === TOKEN) return token(auth, request, guard, origin)
  const response = await auth.handler(request)
  // One refusal for every failed sign-in: "too many attempts" would tell the owner's address
  // from any other.
  if (route === SIGN_IN && !response.ok && response.status !== 429) {
    return Response.json({ message: "That code did not work." }, { status: 400 })
  }
  return response
}

// A refresh that the server refuses is logged once, with the reason read before the server acts on
// it (a reuse ends the family, so it is gone afterwards). Other grants pass through unlogged.
async function token(auth: Auth, request: Request, guard: SendGuard, origin: string) {
  const form = new URLSearchParams(await request.clone().text())
  if (form.get("grant_type") !== "refresh_token") return auth.handler(request)
  const client = installOf(origin, form.get("client_id")) ? "app" : "agent"
  const why = await refusal(
    (await auth.$context).adapter,
    form.get("refresh_token") ?? "",
    Date.now(),
    (user) => guard.mayUse(String(user?.email ?? "")),
  )
  const response = await auth.handler(request)
  if (!response.ok) logRefused(client, why ?? "other")
  return response
}

// The same answer whatever the address: whether a mail went out is not visible.
async function send(auth: Auth, request: Request, guard: SendGuard): Promise<Response> {
  const body = (await request
    .clone()
    .json()
    .catch(() => null)) as { type?: unknown; email?: unknown } | null
  const done = Response.json({ success: true })
  if (body?.type !== "sign-in") return done
  if (!(await guard.human(request))) {
    return Response.json({ message: "The human check failed. Try again." }, { status: 400 })
  }
  const email = String(body.email ?? "")
  const owner = guard.mayUse(email)
  // With the budget spent, the request goes on as a stranger's: no code is made or replaced, and
  // the address limit counts it the same, so the answers stay alike.
  const forwarded =
    !(await guard.takeSend(owner)) && owner
      ? new Request(request, {
          body: JSON.stringify({ type: "sign-in", email: "nobody@example.invalid" }),
        })
      : request
  const response = await auth.handler(forwarded)
  if (response.status === 429 || response.status === 403) return response
  return done
}
