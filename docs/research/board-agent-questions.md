# Board: how it delivers agent questions

Checked: 2026-12-30 · Status: concluded · Scope: brijr/board at 09a454c (MIT), local copy read; upstream after that commit not compared

Reference: https://github.com/brijr/board (MIT, "The agent server for your own network").

## Question

Which ideas from Board should Threadwrangler borrow for asking the user and getting answers back?

## Current answer

Borrow confirmed answer delivery and the question rules. Do not borrow past-answer search or question expiry.

## Evidence and method

Read the local copy at 09a454c, its README sections on questions and the iPhone app (`README.md`, around lines 210 to 212). Board does not document a delivery store or question-expiry policy in the README.

- A question's choices are buttons in the phone notification, next to **Reply…** for typed or dictated text.
- An answer that cannot be sent is marked **Not sent yet**. It waits on the phone for up to 12 hours and then goes out by itself.
- When the user answers somewhere else, the notification is removed once Apple passes that on.
- A home-screen widget shows the question that has waited longest. A tap sends that answer. Questions that need more than one tap are answered in Board.
- A photo or text sent to an agent gets the same 12-hour wait when Board cannot be reached.

Not checked: the upstream history after 09a454c. The fetch was declined, so changes since that commit are unknown. Board's server code was not read beyond the README.

## Interpretation

- Confirmed delivery (an answer is marked sent only after the server has it, and an unsent answer waits and retries) is worth borrowing. Another agent is building it; this note does not change that work.
- Question rules (each choice states its outcome; risky approvals get their own question; silence is never a yes) match what Threadwrangler's guidance needs. Written into `packages/guidance/text/help/asking.md`.
- Past-answer search: dropped. Threadwrangler's threads already hold the answers on the page, so a separate search adds little.
- Question expiry: dropped. A question stays open until the user answers, skips or the thread is closed. Automatic expiry could let a stale choice act for the user.

## Limits and open questions

- Only the README was read. Board's server, its answer queue and its retry rules may differ from what the README says.
- Upstream changes after 09a454c are not reviewed. Repeat the comparison before relying on this note for a design decision.

## Related

- `packages/guidance/text/help/asking.md` (question rules)
