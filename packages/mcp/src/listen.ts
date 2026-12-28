// How an agent subscribes to the `answers` event. One text, used by the server instructions, the
// create_thread result and the help topic, so they cannot drift apart. The steps were checked
// against OpenCode and Claude Code (see README, "Answers as events"); the words are in
// packages/guidance/text/hints/listen-steps.md.
import { guide } from "@threadwrangler/guidance"
import { ANSWERS } from "./events.ts"

// The arguments of the subscription: the caller's own session id when the hub knows it (OpenCode
// sends it with every call) with the chat's title for the caller to fill in, else the thread.
export function listenArguments(thread: string, session: string | null) {
  return session ? { session, name: "<this chat's title>" } : { thread }
}

// The steps for each client, with <args> left for the caller to fill in.
export const LISTEN_STEPS = guide("hints/listen-steps").section("Text", { event: ANSWERS })

const WHY = guide("hints/listen-steps").section("Why")

// What create_thread returns, so the agent that just made a thread knows how to hear it.
// `subscribed`: the session's subscription is already there and covers this thread.
export function listenHint(thread: string, session: string | null, subscribed: boolean) {
  if (subscribed) return { subscribed, how: guide("hints/listen-steps").section("Subscribed") }
  const args = listenArguments(thread, session)
  return {
    event: ANSWERS,
    arguments: args,
    why: WHY,
    how: LISTEN_STEPS.replaceAll("<args>", JSON.stringify(args)),
  }
}
