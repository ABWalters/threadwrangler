# Chat card, one line

The chat card is the view that OpenCode and Claude show in a chat when a thread needs the user or
has finished. This board compares three slimmer directions to the orbit card. [Board](board.html),
sample data only. The shots show the built view in a headless browser.

## Options

- **A, Line (chosen):** one line of chat text. No box and no orb: a mark and a word for the state,
  what it is about, the thread title, then "Open". It reads as part of the reply. In OpenCode it is
  about 29 px tall; the orbit card is about 116 px.
- **B, Strip** and **C, Note:** the other two directions, kept on the board for reference.

The board also draws an "Updated" state (a hollow mark, for a thread that changed since you last
looked). The user declined it, so it is not built. The built card shows only "Needs you" (with the
count when there is more than one) and "Finished".

The board's "now-ok" and "now-clipped" images show why the card must stay short: when OpenCode
misses its zoom step, the frame is wider and cut off at the bottom, so the first line must hold the
state and the question.

## Chosen direction

A, Line, built as `packages/mcp/src/card.html`:

- A state mark and word, then the first open question or task (or the finish summary), then the
  thread title, then "Open".
- Plain inline text, so long questions wrap like a reply. There is no clamp; a long question takes
  more lines.
- "Open" is a button, so the keyboard reaches it. A click anywhere on the line opens the page too,
  unless the reader is selecting text.
- If the host refuses to open the page, the address appears under the line so it can be copied.
- Light and dark follow the host's theme. Its typefaces travel inside the document.

## Verification

- A headless Chromium rendered the built view inside a fake MCP Apps host, at widths from 260 to
  1100 px, in light and dark, and at OpenCode's 82% zoom (emulated with CSS zoom). Reported heights
  were 27 to 28 px for one line at full width, and grew with the text.
- Keyboard: focusing "Open" and pressing Enter or Space each opened the page once through the host.
- The address fallback showed the URL when the host refused the open.
- Screenshots are in [shots/](shots/): `01` to `09`, named by state and width.
- Not verified: the real OpenCode and Claude hosts, and the card clipped by a host's 640 px frame.
