# A calmer thread header

Four layouts for the top of a thread's page in the iOS app, next to the current one. Today it stacks
the state, server, title, goal, a rule, the latest note, its author and time, and the milestones.
Content starts 400 pt down a phone 844 pt tall. All content here is invented. **A is chosen.** How its
header is set apart from the content is open; see below.

![The current header and the four layouts](shots/compare.webp)

| Layout | Content starts at | Hidden until a tap | Cost |
| --- | --- | --- | --- |
| **A, one line (recommended)** | 267 pt | Goal, milestone names, server, session | Saves the least room |
| B, title in the bar | 124 pt | Note, goal, milestone names, server, session | Long titles are cut; previous and next move to ⋯ on iPhone |
| C, ring in the bar | 212 pt | Note, goal, milestone names, server, session | A new note is easy to miss; a new mark to learn |
| D, tray at the bottom | 212 pt | Goal, milestone names, server, session | 54 pt less page at all times; a busier bottom |

**Why A:** the note is the only line up there that changes between visits. Every button stays
where it is.

In every layout:

- A finished thread says "Finished" once, in the bar, not again as a headline.
- A thread with no goal or milestones leaves no gap where they would be.
- An unnamed server shows the name the app makes from its address. The full address shows only
  once opened.

## A, with the header set apart

Five ways to break the header from the content. Content starts at 296 to 300 pt in all of them,
about 30 pt lower than in A alone.

![A as picked and the five variants](shots/a-edges.webp)

| Variant | What sets it apart | Outside today's tokens and rules |
| --- | --- | --- |
| [1. Space](shots/a-edge-1-space.webp) | A 48 pt gap | Nothing |
| **[2. Rule](shots/a-edge-2-rule.webp) (recommended)** | A full-width line in `border`; it stays under the bar once scrolled | Nothing |
| [3. Tint](shots/a-edge-3-tint.webp) | Bar and header on `side`, with the line | DESIGN.md: no page or section has a tinted fill |
| [4. Sheet](shots/a-edge-4-sheet.webp) | Content on a white sheet with 26 pt corners, over a `side` header | The same rule, and a new upward shadow |
| [5. Raised header](shots/a-edge-5-raised.webp) | White header with 26 pt lower corners and a shadow | A shadow stronger than the `shadow` token |

**Why 2:** it is a clear edge on a white page, with nothing new. Inside the opened header it drops the
other two lines, so the edge is the only one. Choose 3 for a stronger break.

## Screens

Now: ![Now](shots/now.webp)

A: ![A](shots/a.webp)

A on an iPad mini on its side: ![A on its side](shots/a-ipad-wide.webp)

B: ![B](shots/b.webp)

C: ![C](shots/c.webp)

D: ![D](shots/d.webp)

## Open the board

The pages are `*.stories.tsx` files for `@abwalters/storyboard`, with a written page (`*.doc.mdx`)
beside each. Put this folder and `../fonts` side by side in a Vite and React project that has the
package, then run `storyboard preview --stories "<folder>/**/*.stories.tsx"`.
