# One OAuth client per app install, and sign-ins that last while used

2026-12-28

## Decision

- Each install of the iOS app is its own OAuth client. Its client id is the address of its metadata
  document on the hub: `<origin>/oauth/app-client/<id>.json`, where `<id>` is 32 lower-case hex
  characters (16 random bytes, made once and kept in the device's keychain).
- The hub answers an install's document from memory, as it did for the shared client, and never
  fetches it. The rule that only an app client may ask for the app's scope and audience
  (`checkAppGrant`) and the scope and audience isolation stay as they were. Consent is still never
  remembered for the app.
- The hub keeps at most 50 app client rows. A new install is refused when the table is full and
  no row can be dropped. A row that never got a token and is over an hour old is dropped first.
- A browser session and the refresh tokens made from it are extended by use, 14 days at a time.
  They end 90 days after the sign-in, however often they are used. The 90-day limit is checked
  where a session is read (`sessionAccount`, the authorize hook) and where a refresh is spent.
- A rotated refresh token answers a repeat of the same request for 15 minutes (`LIFETIMES.reuse`),
  up from 30 seconds. The app renews within that time, because its access token lasts 15 minutes.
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
- A 30-second replay window was shorter than the time between a lost reply and the next renewal.

## Alternatives

- One client, with the family keyed on something else: the library keys reuse detection on
  `(clientId, userId)` and has no hook for it.
- A registration endpoint that issues install ids: it needs a write from anyone and a secret to
  check it. The metadata document already names the client, and its rows are bounded directly.
- Extending the sessions on every request from the app: the app sends no cookie, and the library
  reads a session's expiry when it checks a refresh. So the refresh itself extends the session, and
  the browser session is extended by the library on use, as before.

## Trade-off

- Each install costs one row, and a stranger can fill the table with rows that never sign in. The
  bound then refuses a new install for up to an hour. Existing installs are not affected.
- The replay window is 15 minutes. Someone holding a rotated refresh token could take the newest
  tokens within that window by repeating the exact request. The library replays only an identical
  request, so the risk is narrower than the window length suggests.
- A device's first sign-in after this change needs one re-login. The shared client is no longer
  accepted, and no migration is kept.
- An access token can outlive a sign-in's 90 days by at most its 15-minute lifetime, because the
  token is checked for its owner and its expiry but not for the age of its sign-in.
