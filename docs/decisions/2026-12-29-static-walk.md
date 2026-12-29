# A static walk through threads

2026-12-29

## Decision

- Home and the sidebar stay live: new threads go to the top, and no re-sort waits behind a button.
- Moving between threads (Previous, Next, Shift+N, the composer's Next, send-and-next, done and
  snooze-and-next, the arrow keys) follows one walk. A thread opened from Home takes a snapshot of
  Home's visible order, pins included. The walk keeps that order while the user steps through it.
- New threads join at the end of the walk. Nothing in the walk moves when a thread's activity moves
  it up Home.
- Next goes to the next thread that needs the user, and skips answered, finished, snoozed and
  archived threads. It stops at the end of the walk; it does not wrap. Previous may revisit any
  thread in the walk.
- Going back to Home, changing the session filter, or changing a pin takes a fresh snapshot. A thread
  opened from outside the walk starts Next at the top of the walk.
- Done, Snooze and Archive on a page open the walk's next thread, not Home, when there is one.
  This covers the composer, the ⋯ menu and the page controls on iPhone, iPad and the web.

## Interface

- `createWalk(storage?)` in `@threadwrangler/core` (`packages/core/src/walk.ts`), with
  `neighbours(current, entries)` and `reset()`. The walk is kept in storage, so a page load keeps it.
- `nextThread(entries, key)` takes the key the walk chose. `nextInQueue(walk, state, current)` takes
  the walk as its first argument.
- No wire or stored-data changes. The walk is client state only.

## Why

- A walk over a live order moves a thread out from under the user while they read or answer it.
  A snapshot taken when the user opens a thread from Home keeps the order they chose to walk.
- No wrap matches the thread page's buttons, which are disabled at the ends.
