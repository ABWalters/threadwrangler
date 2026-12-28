# A closed block is Done, sent with the next send

2026-12-28

## Decision

- An updated block is marked by a bar in its margin and nothing else. There is no badge, no time,
  and no "Show changes" line; tapping the bar shows what changed.
- The user is done with a text block or a question by swiping it left (on a computer, a tick in the
  margin). Its close is a draft. The draft goes with the next send and never sends on its own.
- A close of an Ask is a skip and a close in one send. The hub refuses a close that leaves a question
  open.
- The hub applies a close or reopen when the send is no longer held, so Undo before then leaves the
  page as it was. The agent gets a `close` or `reopen` response and does not write to a closed block
  again; a write to it is refused.
- The page lists closed blocks at its end as "N done", each with Reopen. A closed block is still
  stored on the page, so a reopen brings it back.
- Only text blocks, plans and questions can be closed. Running work, a task for the user and a
  message to approve cannot.
- The Send button does not count a close, so a close alone sends nothing. The Send label names it
  when it rides with a send.
- Resolved comments take no count. The count of open comments remains.
- The domain logic lives in the shared core and hub rules. Both the local and the hosted server
  apply it, and the web and the app share one rule for what is closable and closed.

## Why

- The margin bar says a block changed, and the line of words per block made the page noisy.
- A swipe is the gesture people already use on a Home card (Snooze and Archive), so it is the same
  gesture here. A tick does the same job with a mouse.
- A close that rides with a send keeps the agent from waking for a tap. The user's own reply
  or answer is the thing that wakes it.

## Alternatives

- **One dot for both states (B).** A filled dot for updated, a ring once read, and a tap to close.
  The dot still needs a meaning, and a tap closes too easily.
- **A dot after the title, with the close in the comment card (C).** It hides the close behind a
  comment, so it is slower to find.

## Trade-off

- A close is not shared until the next send. Another device shows the block open until then, and a
  close with no send stays on this device. The reply bar names the close, so the user can see it.
- Reopening a skipped question keeps it skipped. The skip was sent, and the hub keeps the answer.
- A closed block stays in the page's record, so the page grows by the blocks the user closed until
  they are removed by the agent.
