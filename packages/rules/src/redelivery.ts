// The schedule for an answer or a chat message that nobody has read. It is one rule for both: a
// try is a delivery to a listening session. After try n the next one waits WAITS[n-1] (the last
// wait repeats), and after MAX_TRIES tries and the last wait the item gives up.
export const MINUTE = 60_000
export const MAX_TRIES = 4
const WAITS_MIN = [5, 15, 60]

// How long after try `tries` the next try is due, or the give-up is due after the last one.
export function waitAfter(tries: number): number {
  const index = Math.min(Math.max(tries, 1), WAITS_MIN.length) - 1
  return (WAITS_MIN[index] as number) * MINUTE
}
