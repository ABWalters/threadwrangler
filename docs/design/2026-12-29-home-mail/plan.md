# Plan: Mail rows on Home

1. Core: one headless row model, `mailRow`, that decides the title weight, host, summary tone, mark,
   milestone ring and spoken label. The ring's arc geometry (`ringArcs`) is shared too.
2. Web: `MailRowView` draws the model. It replaces the old Home card; the swipe and the ⋯ menu stay with
   `ShelfCard`.
3. App: `Card` draws the same model, with `MilestoneRing` for the arcs. The swipe stays with `Swipe`.
4. Verify: core tests; typecheck (root, core and iOS); biome; web and app screenshots at 393 and 834 px
   in a local harness, compared with the board.
5. Archive the board here, and update DESIGN.md and the user docs.

Out of scope: the header, the You and Agent tabs, the compose button, the desk sidebar rows and the
thread page.
