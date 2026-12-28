// The top of a thread page as every client draws it: the title, the agent's newest words, one small
// line (the milestone marks, their count and the time) and what that line opens to: the goal, the
// milestones, the server and the session. Pure, so the rules are tested once, not per client.
import type { Notification, Stale, Thread } from "@threadwrangler/contract"
import { whenLabel } from "./finished.ts"
import type { PageHead } from "./page-head.ts"
import { type PlanView, planView } from "./plan.ts"
import { hostOf } from "./server-names.ts"
import { statusLine } from "./status-line.ts"

export type HeaderThread = Pick<
  Thread,
  "title" | "goal" | "state" | "milestones" | "summary" | "summaryAt" | "updatedAt" | "createdAt"
>

// The server a page belongs to, as its header names it. A single server needs no name, so none is
// shown with fewer than two. Its address is given only while the name was made from the address.
// `name` is the user's own name for it ("" when none); `label` is the name shown (serverLabels).
export function headerServer(
  servers: { origin: string; name: string; label: string }[],
  origin: string,
): { name: string; address: string | null } | null {
  const found = servers.find((s) => s.origin === origin)
  if (servers.length < 2 || !found) return null
  return { name: found.label, address: found.name ? null : hostOf(origin) }
}

export type HeaderInput = {
  head: PageHead
  note: Notification | null | undefined
  stale: Stale | null
  // When a finished thread finished, as an ISO time (see finishedAt).
  finishedAt: string | null
  // The server's name, and its address only when the name was made from the address. Null where the
  // page has one server and needs no name (the web page).
  server: { name: string; address: string | null } | null
}

export type ThreadHeader = {
  // The bar's status, as pageHead gives it: "Waiting on you", "Finished".
  status: string
  title: string
  // The agent's newest words, and when it said them. Empty when it has said nothing yet. `old`:
  // the thread has gone quiet since, so the words are greyed and `said` says so.
  note: string
  said: string
  old: boolean
  // The small line shown closed: one mark per milestone, then "2 of 3 · 09:05". Both are empty
  // without milestones or a time. The milestones themselves, when opened, are `plan`.
  meta: string
  plan: PlanView | null
  // What the small line opens to, besides the milestones.
  goal: string | null
  server: { name: string; address: string | null } | null
  session: string
}

export function threadHeader(
  thread: HeaderThread,
  input: HeaderInput,
  now = Date.now(),
): ThreadHeader {
  const { head } = input
  const plan = planView(thread, { stale: input.stale, needs: head.tone === "needs" }, now)
  const line = statusLine(thread, input.note, input.stale, now)
  // A finished thread's line gives the time it finished; how long it took is on the Finished card.
  const time =
    thread.state === "finished" && input.finishedAt
      ? whenLabel(input.finishedAt, new Date(now))
      : head.time
  return {
    status: head.status,
    title: thread.title,
    note: line.text,
    said: line.said,
    old: line.old,
    // Without a count or a time, the line names the session, so it still has words to open from.
    meta: [plan?.count, time].filter(Boolean).join(" · ") || head.session,
    plan,
    goal: thread.goal || null,
    server: input.server,
    session: [head.session, head.project, head.sessionState].filter(Boolean).join(" · "),
  }
}
