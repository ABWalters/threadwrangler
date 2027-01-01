# An answer is confirmed by a read, and gives up after four tries

2026-12-30

## Decision

- A write by the agent confirms a reply that was handed to a subscription only once the agent has read
  it. Other writes do not confirm it.
- A reply that is not read is given out again on the subscription's next check, after 5, 15 and 60
  minutes. The fourth try waits 60 minutes, then the reply gives up. Chat messages follow the same
  schedule.
- A holder that renewed its lease in the last 5 minutes holds the re-send, and that does not count as a
  try.
- Give-up pushes "A thread needs you" when pushes for it are on, unless it is quiet time. The page
  shows it in every mode. Hosted has no push.
- Try again starts the tries over.

## Direct wake

- A wake that fails for a reason other than a missing chat may have been taken. It is retried in the same
  chat, with a key the server takes only once, on the same schedule. After four tries it gives up.
- A missing chat is a refusal: the reply goes to the next chat (the owner), as before.
- The schedule is kept in the batch and in the hub's next-due time, so a restart keeps it.

## Why

- A write alone does not show the agent read the reply. The old rule marked every sent reply as
  answered at the first write, so a reply the agent never saw looked handled.
- The old chat-message schedule repeated hourly without end. Four tries is enough to reach a listener
  that is away for a while, and a bounded count stops the hub sending forever.

## Alternatives

- **Retry on a timer on the hosted server too.** Rejected for now: the subscription check already runs
  on both servers, so no alarm is needed.
- **Keep the 1, 5, 15 minute schedule.** Rejected: the owner chose 5, 15 and 60 minutes.

## Trade-off

- A reply is given out again only while a subscription is open. With no subscription it waits, and the
  tries it already had are kept, so a listener that comes and goes does not reset the limit.
- The iOS app shows the old "Not read yet." text until it reads the new fields.
