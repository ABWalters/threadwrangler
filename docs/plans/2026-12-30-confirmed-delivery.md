# Confirmed delivery

Goal: every answer ends as read, waiting for a listener, or visibly given up. Nothing is left in
an unknown state, and an answer is never marked read when nobody read it.

## Phase 1: events (one PR)

- **Only a read confirms.** A write by the agent acknowledges a sent answer only when the answer was
  read (`pickedAt`) or was not routed to a subscription. Today every agent write acknowledges
  every sent answer, read or not (`acknowledge` in `packages/rules/src/hub/hub.ts`).
- **Re-sends.** A routed answer that is still unread is given out again on the subscription's next
  check. Each re-send takes a new delivery number, because a client moves its cursor past an
  event even when it failed to handle it. The re-send runs from `answersAfter`, so hosted needs no
  extra alarm.
- **Schedule (shared with chat messages, `desk/listening.ts`).** The first try, then re-sends 5,
  15 and 60 minutes after the try before each. After the fourth try the batch waits 60 minutes
  more, then gives up. The first re-send falls due at the same 5 minutes the page calls an answer
  unread.
- **Holder.** No re-send while the holder session renewed its lease in the last 5 minutes. The
  try is not counted; it is checked again in 5 minutes.
- **Give up.** The hub records `gaveUpAt`, shows "Not read after 4 tries" with **Try again**, and
  pushes "A thread needs you" if the user asked for those pushes. Hosted has no push: the page
  shows it.
- **Try again** starts four tries again, so it is the only way a gave-up answer is sent again.
- **Messages to a chat** use the same schedule and stop after four tries.
- **No listener.** The answer waits for a subscription, as now. Losing a listener keeps the tries and any
  give-up: only Try again starts them over.

## Phase 2: direct wake (local only, stacked on phase 1)

- Wake the owning chat through `session.prompt` with `id: msg_<batch>_<session>`. OpenCode 2.6.6
  returns the original item for a repeated id, so a retry after a timeout cannot make a second
  prompt. Reuse in another session returns 409 (checked in `@opencode/protocol` 2.6.6).
- A timed-out wake is retried with the same id at the next step of the schedule. A definite
  refusal falls back to the owner session only (not the holder, as now).
- A wake that was accepted and then failed is shown on the page. It is not prompted again.
- The schedule and the stop are the same as phase 1, kept in a local timer (`nextDue`), so a
  restart resumes it.
- Not checked: whether `session.message.get` fails while a message is queued. The plan does not
  rely on it.

## Page text

- Before the first re-send: unchanged ("Sent 1 item · with the agent for 2 min").
- Unread, retry due: "Not read yet. Trying again at 14:20." with **Try again**.
- Gave up: "Not read after 4 tries." with **Try again**.

## Interfaces

- Batch: `tries`, `nextTryAt`, `gaveUpAt` (stored; the wire types are optional).
- Viewer API `SentSend`/`SentSummary`: optional `retryAt`, `gaveUp`. The MCP tools are unchanged.

## Tests

- A lost event is re-sent; reading it stops the re-sends.
- An agent write that does not read the answer does not confirm it.
- The fourth try gives up once, and Try again restarts the count.
- A recent holder lease holds the re-send without using a try.
- A restart keeps the schedule (phase 2).
- A timed-out accepted wake makes one prompt (phase 2).
