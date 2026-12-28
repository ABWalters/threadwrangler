// Who is calling: a browser by its session cookie, an agent by its access token. Either way the
// answer is the account whose hub they reach, and only for a user who may still use this one.
import { requireMcpAuth } from "@better-auth/mcp"
import { accountOf } from "./account.ts"
import { APP_SCOPE, appResource, installOf } from "./app-client.ts"
import { type Auth, type AuthEnv, issuer, mcpResource } from "./auth.ts"
import { endTooOld, tooOld } from "./grants.ts"
import { mayUse } from "./may-use.ts"

export async function sessionAccount(
  auth: Auth,
  env: AuthEnv,
  request: Request,
): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session || !mayUse(env, session.user)) return null
  if (tooOld(session.session.createdAt, Date.now())) {
    await endTooOld(await auth.$context, session.session.token)
    return null
  }
  return accountOf(env.DB, session.user.email)
}

type Serve = (request: Request, account: string, endsAt: number) => Promise<Response>

// Runs `serve` for a good token of one audience and scope whose user may still use the hub.
function withToken(
  auth: Auth,
  env: AuthEnv,
  grant: { resource: string; scope: string; app?: true },
  serve: Serve,
): (request: Request) => Promise<Response> {
  return requireMcpAuth(
    auth,
    async (request, claims) => {
      const context = await auth.$context
      const user = claims.sub ? await context.internalAdapter.findUserById(claims.sub) : null
      const wrongClient = grant.app && installOf(env.PUBLIC_ORIGIN, claims.azp) === null
      if (!user || !mayUse(env, user) || wrongClient) {
        return new Response("Forbidden", { status: 403 })
      }
      // `endsAt` is when the token expires, in milliseconds.
      return serve(request, await accountOf(env.DB, user.email), (claims.exp ?? 0) * 1000)
    },
    { resource: grant.resource, issuer: issuer(env), requiredScopes: [grant.scope] },
  )
}

// An agent on /mcp. A refusal is a 401 with the discovery pointer.
export const withAgent = (auth: Auth, env: AuthEnv, serve: Serve) =>
  withToken(auth, env, { resource: mcpResource(env), scope: "hub" }, serve)

// The iOS app on the viewer's routes.
export const withApp = (auth: Auth, env: AuthEnv, serve: Serve) =>
  withToken(
    auth,
    env,
    {
      resource: appResource(env.PUBLIC_ORIGIN),
      scope: APP_SCOPE,
      app: true,
    },
    serve,
  )
