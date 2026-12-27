// What can be commented on in the sample page. All content is invented.
export type Kind = "text" | "heading" | "item" | "code" | "picture" | "question" | "block" | "words"
export type Target = { id: string; kind: Kind; words: string; picture?: boolean }

export const targets = {
  long: {
    id: "long",
    kind: "text",
    words:
      "Downloads now pick up again after a lost signal, including paused regions, low storage and double taps.",
  },
  short: { id: "short", kind: "text", words: "Both fixes are in." },
  heading: { id: "heading", kind: "heading", words: "What changed for a walker" },
  item: { id: "item", kind: "item", words: "A region can be paused and picked up on another day" },
  code: { id: "code", kind: "code", words: "const wait = Math.min(last * 2, 60_000)" },
  picture: { id: "picture", kind: "picture", words: "A paused region on the map", picture: true },
  question: { id: "question", kind: "question", words: "Merge now, or after the field test?" },
  block: { id: "block", kind: "block", words: "How a retry works" },
  words: { id: "words", kind: "words", words: "after a lost signal" },
} satisfies Record<string, Target>
export type TargetId = keyof typeof targets

// What a screen reader hears before the words.
export const kindWord: Record<Kind, string> = {
  text: "paragraph",
  heading: "heading",
  item: "list item",
  code: "code line",
  picture: "picture",
  question: "question",
  block: "whole block",
  words: "selected words",
}
