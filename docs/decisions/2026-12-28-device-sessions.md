# One OAuth client per app install, and sign-ins that last while used

2026-12-28

## Decision

- Each install of the iOS app is its own OAuth client. Its client id is the address of its metadata
  document on the hub: `<origin>/oauth/app-client/<id>.json`, where `<id>` is 32 lower-case hex
  characters (16 random bytes, made once and kept in the device's keychain).
- The hub answers an install's document from memory, as it did for the shared client, and never
  fetches it. Only an app client may ask for the app's scope and audience (`checkAppGrant`), and
  consent is still never remembered for the app.
- An install's client row is made only by an owner's signed-in session, at the authorize request.
  Anyone else who names a new install gets nothing written:
  - an authorize with no owner session goes to the sign-in page first, with the authorize
    address as its `return` (only an authorize address of this hub is accepted there);
  - a token, revoke or consent for an install with no row is refused as `invalid_client`.
    The gate runs in the hook, before the library looks the client up.
- A browser session and the refresh tokens made from it are extended by use, 14 days at a time.
  They end 90 days after the sign-in, however often they are used. The 90-day limit is checked
  where a session is read (`sessionAccount`, the authorize hook) and where a refresh is spent.
- A rotated refresh token answers a repeat of the same request for 2 minutes (`LIFETIMES.reuse`),
  up from 30 seconds. The app retries a failed refresh once at once, so a lost reply is repeated
  within seconds.
- Every refused refresh is logged once, with its reason (`refresh_refused`), read before the server
  acts on it. A browser session ended for age is logged as `signed_out`. A line holds the event, the
  reason and the kind of client. It never holds a token, an address or an error's message.
- The app keeps rotated tokens in memory if the keychain write fails, and writes them again before
  the next use. It ends the sign-in on a refusal only if no newer token arrived meanwhile.

## Why

- Better Auth's reuse detection ends the whole grant family for one user and one client. With one
  client for every install, one device's reuse signed out every device.
- A session that is not extended by use ended 14 days after the sign-in, and the app's refresh
  tokens could not outlive their session.
- A 30-second replay window was shorter than the time between a lost reply and the next retry.
- Client rows are written by the library when it first sees a client. Left open, anyone could make
  rows through the token, revoke and authorize endpoints, and a cap on the rows let a stranger block
  every new install. Only an owner's session may make one, so the number of rows is the owner's
  own number of installs.

## Alternatives

- One client, with the family keyed on something else: the library keys reuse detection on
  `(clientId, userId)` and has no hook for it.
- A registration endpoint that issues install ids: it would need a write from anyone, and a secret
  to check it. The metadata document already names the client, and the gate bounds its rows.
- Extending the sessions on every request from the app: the app sends no cookie, and the library
  reads a session's expiry when it checks a refresh. So the refresh itself extends the session, and
  the browser session is extended by the library on use, as before.

## Trade-off

- An install's first sign-in starts with the sign-in page, not the app's consent screen. The owner
  signs in there, and the authorize then continues to consent as before.
- A rotated refresh token could be replayed for 2 minutes by someone holding it and repeating the
  exact request. The library replays only an identical request, so the risk is narrower than the
  window length suggests.
- A device's first sign-in after this change needs one re-login. The shared client is no longer
  accepted, and no migration is kept.
- An access token can outlive a sign-in's 90 days by at most its 15-minute lifetime, because the
  token is checked for its owner and its expiry but not for the age of its sign-in.
