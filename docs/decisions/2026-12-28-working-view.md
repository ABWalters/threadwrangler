# While the agent works: a work card, and the page folds under one row

2026-12-28

## Decision

- Running work is a list in a thin card, with the same border as the page's other cards. Its rows
  are the existing WorkInProgress rows: spinner, title, one line and time. Nothing else is added to
  it: no progress line, no orb and no timeline.
- While work runs, the work card and every question or action stay in view. The rest of the page
  folds under one quiet row, "Show the page". The row is plain text with no pill and no count.
- A thread with work running shows a small spinner after its title in the Agent list. A thread that
  waits on the user shows none, even with work running.
- A WorkInProgress that may have stopped keeps its warning and stays under Agent. The page does not
  fold for it, because the work is not running.
- A block of plain prose that starts "Working on" saves as usual. Its write reply tells the agent to
  write it as a WorkInProgress block, so the page lists it as work.
- The rules live in shared code: `isWorking` in the contract, the fold and card grouping in
  `packages/core`, the reply hint in `packages/rules`, and the hint's text in the guidance Markdown.
  The local and the hosted server both get them, and so do the web and the iOS app.
- The turn rule is unchanged. A question stays under You, and the thread moves to Agent when no
  question is open. One case is not settled by this record: a question the user saw and left open
  when they sent a reply. It keeps the current rule (it counts only if the agent writes after the
  send) until someone decides otherwise.

## Why

- The list the agent already writes is the clearest picture of running work, so a card around it
  is enough. A louder design (a progress line, an orb, a timeline) was rejected as too loud.
- Folding the page while work runs keeps the work and the questions in view, and the page one tap
  away. Keeping questions out of the fold means a waiting question is never hidden behind it.
- A spinner in the Agent list shows which threads are busy without opening them. It stays off for
  threads that wait on the user, so that the You list stays the one place that asks for something.
- Prose that starts "Working on" looked like work to an agent but was never listed as work. The
  reply corrects it on the write, rather than after the user has seen a plain note.

## Replaces

- DESIGN.md said running work is "a plain list between rules, never a card". That rule is replaced by
  the thin card above. Everything else in that section (the spinner, Nudge, "Hand to a session") stays.
