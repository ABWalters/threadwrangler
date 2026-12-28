// Home's title is the session filter. The title says how many threads need you; its chevron opens
// the picker (a popover, or a bottom sheet on a phone; SessionFilter.css), and a second line names
// the chosen sessions while a filter is on. Ticks apply at once.

import type { SessionSummary } from "@threadwrangler/contract"
import {
  lastSegment,
  orderSessions,
  pinWords,
  sessionNames,
  toggleSession,
} from "@threadwrangler/core"
import { createMemo, createSignal, For, onCleanup, onMount, type ParentProps, Show } from "solid-js"
import { Icon } from "./components/ui.tsx"
import "./SessionFilter.css"

const SEARCH_ABOVE = 6

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

export function SessionFilter(
  props: ParentProps<{
    // The title, such as "2 threads need you".
    title: string
    sessions: SessionSummary[]
    selected: string[]
    onChange: (sessions: string[]) => void
    // A chat's pin, from its row.
    onPin: (session: string, pinned: boolean) => void
  }>,
) {
  let chevron!: HTMLButtonElement
  const [open, setOpen] = createSignal(false)
  const [query, setQuery] = createSignal("")
  const chosen = () => props.selected.length
  const names = () => sessionNames(props.selected, props.sessions)
  const matches = createMemo(() => {
    const ordered = orderSessions(props.sessions)
    const q = query().trim().toLowerCase()
    if (!q) return ordered
    return ordered.filter((s) => `${s.title} ${s.directory}`.toLowerCase().includes(q))
  })
  const toggle = (id: string) => props.onChange(toggleSession(props.selected, id))
  const close = () => {
    setOpen(false)
    setQuery("")
    chevron.focus()
  }
  const clear = () => {
    props.onChange([])
    chevron.focus()
  }
  onMount(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open()) close()
    }
    document.addEventListener("keydown", onKey)
    onCleanup(() => document.removeEventListener("keydown", onKey))
  })

  return (
    <>
      <div class="session-row relative mt-6">
        <div class="flex min-h-11 items-center gap-2">
          <h1 class="session-title font-serif font-semibold tracking-tight text-foreground">
            {props.title}
          </h1>
          <button
            ref={chevron}
            type="button"
            class="session-chevron hit"
            aria-haspopup="dialog"
            aria-expanded={open()}
            aria-label={
              chosen()
                ? `Filter by session, ${plural(chosen(), "session")} chosen`
                : "Filter by session"
            }
            title="Filter by session"
            onClick={() => (open() ? close() : setOpen(true))}
          >
            <Icon name="down" class="size-3.5" />
          </button>
        </div>
        {/* The line is always there, so the list below does not move when a filter turns on. */}
        <div class="min-h-6">
          <Show when={chosen() > 0}>
            <div class="flex items-center gap-3 text-small text-muted-foreground">
              <button
                type="button"
                class="flex min-w-0 flex-1 items-center gap-2 text-left"
                title={names()}
                onClick={() => setOpen(true)}
              >
                <Icon name="filter" class="size-3.5 shrink-0" />
                <Show when={chosen() > 1}>
                  <b class="shrink-0 whitespace-nowrap font-medium text-foreground">
                    {chosen()} sessions:&nbsp;
                  </b>
                </Show>
                <span
                  class="truncate"
                  classList={{ "font-medium text-foreground": chosen() === 1 }}
                >
                  {names()}
                </span>
              </button>
              <button type="button" class="hit text-link shrink-0" onClick={clear}>
                Clear
              </button>
            </div>
          </Show>
        </div>
        <Show when={open()}>
          <button
            type="button"
            class="session-scrim"
            aria-label="Close"
            tabindex="-1"
            onClick={close}
          />
          <div role="dialog" aria-label="Show sessions" class="session-panel">
            <div class="flex min-h-11 items-center justify-between px-2.5">
              <h2 class="font-serif text-heading font-medium">Show sessions</h2>
              <Show when={chosen() > 0}>
                <button type="button" class="text-link" onClick={() => props.onChange([])}>
                  Clear
                </button>
              </Show>
            </div>
            <Show when={props.sessions.length > SEARCH_ABOVE}>
              <input
                aria-label="Search sessions"
                placeholder="Search sessions…"
                value={query()}
                onInput={(e) => setQuery(e.currentTarget.value)}
                class="mx-2 mb-2 h-10 shrink-0 rounded-md border border-border-strong bg-background px-3 text-body text-foreground"
              />
            </Show>
            <div class="session-options">
              <For each={matches()}>
                {(s) => (
                  <div class="pin-row group flex min-h-12 items-center rounded-md hover:bg-accent">
                    <label class="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 px-2.5 py-1.5">
                      <input
                        type="checkbox"
                        checked={props.selected.includes(s.id)}
                        onChange={() => toggle(s.id)}
                        class="size-5 shrink-0 accent-primary"
                      />
                      <span class="min-w-0 flex-1">
                        <span class="line-clamp-2 break-words text-small font-medium text-foreground">
                          {s.title}
                        </span>
                        <span class="block truncate text-caption text-muted-foreground">
                          {lastSegment(s.directory)} · {plural(s.threadCount, "thread")}
                        </span>
                      </span>
                      <Show when={s.needsYouCount > 0}>
                        <span class="inline-flex shrink-0 items-center gap-1.5 text-caption text-muted-foreground">
                          <span class="size-1.5 rounded-full bg-agent" aria-hidden="true" />
                          {s.needsYouCount} {s.needsYouCount === 1 ? "needs" : "need"} you
                        </span>
                      </Show>
                    </label>
                    <button
                      type="button"
                      class="pin-toggle hit"
                      classList={{ on: s.pinned }}
                      aria-pressed={s.pinned}
                      aria-label={pinWords(s.title, s.pinned)}
                      title={pinWords(s.title, s.pinned)}
                      onClick={() => props.onPin(s.id, !s.pinned)}
                    >
                      <Icon name="pin" class="size-4" />
                    </button>
                  </div>
                )}
              </For>
              <Show when={matches().length === 0}>
                <p class="px-2.5 py-2 text-small text-muted-foreground">No session matches.</p>
              </Show>
            </div>
          </div>
        </Show>
      </div>
      {props.children}
    </>
  )
}
