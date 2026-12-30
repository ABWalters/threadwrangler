# Home rows, three ways (2026-12-29)

[Board](board.html) and its image [board.png](board.png), sample data only. Home's rows were cards
with a progress bar and "updated" and "needs you" pills. The board tries three calmer rows, and today's
cards for comparison.

**Chosen: A, Mail.** Built on the web and in the app, in the change that adds this folder.

- **Today:** the current cards, with the same ten threads.
- **A, Mail (chosen).** The ring goes round the orb. One mark at the right: a number needs you, a dot
  is only updated. Bold means updated.
- **B, Plain words.** The status is one short phrase that keeps both counts. The ring is small, with its
  numbers. The orb is a 12-point dot.
- **C, One glyph.** The ring takes the orb's place, with the status inside it. A number needs you, a dot
  is only updated. Bold means updated.

![A, Mail](a-mail.png)

## What the chosen row does

- A flat row with an inset hairline under it. No card, no tint.
- The orb inside a ring with one arc for each milestone: done, current or remaining. A thread without
  milestones has no ring.
- The title is bold when the thread has changes since it was last read, or is new.
- The pin (if pinned) and the time sit on the first line. The host, when several servers show, comes
  before the summary on the second line.
- One mark on the right: a count of what needs you, or a dot when only changes wait. Nothing otherwise.
- The progress bar and the "updated" and "needs you" pills are gone from the row. The counts stay in the
  row's spoken label.
- Swipe still reveals Snooze and Archive; nothing shows at rest.
- The header, the You and Agent tabs and the compose button keep the layout on the board.

## Built

- Shared logic: `packages/core/src/mail-row.ts` (`mailRow`, `ringArcs`), tested in `test/mail-row.test.ts`.
- Web Home rows: `src/ui/components/MailRow.tsx` and `MailRow.css`, with the old row removed from
  `src/ui/Home.tsx`.
- App rows: `apps/ios/src/dashboard/Card.tsx` and `apps/ios/src/ui/MilestoneRing.tsx`. The list spaces
  rows with no gap, since each row draws its own hairline.
- Full-screen shots with invented threads, in `shots/`: `web-iphone.png` (393 × 852), `web-ipad.png`
  (834 × 1194), `native-iphone.png` (393 × 852) and `native-ipad.png` (834 × 1194).
  - Web: the real `MailRowView` and the real `Tabs` from `Home.tsx`, in a local harness. The title is
    plain text, and the compose button is a dark circle. The web keeps its tabs at the top, as before.
  - App: the real `Card`, `HomeTitle` and `BottomBar` under react-native-web, with the app's own font
    files. The server state, the icons and the system bell and menu are stand-ins. The app's orb is
    still its flat style; this change does not touch it.
  - The iPad shots use the phone layout at iPad width. The app's real iPad layout (`Wide.tsx`) is
    not in the harness.
  - Neither runs against a live server.

## Decisions left open

- The host shows only while several servers show, as the server name already does. The board shows a
  host on every row; a single-server host would need a new field on the thread.
- A blocked thread's status word goes before its summary, since the row no longer has a pill for it.
