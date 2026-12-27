// What the comment box says it is on: one line of the target's own words, in every kind of target.
import { expect, test } from "bun:test"
import { blockLead, boxLine, boxTarget } from "@threadwrangler/core"

const item = { word: "list item", icon: "item" as const, lead: "A region can be paused" }

test("a comment on a piece names its kind and the piece's opening words, unquoted", () => {
  expect(boxTarget({}, item)).toEqual({
    kind: "list item",
    icon: "item",
    quote: "A region can be paused",
  })
  expect(boxLine({ action: "Add", ...boxTarget({}, item) })).toBe("A region can be paused")
})

test("a comment on the whole block names its first words", () => {
  expect(boxTarget({}, null, "How a retry works")).toEqual({
    kind: "whole block",
    icon: "block",
    quote: "How a retry works",
  })
})

test("chosen words are the quote, and are the only words in quote marks", () => {
  const target = boxTarget({ quote: "after a lost signal" }, item)
  expect(target).toEqual({ kind: "selected words", icon: "words", quote: "after a lost signal" })
  expect(boxLine({ action: "Add", ...target })).toBe("“after a lost signal”")
})

test("a whole piece's words are not repeated as chosen words", () => {
  expect(boxTarget({ quote: item.lead }, item)).toEqual({
    kind: "list item",
    icon: "item",
    quote: item.lead,
  })
})

test("a reply names no target, so its line says Reply", () => {
  const target = boxTarget({ replyTo: "c1" }, item)
  expect(target).toEqual({ kind: "reply" })
  expect(boxLine({ action: "Add reply", ...target })).toBe("Reply")
})

test("an edit puts Edit before the words, and the action is Save", () => {
  expect(boxLine({ action: "Save", ...boxTarget({}, item) })).toBe("Edit · A region can be paused")
})

test("a block of one paragraph names its opening words, though it has no pieces of its own", () => {
  const tree = {
    type: "root",
    children: [
      { type: "paragraph", children: [{ type: "text", value: "Only one paragraph here." }] },
    ],
  }
  expect(blockLead(tree as never)).toBe("Only one paragraph here.")
  expect(boxLine({ action: "Add", ...boxTarget({}, null, blockLead(tree as never)) })).toBe(
    "Only one paragraph here.",
  )
})
