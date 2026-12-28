# A calmer desktop page (2026-12-28)

Four layouts for the desktop thread page, with both sides closing, the header on the same surface as
the content and far less around it. [Board](board.html), [prototype](app.html), sample data only.

![A, one sheet, at 2000](shots/A-2000-open.webp)

## Options

- **A, one sheet** (recommended). A grey desk with one white sheet. The sides have no surface and sit
  against the sheet. Closed, the sheet's corners keep the counts.
- **B, margins.** No surfaces. The sides are type in the margins; the right one is an outline.
- **C, floating panels.** The page is the window; the sides float over its empty margins.
- **D, one sidebar.** The open thread unfolds in the list to show its questions; closed, a rail stays.

`[` closes the list, `]` the details, and `\` both.

**Chosen:** open. The questions are at the end of the board.

## What A changes in DESIGN.md

- The desk behind the sheet is `#eeeef1`, darker than `--side` (`#f7f7f8`), and muted text on it is
  `#62656d`. The bar and header move from `--side` onto the white sheet.
- On desktop, page text is 17 px and the title 42 px.
- Rows beside a page have no orb, time or progress bar.

## Prototype

Open `app.html` from this folder; it needs `../fonts`. `d` picks the direction (`A` to `D`), `l=0` and
`r=0` close a side, and `home` is `list`, `today` or `zero`.

| Home in A | B | C | D |
| --- | --- | --- | --- |
| ![Home](shots/A-home-2000.webp) | ![B](shots/B-2000-open.webp) | ![C](shots/C-2000-open.webp) | ![D](shots/D-2000-open.webp) |
