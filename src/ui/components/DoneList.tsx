// The blocks the user is done with, listed at the end of the page with a way back for each. A
// reopen is a draft too: it goes with the next send.
import type { BlockView } from "@threadwrangler/contract"
import { blockLead } from "@threadwrangler/core"
import { createSignal, For, Show } from "solid-js"
import { Icon } from "./ui.tsx"

export function DoneList(props: { blocks: BlockView[]; onReopen: (block: BlockView) => void }) {
  const [open, setOpen] = createSignal(true)
  return (
    <section aria-label="Done blocks" class="border-t border-border text-small">
      <button
        type="button"
        aria-expanded={open()}
        onClick={() => setOpen(!open())}
        class="flex min-h-11 w-full items-center gap-2 text-muted-foreground"
      >
        <Icon name="check" class="size-3.5" />
        <span class="font-semibold text-foreground">{props.blocks.length} done</span>
        <Icon name={open() ? "down" : "chev"} class="ml-auto size-3.5" />
      </button>
      <Show when={open()}>
        <ul>
          <For each={props.blocks}>
            {(block) => (
              <li class="flex min-h-11 items-center gap-3 border-t border-border">
                <span class="min-w-0 flex-1 truncate text-muted-foreground">
                  {blockLead(block.tree) || "Block"}
                </span>
                <button
                  type="button"
                  class="shrink-0 font-semibold text-foreground"
                  onClick={() => props.onReopen(block)}
                >
                  Reopen
                </button>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </section>
  )
}
