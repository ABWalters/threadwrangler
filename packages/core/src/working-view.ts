// The page while its agent works (DESIGN.md, Work in progress). The work list and anything that
// needs the user stay in view; the rest of the page folds under one "Show the page" row.
import { type BlockView, isWorking, type Stopped } from "@threadwrangler/contract"
import { foldSegments } from "./sent-lines.ts"

export type Segment = { fold: boolean; blocks: BlockView[] }

// The page's runs, in the order they show. While work runs, the blocks that stay in view come first,
// in page order, and everything else is one folded run after them. Otherwise the runs follow the
// fold rule of foldSegments.
export function workSegments(
  blocks: BlockView[],
  keep: (block: BlockView) => boolean,
  running: boolean,
): Segment[] {
  if (!running) return foldSegments(blocks, keep)
  const visible = blocks.filter(keep)
  const rest = blocks.filter((block) => !keep(block))
  return [
    { fold: false, blocks: visible },
    { fold: true, blocks: rest },
  ].filter((segment) => segment.blocks.length > 0)
}

// A run of neighbouring WorkInProgress blocks, drawn as one work card.
export type WorkRun = { run: BlockView[] }

// A page's blocks as they draw. Each run of neighbouring WorkInProgress blocks is one WorkRun; every
// other block is itself, so a view that keeps its blocks keeps their place in the DOM too.
export function workCards(blocks: BlockView[]): (BlockView | WorkRun)[] {
  const items: (BlockView | WorkRun)[] = []
  for (const block of blocks) {
    const last = items.at(-1)
    if (!block.work) items.push(block)
    else if (last && isRun(last)) last.run.push(block)
    else items.push({ run: [block] })
  }
  return items
}

export const isRun = (item: BlockView | WorkRun): item is WorkRun => "run" in item

// Whether a page's agent is running work on it now, for the fold and the work card.
export function pageWorking(view: { blocks: BlockView[]; stopped: Stopped | null }): boolean {
  return isWorking(
    view.blocks.map((block) => block.kind),
    view.stopped,
  )
}
