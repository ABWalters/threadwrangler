// What one `answers` subscription is told, as a pure read of the batches routed to it, across
// threads, and of the new messages for its chat (desk/listening.ts). The cursor is a delivery number: a batch takes a new one each time it is routed, so
// one that is routed late or again is still ahead of every cursor. A batch is visible only until
// the agent has read it with get_responses. The payload carries ids and a count, never the
// answers: the agent reads those with get_responses.
import type { Batch } from "@threadwrangler/contract"
import { guide } from "@threadwrangler/guidance"
import type { RequestDelivery } from "./desk/listening.ts"
import type { Listener } from "./hub/ports.ts"

export type AnswersEvent = {
  eventId: string
  timestamp: string
  // A nudge has count 0, kind "nudge" and the text to act on. An answers event has neither,
  // except text to say the reply reopened the thread.
  data: { thread: string; batch: number; count: number; kind?: "nudge"; text?: string }
}

export type SessionEvent = AnswersEvent | RequestDelivery["event"]

export type AnswersRead = { events: SessionEvent[]; cursor: string; hasMore: boolean }

export type AnswersQuery = {
  // What the subscription named: a session (all its threads) or one thread.
  scope: Listener
  messages?: RequestDelivery[]
  cursor: string | null
  maxEvents?: number
  // The client wants no event older than this many ms.
  maxAgeMs?: number
  now: Date
  // A delivery number larger than every one given out so far.
  ticket: () => number
}

// The batches routed to this subscription that the agent has not read, oldest delivery first.
const forScope = (batches: Batch[], { session, thread }: Listener) =>
  batches
    .filter(
      (b) =>
        b.state === "sent" &&
        b.delivery !== undefined &&
        !b.pickedAt &&
        b.listener === session &&
        (!thread || b.thread === thread),
    )
    .sort((a, b) => delivery(a) - delivery(b))

const delivery = (b: Batch) => b.delivery ?? 0

export function readAnswers(batches: Batch[], q: AnswersQuery): AnswersRead {
  const mine = forScope(batches, q.scope)
  const from = q.cursor === null ? Number.NaN : Number(q.cursor)
  if (!Number.isSafeInteger(from) || from < 0) {
    // A new subscription starts from now, except that it still hears of the answers waiting for
    // it: the cursor sits just before the first of them.
    const first = mine.find((b) => !b.nudge)
    const cursor = first ? delivery(first) - 1 : q.ticket()
    return { events: [], cursor: String(cursor), hasMore: false }
  }
  const all = [
    ...mine.map((batch) => ({ at: delivery(batch), batch, message: undefined })),
    ...(q.messages ?? []).map((m) => ({ at: m.delivery, batch: undefined, message: m.event })),
  ].sort((a, b) => a.at - b.at)
  const fresh = all.filter((item) => item.at > from)
  const page = fresh.slice(0, q.maxEvents ?? fresh.length)
  return {
    events: [
      ...withFreshStale(
        page.flatMap((item) => item.batch ?? []),
        q,
      ),
      ...page.flatMap((item) => item.message ?? []),
    ],
    cursor: String(page.at(-1)?.at ?? from),
    hasMore: fresh.length > page.length,
  }
}

// An event older than maxAgeMs would be dropped by the client, so a thread's old batches are
// folded into one fresh "answers pending" event that names the newest and counts all their items.
function withFreshStale(all: Batch[], q: AnswersQuery): AnswersEvent[] {
  if (q.maxAgeMs === undefined) return all.map(eventOf)
  const oldest = q.now.getTime() - q.maxAgeMs
  const old = (b: Batch) => Date.parse(b.holdUntil) < oldest
  // An old nudge is dropped: it would report an idle time that is no longer true.
  const stale = all.filter((b) => !b.nudge && old(b))
  const pending = [...new Set(stale.map((b) => b.thread))].map((thread): AnswersEvent => {
    const mine = stale.filter((b) => b.thread === thread)
    const last = mine.at(-1) as Batch
    return {
      eventId: `${thread}:pending:${delivery(last)}`,
      timestamp: q.now.toISOString(),
      data: { thread, batch: last.seq, count: mine.reduce((n, b) => n + b.items, 0) },
    }
  })
  return [...pending, ...all.filter((b) => !old(b)).map(eventOf)]
}

function eventOf(b: Batch): AnswersEvent {
  const head = { eventId: `${b.thread}:${delivery(b)}`, timestamp: b.holdUntil }
  if (b.nudge) {
    const data = { thread: b.thread, batch: b.seq, count: 0, kind: "nudge" as const }
    return { ...head, data: { ...data, text: b.prompt } }
  }
  const reopened = b.responses.some((r) => r.reopened)
  return {
    ...head,
    data: {
      thread: b.thread,
      batch: b.seq,
      count: b.items,
      ...(reopened ? { text: guide("hints/wake").section("Reopened") } : {}),
    },
  }
}
