// The first step of an app sign-in creates its client row, and anyone may start one before signing
// in. So the rows are bounded: at the limit, clients that never got a token and are over an hour
// old are dropped; if the table is still full, the new install is refused.
import { APIError } from "better-auth/api"
import { APP_CLIENT_LIMIT, appClientPrefix } from "./app-client.ts"
import type { Auth } from "./auth.ts"

type Adapter = Awaited<Auth["$context"]>["adapter"]

const HOUR = 60 * 60 * 1000

export async function reserveAppClient(
  adapter: Adapter,
  origin: string,
  clientId: string,
  now: number,
): Promise<void> {
  const known = await adapter.findOne({
    model: "oauthClient",
    where: [{ field: "clientId", value: clientId }],
  })
  if (known) return
  const apps = [
    { field: "clientId", operator: "starts_with" as const, value: appClientPrefix(origin) },
  ]
  if ((await adapter.count({ model: "oauthClient", where: apps })) < APP_CLIENT_LIMIT) return

  const idle = await adapter.findMany<{ clientId: string }>({
    model: "oauthClient",
    where: [...apps, { field: "createdAt", operator: "lt" as const, value: new Date(now - HOUR) }],
  })
  for (const { clientId: stale } of idle) {
    const tokens = await adapter.count({
      model: "oauthRefreshToken",
      where: [{ field: "clientId", value: stale }],
    })
    if (tokens === 0) {
      await adapter.deleteMany({
        model: "oauthClient",
        where: [{ field: "clientId", value: stale }],
      })
    }
  }
  if ((await adapter.count({ model: "oauthClient", where: apps })) >= APP_CLIENT_LIMIT) {
    throw new APIError("TOO_MANY_REQUESTS", {
      error: "temporarily_unavailable",
      error_description: "too many app installs are waiting; try again later",
    })
  }
}
