// The iOS app as an OAuth client, one per install. Each install's client id is the address of its
// own metadata document, which the hub answers from memory, so nothing is fetched. A grant family
// (and so reuse detection) belongs to one client, so one device's reuse signs out only that device.
// Its tokens are for the viewer's API, with a scope and an audience of their own: an agent's token
// cannot answer as the user, and the app's cannot drive MCP.
import { APIError } from "better-auth/api"

export const APP_SCOPE = "app"
export const APP_REDIRECT = "threadwrangler://oauth/callback"
// An install's id: 128 random bits from its keychain, as lower-case hex.
const INSTALL = /^[0-9a-f]{32}$/
const DOCUMENT_PATH = "/oauth/app-client/"
export const APP_DOCUMENT = /^\/oauth\/app-client\/([0-9a-f]{32})\.json$/

export const appClientPrefix = (origin: string) => `${origin}${DOCUMENT_PATH}`
export const appClientId = (origin: string, install: string) =>
  `${appClientPrefix(origin)}${install}.json`
export const appResource = (origin: string) => `${origin}/api`

// An install's first authorize, when no owner is signed in: the owner signs in first, and the
// sign-in page sends them back to this same authorize request. Only that address is ever sent to.
const AUTHORIZE = (origin: string) => `${origin}/api/auth/oauth2/authorize?`
export const signInFirst = (origin: string, authorize: string) =>
  `${origin}/login?return=${encodeURIComponent(`${AUTHORIZE(origin)}${new URL(authorize).search.slice(1)}`)}`
export const signInReturn = (origin: string, value: string | null): string | null =>
  value?.startsWith(AUTHORIZE(origin)) ? value : null

// The install a client id names, when it is an app's client of this hub.
export function installOf(origin: string, clientId: unknown): string | null {
  if (typeof clientId !== "string" || !clientId.startsWith(appClientPrefix(origin))) return null
  const rest = clientId.slice(appClientPrefix(origin).length)
  const install = rest.endsWith(".json") ? rest.slice(0, -".json".length) : ""
  return INSTALL.test(install) ? install : null
}

export const appClientDocument = (origin: string, install: string) => ({
  client_id: appClientId(origin, install),
  client_name: "Threadwrangler app",
  redirect_uris: [APP_REDIRECT],
  grant_types: ["authorization_code", "refresh_token"],
  response_types: ["code"],
  token_endpoint_auth_method: "none",
  scope: `${APP_SCOPE} offline_access`,
})

const words = (value: unknown): string[] =>
  (Array.isArray(value) ? value : [value]).flatMap((v) =>
    typeof v === "string" ? v.split(" ").filter(Boolean) : [],
  )

// An app's client asks for exactly its own scope and audience; nobody else asks for either.
export function checkAppGrant(origin: string, query: Record<string, unknown>): void {
  const scopes = words(query.scope)
  const resources = words(query.resource)
  const resource = appResource(origin)
  const isApp = installOf(origin, query.client_id) !== null
  const allowed = isApp
    ? scopes.includes(APP_SCOPE) &&
      scopes.every((s) => s === APP_SCOPE || s === "offline_access") &&
      resources.length === 1 &&
      resources[0] === resource
    : !scopes.includes(APP_SCOPE) && !resources.includes(resource)
  if (!allowed) throw new APIError("BAD_REQUEST", { error: "invalid_scope" })
}
