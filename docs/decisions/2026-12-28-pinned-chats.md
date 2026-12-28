# Pinned chats

2026-12-28

## Decision

- The user pins a chat (an agent session), not a single thread. A chat's threads come first in
  every list where Home's order applies: Home (You and Agent), the desk list and rail, Finished
  (while unread), Next and Previous, and the To picker's Recent. The session filter lists pinned
  chats first.
- A pin does not move a thread to another group, and it does not break quiet hours.
- Snooze still hides a thread. A snoozed thread comes back in its chat's pinned half.
- Only the user pins. An agent cannot move its own threads up.
- A pin is stored on the server, per chat, so every device agrees. Each server keeps its own pins.
- A pin ends when the chat's last thread that is not archived is archived. The stored pin is then
  dropped, so a thread that comes later does not inherit it. Undoing that archive does not restore
  the pin.
- A thread whose chat changes follows the new chat's pin.

## Interface

- `POST /api/sessions/:id/pin` with `{ "pinned": boolean }`, answering 204. Refused with 409 when
  the chat has no thread that is not archived.
- Wire additions: `HomeEntry.pinned`, `SessionSummary.pinned`, `KnownSession.pinned`,
  `PageResponse.pinned`.
- Storage: one list of pinned session ids. A `pins.json` file on the local server, and a `pins`
  table on the hosted server. Both are created as needed; no migration.
- The ordering is one comparator, `homeOrder`, in `@threadwrangler/contract`, shared by both servers
  and every client.

## Why

- A chat is the unit the user thinks in, and the session filter already picks chats. Pinning
  single threads too would need a second pin row in every menu.
- A pin orders work. It does not raise an alert, so quiet hours stay as they are.
- A server-side pin keeps web, iPhone and iPad in step without a per-device setting.

## Alternatives

- Pinning single threads as well: more choices and rows, and no clear end for a pin.
- A group heading per pinned chat (board B): a row for each chat, and Home reads like folders.
- Client-side pins: devices would disagree.
