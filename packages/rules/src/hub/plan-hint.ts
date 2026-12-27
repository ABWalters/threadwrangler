// When an agent's page write adds work of several steps (a WorkInProgress or Steps block) to a
// thread with no milestones, the reply suggests a goal and milestones. Once per thread, ever: the
// page keeps the state (plan-hint.ts is pure; the hub stores the result).
import { guide } from "@threadwrangler/guidance"

export const PLAN_HINT_TEXT = guide("hints/milestones").section("Text")

const PLAN_KINDS = new Set(["WorkInProgress", "Steps"])

// Whether a block that now has `kind` adds plan work, given the kind it had before ("" when none).
// Re-writing a block that was already plan work does not count.
export function addsPlanWork(was: string, kind: string): boolean {
  return PLAN_KINDS.has(kind) && !PLAN_KINDS.has(was)
}

// `pending` is set by a write that added plan work to a thread with no milestones; `given` is set
// when the reply carries the hint, and it never comes again.
export type PlanHint = "pending" | "given"
