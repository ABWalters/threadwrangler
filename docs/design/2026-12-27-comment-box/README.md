# A smaller comment box

Four compact comment boxes for the iOS app, next to the current one. Today the box says "Comment on
this paragraph", has a large close cross, an arrow and a large Add button, and is 109 pt tall before
you type. All content here is invented. **A is chosen: it is built in the app and the web viewer.**

![The current box and the four concepts, empty and typing](shots/compare.webp)

| Concept | Height, one line | Says what it is on | Closes with | Cost |
| --- | --- | --- | --- | --- |
| Now | 109 pt | "Comment on this paragraph" | Large cross | |
| **A, quote line (recommended)** | 76 pt | Its words, on a small line in the card | Small cross | Repeats words you can often see |
| B, tab | 90 pt | Its words, on a tab above the row | Small cross on the tab | Two floating shapes |
| C, placeholder | 52 pt | Its words, until you type; then the highlight | A tap on the page, or a swipe down | No visible close; needs a kept draft |
| D, in the page | 52 pt, and the field in the page | Its place, under the target | Cancel | The page moves as you type; the most to build |

**Why A:** it always says what the comment is on, also after scrolling away or while recording, and
it is still one shape. The buttons in the writing row keep their order.

In every concept:

- The target is shown by its own words, cut to one line: a paragraph, heading, list item, line of
  code, picture (with a thumbnail), question or whole block. Only selected words get
  quote marks, except in C, where the placeholder quotes every target.
- A tap on those words scrolls the page to the target and flashes it. C and D show them as a button
  only once the target is out of sight.
- Every button can be touched in at least 44 by 44 pt; the cross only looks small. The way-back
  button in C and D is 32 pt tall with 6 pt more to touch above and below.
- Add is 34 pt tall to look at, and shows only when there is something to add. It stays the word
  "Add", not an arrow, because the comment waits on the page until Send.
- Editing shows a pencil, "Edit" and the target's words, and the button says "Save".
- Voice works as it does now: the mic sits beside Add; a recording can be discarded, stopped to read
  the words, or added at once, and then waits on the page. Pictures are 48 pt instead of 64 pt.

To build A: the app already knows the opening words of each piece, but leaves them out of the box
unless words were selected. The box would also need the kind of the target.
The cross and the quote can be touched up to 16 pt above the card, so their parent view must be tall
enough to receive that touch.

The screens are a web sketch with a drawn keyboard. The swipe in C is described, not built.

## Screens

| Concept | iPhone | Every kind of target | iPad mini |
| --- | --- | --- | --- |
| Now | [states](shots/now.webp) | [targets](shots/targets.webp) | [mini](shots/mini.webp) |
| A | [states](shots/a.webp) | same | same |
| B | [states](shots/b.webp) | same | same |
| C | [states](shots/c.webp) | same | same |
| D | [states](shots/d.webp) | same | same |

## Built

The web viewer, built with `pnpm build` and run on invented content, shows the chosen box. The iPhone
app is built and type-checked, not screenshot (no simulator here).

| State | Web viewer |
| --- | --- |
| Empty | ![Empty](shots/built-web-empty.png) |
| Typing, with Add | ![Typing](shots/built-web-typing.png) |

## Open the board

The pages are `*.stories.tsx` files for `@abwalters/storyboard`, with a written page (`*.doc.mdx`)
beside each. Put this folder and `../fonts` side by side in a Vite and React project that has the
package, then run `storyboard preview --stories "<folder>/**/*.stories.tsx"`.
