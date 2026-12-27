// The top of a thread page: the title, the agent's newest words and one small line. The line opens
// in place to the goal, the milestones, the server and the session, so the page starts with the
// words. Every word comes from the core (threadHeader); the bar above keeps the status only.
import type { Notification, Stale, Thread } from "@threadwrangler/contract"
import { type PageHead, threadHeader } from "@threadwrangler/core"
import { createSignal, onCleanup, onMount, Show } from "solid-js"
import { PlanRows, Segments } from "../Plan.tsx"
import { Icon } from "./ui.tsx"

export function ThreadHead(props: {
  thread: Thread
  head: PageHead
  note: Notification | undefined
  stale: Stale | null
  // When a finished thread finished, as an ISO time.
  finishedAt: string | null
  // Whether the agent's words show (not while a send is on its way).
  words: boolean
  // True once the title has scrolled away, for the bar to show it.
  onPast: (past: boolean) => void
}) {
  const [now, setNow] = createSignal(Date.now())
  const timer = setInterval(() => setNow(Date.now()), 30_000)
  onCleanup(() => clearInterval(timer))
  const [open, setOpen] = createSignal(false)
  const h = () =>
    threadHeader(
      props.thread,
      {
        head: props.head,
        note: props.note,
        stale: props.stale,
        finishedAt: props.finishedAt,
        // One server per web page: its name is not shown.
        server: null,
      },
      now(),
    )
  let title: HTMLHeadingElement | undefined
  onMount(() => {
    if (!title || typeof IntersectionObserver === "undefined") return
    const watch = new IntersectionObserver(([entry]) => props.onPast(!entry?.isIntersecting))
    watch.observe(title)
    onCleanup(() => watch.disconnect())
  })
  return (
    <section data-thread-head class="pb-4 pt-3.5">
      <h1
        ref={title}
        class="font-serif text-title font-medium tracking-tight text-foreground break-words"
      >
        {h().title}
      </h1>
      <Show when={props.words && h().note}>
        <div data-status class="mt-3">
          <p
            class="break-words text-strong font-medium"
            classList={{ "text-muted-foreground": h().old }}
          >
            {h().note}
          </p>
          <Show when={h().old}>
            <p class="mt-0.5 text-small text-muted-foreground">{h().said}</p>
          </Show>
        </div>
      </Show>
      <button
        type="button"
        data-line
        aria-expanded={open()}
        onClick={() => setOpen(!open())}
        class="mt-2.5 flex min-h-11 w-full cursor-pointer items-center gap-2.5 text-left text-small text-muted-foreground tabular-nums"
      >
        <Show when={h().plan}>{(plan) => <Segments plan={plan()} />}</Show>
        <span class="whitespace-nowrap">{h().meta}</span>
        <Icon name="chev" class={`size-3.5 ${open() ? "-rotate-90" : "rotate-90"}`} />
      </button>
      <Show when={open()}>
        <div data-opened class="mt-1 grid gap-3 border-t border-border pt-3">
          <Show when={h().goal}>
            <p data-goal class="break-words text-body text-muted-foreground">
              <b class="font-semibold text-foreground">Goal</b> {h().goal}
            </p>
          </Show>
          <Show when={h().plan}>{(plan) => <PlanRows plan={plan()} />}</Show>
          <p data-where class="break-words text-small text-muted-foreground">
            <span data-session>{h().session}</span>
          </p>
        </div>
      </Show>
    </section>
  )
}
