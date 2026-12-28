# Callouts, five ways (2026-12-28)

A callout has 12 px round corners and one 4 px border on the left. On a rounded box a one-sided
border bends into a crescent at each end, which looks strange. [Board](board.html), invented sample
data only.

![Today and the five options](shots/compare.webp)

## Options

- **A, soft box** (recommended). No bar: the tint is the shape, and the icon takes the tone's colour.
- **B, fine outline.** White inside, an even hairline in the tone, the icon in its own column.
- **C, square bar.** The bar stays at 3 px and the corners go square.
- **D, bar inside.** A straight bar inside a rounded tinted box, close to what the app draws.
- **E, open text.** No box: a hanging icon, and the label starts the first sentence.

| | On a page | Every tone, short and long |
| --- | --- | --- |
| A | ![A on a page](shots/A-page.webp) | ![A, tones](shots/A-tones.webp) |
| B | ![B on a page](shots/B-page.webp) | ![B, tones](shots/B-tones.webp) |
| C | ![C on a page](shots/C-page.webp) | ![C, tones](shots/C-tones.webp) |
| D | ![D on a page](shots/D-page.webp) | ![D, tones](shots/D-tones.webp) |
| E | ![E on a page](shots/E-page.webp) | ![E, tones](shots/E-tones.webp) |
| Today | ![Today on a page](shots/today-page.webp) | ![Today, tones](shots/today-tones.webp) |

## Why A

- It removes the odd part and adds nothing. The box keeps the 12 px radius the page already uses.
- An updated block has a cobalt bar at its left. A callout with its own bar then shows two.

![Each option beside a change mark](shots/change-mark.webp)

## In every option

- The five tones stay: Note, Tip, Important, Warning and Caution, each with its icon and word.
- A coloured icon needs a darker colour than today's bar for Note, Tip and Warning. The ones drawn
  here are at least 4.29:1 on the tint and 4.77:1 on white.
- The app draws a 4 pt straight bar inside an 8 pt rounded tinted box, with a title and no icon
  (`apps/ios/src/page/Prose.tsx`). The chosen option can go in both.
- DESIGN.md, "Markdown", describes a 4px left bar, so A, B, C and E need that rule changed.
- Dark colours for the side panel are not drawn.

**Chosen:** D, bar inside. It is built on the web and in the iOS app, as [DESIGN.md](../../../DESIGN.md#markdown)
describes. The iOS app draws the same box and uses SF Symbols for the tone icons.
