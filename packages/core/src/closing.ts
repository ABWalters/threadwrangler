// Closing a block (Done): which blocks the user may close, what a close drafts, and whether a block
// is closed as the page shows it. Pure, so the web, the app and the tests share one rule.
import { type BlockView, fingerprintOf } from "@threadwrangler/contract"
import type { AnswerDraft } from "./draft-shapes.ts"

export type CloseChange = "close" | "reopen"

// A block the user may close: text, plans and pictures, answered or unanswered Asks. Not running
// work, and not an action or a message, which the user finishes or decides on the page.
export function closable(block: BlockView): boolean {
  if (block.work) return false
  return (
    block.interactive === null ||
    block.interactive.type === "ask" ||
    block.interactive.type === "asks"
  )
}

// Closed as the page shows it: a draft says so first; otherwise the hub's record.
export function isClosed(block: BlockView, draft: CloseChange | undefined): boolean {
  if (draft) return draft === "close"
  return block.closed !== undefined
}

// The questions a close leaves unanswered, each as a skip: an Ask, or each open question of a group.
// Empty for a block that is not an Ask, or one already answered in full.
export function openQuestions(
  block: BlockView,
  drafted: (question: string | undefined) => AnswerDraft | undefined,
): { question?: string; fingerprint: string }[] {
  const type = block.interactive?.type
  if (type === "ask") {
    if (block.answered || drafted(undefined)) return []
    const fingerprint = fingerprintOf(block)
    return fingerprint ? [{ fingerprint }] : []
  }
  if (type === "asks") {
    return (block.questions ?? []).flatMap((q) =>
      q.answered || drafted(q.id) ? [] : [{ question: q.id, fingerprint: q.fingerprint }],
    )
  }
  return []
}
