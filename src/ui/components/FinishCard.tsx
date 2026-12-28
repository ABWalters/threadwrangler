// The Finished block at the top of a finished page (design B1, docs/design/2026-12-28-finished): a
// ring with a tick, "Finished." with a green hand-drawn underline, how long the work took, the
// result, and a last row that opens the page's blocks. The tick draws in once; the underline draws
// once per finish in this tab (takeFinishStamp). Reduced motion shows both whole.
import { takeFinishStamp } from "@threadwrangler/core"
import { Check } from "lucide-solid"
import { createSignal, Show } from "solid-js"
import { Icon } from "./ui.tsx"

export function FinishCard(props: {
  // Names this finish, so its underline draws once: the thread and when it finished.
  stampKey: string
  took: string | null
  result: string | null
  // The blocks under the card, and whether they are open.
  count: number
  open: boolean
  onToggle: () => void
}) {
  const [play] = createSignal(takeFinishStamp(props.stampKey))
  return (
    <section data-finished-card class="rounded-lg border border-border p-5">
      <div class="flex items-center gap-3">
        <span class="flex size-9 shrink-0 items-center justify-center rounded-full border border-border">
          <Check
            class="check-draw size-4.5 text-tone-done-bar"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </span>
        <h3 class="font-serif text-heading font-medium text-foreground">
          <span class="relative inline-block">
            Finished.
            <svg
              class={`finish-stamp ${play() ? "play" : ""}`}
              viewBox="0 0 84 10"
              aria-hidden="true"
            >
              <path d="M2 6c16-3 36-4 55-2 8 .8 15 1.4 23 0" />
            </svg>
          </span>{" "}
          <Show when={props.took}>
            <span class="text-muted-foreground">Took {props.took}.</span>
          </Show>
        </h3>
      </div>
      <Show when={props.result}>
        <p class="mt-3 break-words text-body text-foreground">{props.result}</p>
      </Show>
      <button
        type="button"
        aria-expanded={props.open}
        onClick={props.onToggle}
        class="mt-4 -mb-1 flex min-h-11 w-full items-center justify-between gap-2 border-t border-border pt-3 text-small text-foreground"
      >
        {props.open
          ? "Hide the page"
          : `Show the page · ${props.count} ${props.count === 1 ? "block" : "blocks"}`}
        <Icon name="down" class={`size-3.5 ${props.open ? "rotate-180" : ""}`} />
      </button>
    </section>
  )
}
