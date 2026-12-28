// A closed line under the list, with its count: "With agent 3", "Finished 7". It opens in place to
// its rows.
import { comingBack, type HomeSnapshot } from "@threadwrangler/core"
import { createSignal, For, type JSX, Show } from "solid-js"
import { Icon } from "../components/ui.tsx"

export function DeskFold(props: { label: string; count: number; children: JSX.Element }) {
  const [open, setOpen] = createSignal(false)
  return (
    <div class="desk-fold">
      <button
        type="button"
        class="desk-fold-line"
        aria-expanded={open()}
        onClick={() => setOpen(!open())}
      >
        {props.label}
        <span>{props.count}</span>
        <Icon name="chev" class={`size-3.5 ${open() ? "rotate-90" : ""}`} />
      </button>
      <Show when={open()}>
        <div class="desk-fold-rows">{props.children}</div>
      </Show>
    </div>
  )
}

// Snoozed threads with a time, as a closed line: the time first, then the title.
export function ComingBack(props: { state: HomeSnapshot }) {
  return (
    <Show when={props.state.snoozed.length > 0}>
      <DeskFold label="Coming back" count={props.state.snoozed.length}>
        <For each={comingBack(props.state)}>
          {(back) => (
            <a href={`/thread/${encodeURIComponent(back.id)}`} class="desk-item">
              <span class="w-24 shrink-0 text-small text-muted-foreground">{back.when}</span>
              <span class="min-w-0 flex-1">{back.title}</span>
            </a>
          )}
        </For>
      </DeskFold>
    </Show>
  )
}
