// A page write whose block is plain prose that starts "Working on" still saves, but its reply says
// to write it as a WorkInProgress block instead: plain text is never listed as work. Pure; the MCP
// server appends the text to that one reply.
import { guide } from "@threadwrangler/guidance"

export const WORK_PROSE_TEXT = guide("hints/work-prose").section("Text")

// `kind` is what the page calls the block ("markdown" for plain prose).
export function isWorkProse(kind: string, mdx: string): boolean {
  return kind === "markdown" && /^\s*Working on\b/.test(mdx)
}
