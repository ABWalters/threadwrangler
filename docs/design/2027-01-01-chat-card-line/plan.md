# Plan: one-line chat card

1. Build the board with three slimmer directions and pick one (done: A, Line).
2. Rewrite `packages/mcp/src/card.html` as the one-line view. Keep the host protocol unchanged:
   the same `_meta` payload, the same `size-changed` reporting, and the same open-link handshake.
3. Update the view tests in `test/chat-card.test.ts` to the new elements. Server tests stay as they are.
4. Render the view in a browser with a fake host: each state, narrow widths, dark mode, 82% zoom,
   the keyboard path and the address fallback. Save the shots.
5. Update `DESIGN.md` (chat card) and the README's chat-card entry to the new look.
