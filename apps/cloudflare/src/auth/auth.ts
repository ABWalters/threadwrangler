// Better Auth on D1: one-time codes by email for one allowlisted address, and the OAuth server
// that MCP clients and the app sign in with. Sign-up is off; the only user row is the owner's, made
// when the owner first asks for a code.
import { cimd } from "@better-auth/cimd"
import { mcp } from "@better-auth/mcp"
import { logLine } from "@threadwrangler/rules"
import { betterAuth } from "better-auth"
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api"
import { emailOTP, jwt } from "better-auth/plugins"
import { APP_SCOPE, appResource, checkAppGrant, installOf, signInFirst } from "./app-client.ts"
import { clientMetadataFetch, isAllowedClient } from "./clients.ts"
import type { EmailSender } from "./email.ts"
import { endTooOld, extendSignIn, refusal, tooOld } from "./grants.ts"

import { LIFETIMES } from "./lifetimes.ts"
import { mayUse } from "./may-use.ts"

export type AuthEnv = {
  DB: D1Database
  // The address people and agents reach the hub at, without a trailing slash.
  PUBLIC_ORIGIN: string
  BETTER_AUTH_SECRET: string
  // The only address that may sign in. A secret: never in a file that is committed.
  OWNER_EMAIL: string
}

const codeMail = (code: string) =>
  `Your sign-in code is\n\n${code}\n\nIt works for 5 minutes. Enter it only on the page where you asked for it. If you did not ask for it, ignore this email. Nobody can sign in without it.`

export type Background = (task: Promise<unknown>) => void

export const mcpResource = (env: AuthEnv) => `${env.PUBLIC_ORIGIN}/mcp`
export const issuer = (env: AuthEnv) => `${env.PUBLIC_ORIGIN}/api/auth`

// The paths that can make an app client's row, and where each one's client id is.
const GATED = new Set(["/oauth2/authorize", "/oauth2/consent", "/oauth2/token", "/oauth2/revoke"])
type HookCtx = {
  path: string
  query?: Record<string, unknown>
  body?: unknown
  request?: Request
  redirect(url: string): unknown
  context: { adapter: { findOne(q: unknown): Promise<unknown> } }
}
const clientOf = (ctx: { path: string; query?: Record<string, unknown>; body?: unknown }) => {
  const body = (ctx.body ?? {}) as Record<string, unknown>
  if (ctx.path === "/oauth2/authorize") return ctx.query?.client_id
  if (ctx.path === "/oauth2/consent") {
    return new URLSearchParams(String(body.oauth_query ?? "")).get("client_id")
  }
  return body.client_id
}

// The gate for a hook's request, reading the adapter the library gives that request.
const gateOf = (ctx: HookCtx): Gate => ({
  path: ctx.path,
  client: clientOf(ctx),
  request: ctx.request,
  redirect: (url) => ctx.redirect(url),
  known: (client) =>
    ctx.context.adapter.findOne({
      model: "oauthClient",
      where: [{ field: "clientId", value: client }],
    }),
})

// An app install's row is made only for an owner who is signed in. Anyone else is sent to sign in
// first (authorize), or refused (token, revoke, consent), and nothing is written.
type Gate = {
  path: string
  client: unknown
  request?: Request
  redirect(url: string): unknown
  // Whether the client already has a row.
  known(client: string): Promise<unknown>
}

async function gateNewClient(gate: Gate, env: AuthEnv, current: { user: unknown } | null) {
  if (!installOf(env.PUBLIC_ORIGIN, gate.client)) return
  const client = String(gate.client)
  if ((await gate.known(client)) || (current && mayUse(env, current.user as { email?: unknown }))) {
    return
  }
  if (gate.path === "/oauth2/authorize") {
    throw gate.redirect(signInFirst(env.PUBLIC_ORIGIN, gate.request?.url ?? ""))
  }
  throw new APIError("BAD_REQUEST", { error: "invalid_client" })
}

export function createAuth(env: AuthEnv, sender: EmailSender, background?: Background) {
  if (!env.BETTER_AUTH_SECRET || !env.OWNER_EMAIL || !env.PUBLIC_ORIGIN) {
    throw new Error("set PUBLIC_ORIGIN, BETTER_AUTH_SECRET and OWNER_EMAIL")
  }
  const allowedOnly = (user: { email?: unknown } | null | undefined) => {
    if (!mayUse(env, user)) throw new APIError("FORBIDDEN", { message: "Not allowed" })
  }
  return betterAuth({
    database: env.DB,
    baseURL: env.PUBLIC_ORIGIN,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.PUBLIC_ORIGIN],
    disabledPaths: ["/token"],
    emailAndPassword: { enabled: false },
    // Its messages and arguments can hold addresses and tokens: only the kind of error is kept.
    logger: {
      level: "error",
      log: (_level, _message, ...args) => {
        const cause = args.find((arg) => arg instanceof Error) ?? null
        console.error(logLine({ event: "error", where: "auth" }, cause))
      },
    },
    rateLimit: { enabled: true, storage: "database" },
    // Used, it is extended by `expiresIn` from that use; the absolute lifetime is held where it is
    // read (identity.ts, the authorize hook below), since a refresh can extend it.
    session: { expiresIn: LIFETIMES.session },
    advanced: {
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
      // Sending runs after the response, so it takes as long for every address.
      ...(background ? { backgroundTasks: { handler: background } } : {}),
    },
    databaseHooks: {
      user: { create: { before: async (user) => allowedOnly(user) } },
      session: {
        create: {
          before: async (session, ctx) => {
            const user = await ctx?.context.internalAdapter.findUserById(session.userId)
            allowedOnly(user)
          },
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        // A session or grant from before OWNER_EMAIL changed gets nothing new.
        if (ctx.path === "/oauth2/authorize" || ctx.path === "/oauth2/consent") {
          if (ctx.path === "/oauth2/authorize") {
            checkAppGrant(env.PUBLIC_ORIGIN, ctx.query ?? {})
            const install = installOf(env.PUBLIC_ORIGIN, ctx.query?.client_id)
            // The app's consent is never remembered: a session already here is asked again. Only
            // for a browser arriving: giving consent runs authorize again, which must still find it.
            if (install && ctx.request?.method === "GET") {
              await ctx.context.adapter.deleteMany({
                model: "oauthConsent",
                where: [{ field: "clientId", value: String(ctx.query?.client_id) }],
              })
            }
          }
          const current = await getSessionFromCtx(ctx)
          if (current && tooOld(current.session.createdAt, Date.now())) {
            await endTooOld(ctx.context, current.session.token)
            // The request remembers the session it read; forget it, so the rest of the flow reads
            // the (now ended) session again and finds none.
            ctx.context.session = null
            return
          }
          await gateNewClient(gateOf(ctx), env, current)
          if (current) allowedOnly(current.user)
          return
        }
        // The library would make an install's row when it first sees the install: only an owner's
        // session may do that, and it must do it at authorize (below), so a token or revoke for an
        // install nobody has signed in with is refused before anything is written.
        if (GATED.has(ctx.path)) {
          await gateNewClient(gateOf(ctx), env, await getSessionFromCtx(ctx))
        }
        if (ctx.path === "/oauth2/token" && ctx.body?.grant_type === "refresh_token") {
          const token = String(ctx.body.refresh_token ?? "")
          const now = Date.now()
          const why = await refusal(ctx.context.adapter, token, now, (user) => mayUse(env, user))
          if (why === "too_long") throw new APIError("BAD_REQUEST", { error: "invalid_grant" })
          // Only a refresh the server will accept keeps its sign-in going.
          if (why === null) await extendSignIn(ctx.context.adapter, token, now)
          return
        }
        if (ctx.path !== "/email-otp/send-verification-otp") return
        const email = String(ctx.body?.email ?? "").toLowerCase()
        if (!mayUse(env, { email })) return
        if (await ctx.context.internalAdapter.findUserByEmail(email)) return
        await ctx.context.internalAdapter.createUser(
          { email, name: "Owner", emailVerified: false },
          ctx,
        )
      }),
    },
    plugins: [
      emailOTP({
        disableSignUp: true,
        storeOTP: "hashed",
        expiresIn: LIFETIMES.code,
        allowedAttempts: LIFETIMES.codeAttempts,
        sendVerificationOTP: async ({ email, otp }) => {
          if (!mayUse(env, { email })) return
          await sender.send({
            to: email,
            subject: "Your Threadwrangler sign-in code",
            text: codeMail(otp),
          })
        },
      }),
      jwt({ disableSettingJwtHeader: true }),
      mcp({
        loginPage: "/login",
        consentPage: "/consent",
        resource: mcpResource(env),
        scopes: ["hub", APP_SCOPE, "offline_access"],
        resources: [
          {
            identifier: appResource(env.PUBLIC_ORIGIN),
            allowedScopes: [APP_SCOPE, "offline_access"],
          },
        ],
        // Linked to every client; `checkAppGrant` is what keeps it to the app's.
        clientRegistrationDefaultResources: [appResource(env.PUBLIC_ORIGIN)],
        clientRegistrationDefaultScopes: ["hub", "offline_access"],
        clientRegistrationAllowedScopes: [APP_SCOPE],
        allowDynamicClientRegistration: false,
        accessTokenExpiresIn: LIFETIMES.accessToken,
        refreshTokenExpiresIn: LIFETIMES.refreshIdle,
        refreshTokenReuseInterval: LIFETIMES.reuse,
        // Runs on every token issue, for a code and for a refresh, before anything is stored.
        customTokenResponseFields: ({ user }) => {
          allowedOnly(user)
          return {}
        },
      }),
      cimd({
        metadataProfile: "mcp-2026-07-28",
        isMetadataDocumentUrlAllowed: (url) => isAllowedClient(env.PUBLIC_ORIGIN, url),
        fetchClientMetadataResource: clientMetadataFetch(env.PUBLIC_ORIGIN),
      }),
    ],
  })
}

export type Auth = ReturnType<typeof createAuth>
