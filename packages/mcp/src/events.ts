// The MCP Events (SEP-3415, experimental in the SDK). `answers`: an agent subscribes once, for
// its session, and is told with ids only that a batch of the user's answers is ready; it then
// reads them with get_responses. A client that has no session id subscribes to one thread. A
// session subscription that gives its chat's name is also sent the user's new messages
// (@threadwrangler/rules desk/listening.ts).
// The SDK asks `check` for events after a cursor. Which subscription hears of a batch is the
// hub's routing (chooseListener); the hub keeps the list of live subscriptions, fed by the hooks.
import { EventsError, EventsExtension } from "@modelcontextprotocol/server/ext/events"
import { guide } from "@threadwrangler/guidance"
import { type AnswersRead, HubError, type Listener, type LogFact } from "@threadwrangler/rules"
import { z } from "zod"

// What the event layer needs from a hub. The local hub and the hosted service both fit it.
export type AnswersSource = {
  get(thread: string): unknown
  answersAfter(
    scope: Listener,
    cursor: string | null,
    opts: { maxEvents?: number; maxAgeMs?: number },
  ): Promise<AnswersRead>
  listen(id: string, scope: Listener): Promise<void>
  unlisten(id: string): Promise<void>
  listenerIds(scope: Listener): string[]
  desk: { heard(session: string, name: string): void }
  note(fact: LogFact, cause?: unknown): void
}

export const ANSWERS = "answers"

// What a subscription names: the session when it gave one, else the thread.
function scopeOf(args: { thread?: string; session?: string }): Listener {
  if (args.session) return { thread: "", session: args.session }
  if (args.thread) return { thread: args.thread, session: "" }
  throw new EventsError("forbidden", "pass session (your session id) or thread")
}

// How often a push stream asks for new events, and how often a poll client is told to come back.
export type Timing = { checkMs: number; pollMs: number }
const DEFAULT_TIMING: Timing = { checkMs: 1000, pollMs: 3000 }

// The event's fields, described in packages/guidance/text/hints/answers-event.md.
const schema = guide("hints/answers-event")
const field = (section: string, name: string) => schema.item(section, name)

const Arguments = z.object({
  session: z.string().optional().describe(field("Arguments", "session")),
  thread: z.string().optional().describe(field("Arguments", "thread")),
  name: z.string().optional().describe(field("Arguments", "name")),
})

const Payload = z.object({
  thread: z.string().optional().describe(field("Payload", "thread")),
  batch: z.number().int().optional().describe(field("Payload", "batch")),
  count: z.number().int().optional().describe(field("Payload", "count")),
  kind: z.enum(["nudge", "request"]).optional().describe(field("Payload", "kind")),
  request: z.string().optional().describe(field("Payload", "request")),
  text: z.string().optional().describe(field("Payload", "text")),
})

export function createEvents(
  hub: AnswersSource,
  timing: Timing = DEFAULT_TIMING,
  // A hosted hub names the signed-in subscriber; the local one has no sign-in.
  getPrincipal?: NonNullable<ConstructorParameters<typeof EventsExtension>[0]>["getPrincipal"],
): EventsExtension {
  const events = new EventsExtension({
    getPrincipal,
    checkIntervalMs: timing.checkMs,
    defaultNextPollMs: timing.pollMs,
    onerror: (error) => hub.note({ event: "events_error" }, error),
  })
  events.registerEvent(ANSWERS, {
    description:
      'A batch of the user\'s answers on a thread is ready: read the answers with get_responses. Or, with kind "nudge", the user asks where an idle thread stands: follow its text. With kind "request", a new message from the user: follow its text.',
    inputSchema: Arguments,
    payloadSchema: Payload,
    check: async (ctx, args, cursor) => {
      const scope = scopeOf(args)
      // A hub may drop a listener that went quiet. The SDK still holds the subscription and does
      // not call onSubscribe again, so asking again puts the listener back.
      if (!hub.listenerIds(scope).includes(ctx.subscriptionId)) {
        await asEventsError(hub, scope.thread, () => hub.listen(ctx.subscriptionId, scope))
      }
      if (args.session && args.name) hub.desk.heard(args.session, args.name)
      const read = await asEventsError(hub, scope.thread, () =>
        hub.answersAfter(scope, cursor, { maxEvents: ctx.maxEvents, maxAgeMs: ctx.maxAgeMs }),
      )
      return { ...read, nextPollMs: timing.pollMs }
    },
    onSubscribe: async (ctx, args) => {
      const scope = scopeOf(args)
      await asEventsError(hub, scope.thread, async () => {
        if (scope.thread) hub.get(scope.thread)
        await hub.listen(ctx.subscriptionId, scope)
        if (args.session && args.name) hub.desk.heard(args.session, args.name)
      })
    },
    onUnsubscribe: (ctx) => hub.unlisten(ctx.subscriptionId),
  })

  return events
}

// A hub error becomes the events error a subscriber can act on.
async function asEventsError<T>(
  hub: AnswersSource,
  thread: string,
  run: () => Promise<T>,
): Promise<T> {
  try {
    return await run()
  } catch (error) {
    const status = error instanceof HubError ? error.status : undefined
    hub.note({ event: "events_error", thread, status }, error)
    if (error instanceof HubError) {
      throw new EventsError(error.status === 404 ? "notFound" : "forbidden", error.message)
    }
    throw error
  }
}
