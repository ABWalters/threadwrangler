// The event that opens the fold, and the page's memory of its own sends (the stamps: core's stamp.ts).

// Event name for "show this block": the navigator dispatches it before it scrolls to a block, so a
// block under a closed fold opens the fold first. The page listens for it.
export const REVEAL = "threadwrangler:reveal"
