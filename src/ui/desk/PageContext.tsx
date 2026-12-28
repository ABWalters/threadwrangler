// The right pane beside an open page: the goal and milestones, and the session's other threads.
// The page's questions are in the list, under the open row (stops.ts). Below 1280 px the pane is not
// shown, and the page's numbered stops stand in.
import type { HomeEntry, Notification, PageSession, Stale, Thread } from "@threadwrangler/contract"
import {
  type AttentionItem,
  deskKey,
  deskRow,
  type PageHead,
  sameSession,
  sessionLabel,
  threadHeader,
} from "@threadwrangler/core"
import { createEffect, For, onCleanup, onMount, Show } from "solid-js"
import { jumpToBlock } from "../components/jump.ts"
import { PlanRows } from "../Plan.tsx"
import { covered, pickOption } from "./keys.ts"
import { pageHref } from "./route.ts"
import { setDeskStops } from "./stops.ts"

export function PageContext(props: {
  id: string
  thread: Thread
  head: PageHead
  note: Notification | undefined
  stale: Stale | null
  finishedAt: string | null
  session: PageSession | null
  items: AttentionItem[]
  entries: HomeEntry[]
}) {
  const stops = () =>
    props.items.filter((i) => i.kind === "question" || i.kind === "action" || i.kind === "message")
  const others = () => sameSession(props.entries, props.id)
  const label = () => sessionLabel(props.session)
  const header = () =>
    threadHeader(
      props.thread,
      {
        head: props.head,
        note: props.note,
        stale: props.stale,
        finishedAt: props.finishedAt,
        server: null,
      },
      Date.now(),
    )
  // The list nests these under the open row.
  createEffect(() => setDeskStops(stops()))
  onCleanup(() => setDeskStops([]))
  // 1 to 9 answer the first open question; the card then has the focus and its own keys.
  onMount(() => {
    const key = (e: KeyboardEvent) => {
      const command = deskKey(e)
      const first = stops()[0]
      if (e.defaultPrevented || command?.do !== "pick" || !first || covered()) return
      e.preventDefault()
      jumpToBlock(first.block, first.question)
      pickOption(first.block, command.index)
    }
    window.addEventListener("keydown", key)
    onCleanup(() => window.removeEventListener("keydown", key))
  })
  return (
    <aside class="desk-pane desk-right" aria-label="About this page">
      <div class="desk-bar" />
      <div class="desk-scroll flex flex-col gap-7 px-7 py-5">
        <Show when={header().goal}>
          {(goal) => (
            <section>
              <h2 class="text-ui font-semibold">Goal</h2>
              <p class="mt-1 text-small text-muted-foreground">{goal()}</p>
            </section>
          )}
        </Show>
        <Show when={header().plan}>
          {(plan) => (
            <section>
              <PlanRows plan={plan()} />
            </section>
          )}
        </Show>
        <Show when={others().length > 0}>
          <section>
            <h2 class="text-ui font-semibold">
              Also in {props.session ? label().name : "this session"}
            </h2>
            <ul class="desk-list">
              <For each={others()}>
                {(entry) => (
                  <li>
                    <a href={pageHref(deskRow(entry).id)} class="desk-item">
                      <span class="min-w-0 flex-1">
                        <span class="block font-medium">{entry.thread.title}</span>
                        <span class="block truncate text-small text-muted-foreground">
                          {deskRow(entry).line}
                        </span>
                      </span>
                    </a>
                  </li>
                )}
              </For>
            </ul>
          </section>
        </Show>
      </div>
    </aside>
  )
}
