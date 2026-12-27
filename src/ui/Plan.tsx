// A thread's milestones as the web draws them: the strip on a Home card, and the list on a page.
// What they say comes from the core (plan.ts).
import { type PlanMark, type PlanView, planLines } from "@threadwrangler/core"
import { createSignal, For, Match, Show, Switch } from "solid-js"
import { Icon } from "./components/ui.tsx"

const SEG: Record<PlanMark, string> = {
  reached: "h-1 bg-tone-done-bar",
  now: "h-2 bg-foreground",
  quiet: "h-2 border border-muted-foreground bg-card",
  you: "h-2 bg-agent",
  ahead: "h-1 bg-border-strong",
}

// The header's line: short fixed pieces (14 px each), not a bar across the row.
const SHORT: Record<PlanMark, string> = {
  reached: "h-1 bg-tone-done-bar",
  now: "h-1.5 bg-foreground",
  quiet: "h-1.5 border border-muted-foreground bg-card",
  you: "h-1.5 bg-agent",
  ahead: "h-1 bg-border-strong",
}

export const Segments = (props: { plan: PlanView; short?: boolean }) => (
  <span
    role="img"
    aria-label={props.plan.label}
    class={`flex items-center gap-0.5 ${props.short ? "flex-none" : "min-w-0 flex-1"}`}
  >
    <For each={props.plan.marks}>
      {(mark) =>
        props.short ? (
          <i data-mark={mark} class={`w-3.5 flex-none rounded-pill ${SHORT[mark]}`} />
        ) : (
          <i data-mark={mark} class={`min-w-0 flex-1 rounded-pill ${SEG[mark]}`} />
        )
      }
    </For>
  </span>
)

export function PlanStrip(props: { plan: PlanView; class?: string }) {
  return (
    <span data-plan-strip class={`flex items-center gap-2.5 ${props.class ?? ""}`}>
      <Segments plan={props.plan} />
      <span class="whitespace-nowrap text-small text-muted-foreground tabular-nums">
        {props.plan.count}
      </span>
    </span>
  )
}

const DOT: Record<Exclude<PlanMark, "reached">, string> = {
  now: "bg-foreground",
  quiet: "border border-dashed border-foreground",
  you: "bg-agent",
  ahead: "border border-border-strong",
}

// The milestones, one row each. A long list folds what is reached to one line until asked for.
export function PlanRows(props: { plan: PlanView }) {
  const [all, setAll] = createSignal(false)
  return (
    <ul data-plan class="m-0 list-none p-0" aria-label="Milestones">
      <For each={planLines(props.plan, all())}>
        {(line) => (
          <li>
            <Switch>
              <Match when={line.kind === "more" && line}>
                {(more) => (
                  <button
                    type="button"
                    class="flex min-h-11 cursor-pointer items-center gap-3 text-body text-muted-foreground"
                    onClick={() => setAll(true)}
                  >
                    <span class="flex w-5 justify-center">
                      <Icon name="chev" class="size-3.5" />
                    </span>
                    {more().text}
                  </button>
                )}
              </Match>
              <Match when={line.kind === "row" && line}>
                {(row) => (
                  <div data-mark={row().mark} class="flex items-start gap-3 py-1.5">
                    <span class="flex h-5 w-5 shrink-0 items-center justify-center">
                      <Show
                        when={row().mark !== "reached"}
                        fallback={<Icon name="check" class="size-4 text-tone-done-bar" />}
                      >
                        <i class={`size-3.5 rounded-full ${DOT[row().mark as keyof typeof DOT]}`} />
                      </Show>
                    </span>
                    <span
                      class={`min-w-0 flex-1 break-words text-body ${
                        row().mark === "reached" || row().mark === "ahead"
                          ? "text-muted-foreground"
                          : "font-semibold"
                      }`}
                    >
                      <span class="sr-only">{SAID[row().mark]}: </span>
                      {row().text}
                    </span>
                    <span class="whitespace-nowrap text-small text-muted-foreground tabular-nums">
                      {row().meta}
                    </span>
                  </div>
                )}
              </Match>
            </Switch>
          </li>
        )}
      </For>
    </ul>
  )
}

// The mark in words, for a screen reader.
const SAID: Record<PlanMark, string> = {
  reached: "Reached",
  now: "Under way",
  quiet: "Under way",
  you: "Waiting on you",
  ahead: "Ahead",
}
