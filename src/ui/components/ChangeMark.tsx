// A changed block's mark is a bar in the margin, and nothing else: no badge and no line of its own.
// Pressing the bar shows what changed, with "Mark unread" once it has been read. A new block has no
// text to compare, so its bar does nothing.
import { Show } from "solid-js"
import type { Mark } from "../changes.ts"
import "../changes.css"
import { clock } from "./Updates.tsx"

export function ChangeMark(props: {
  mark: Mark
  diffOpen: boolean
  onDiff: () => void
  onUnread: () => void
}) {
  const word = () => (props.mark.kind === "new" ? "New" : "Updated")
  const diffable = () => props.mark.kind === "updated" && !!props.mark.before
  return (
    <>
      <Show
        when={diffable()}
        fallback={
          <span
            aria-hidden="true"
            class="change-bar"
            classList={{ "change-read": props.mark.read }}
          />
        }
      >
        <button
          type="button"
          class="change-bar margin-mark"
          classList={{ "change-read": props.mark.read }}
          aria-label={`${word()} block: ${props.diffOpen ? "hide" : "show"} what changed`}
          aria-expanded={props.diffOpen}
          onClick={props.onDiff}
        />
      </Show>
      <Show when={props.diffOpen && props.mark.read}>
        <div class="change-line">
          <button type="button" class="change-link" onClick={props.onUnread}>
            Mark unread
          </button>
        </div>
      </Show>
    </>
  )
}

export function ComparedWith(props: { since?: string }) {
  const day = (at: string) =>
    new Date(at).toLocaleDateString([], { day: "numeric", month: "short" })
  return (
    <Show when={props.since}>
      {(since) => (
        <p class="mt-2 text-caption text-muted-foreground">
          Compared with what you last read, {day(since())}, {clock(since())}
        </p>
      )}
    </Show>
  )
}
