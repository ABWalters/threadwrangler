// Lifetimes, in seconds. A sign-in (its browser session and each app or agent grant made from it)
// stays while it is used: a use moves its end on by `session` or `refreshIdle`. It never runs past
// `absolute` after the sign-in, however often it is used. A refresh token is replaced on each use,
// lapses when unused, and is refused once the sign-in is `absolute` old.
export const LIFETIMES = {
  code: 5 * 60,
  codeAttempts: 3,
  session: 14 * 86_400,
  accessToken: 15 * 60,
  refreshIdle: 14 * 86_400,
  absolute: 90 * 86_400,
  // A rotated refresh token answers a repeat of the same request for this long, so a response lost
  // on the way is replayed rather than signing the device out. The app's access token lasts 15
  // minutes, so its next renewal comes within this time.
  reuse: 15 * 60,
}
