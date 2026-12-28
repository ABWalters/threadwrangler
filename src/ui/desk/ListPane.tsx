// The desk's one sidebar. Open, it lists the threads; the open one unfolds to its questions.
// Closed, it is a thin rail with the count and one mark per thread. On Home the threads are on the
// sheet, so the sidebar stays a rail there. "With agent" and "Finished" are closed lines under the
// list.
import type { HomeEntry, SessionSummary, Stale } from "@threadwrangler/contract"
import { deskRow, type HomeSnapshot, withStarting } from "@threadwrangler/core"
import { createEffect, For, on, Show } from "solid-js"
import { AwayLinks } from "../components/Away.tsx"
import { jumpToBlock } from "../components/jump.ts"
import { NudgeButton } from "../components/NudgeButton.tsx"
import { RequestCard } from "../components/RequestCard.tsx"
import { ShelfCard } from "../components/ShelfCard.tsx"
import { Icon } from "../components/ui.tsx"
import { WorkSpinner } from "../components/WorkInProgress.tsx"
import { SessionFilter } from "../SessionFilter.tsx"
import { pinChat } from "../shelf.ts"
import { state as start } from "../startDraft.ts"
import { ComingBack, DeskFold } from "./DeskFold.tsx"
import { deskStops } from "./stops.ts"

export function ListPane(props: {
  state: HomeSnapshot
  // On Home the list is the sheet: the pane is only the rail, and it does not open.
  home: boolean
  hidden: boolean
  // The row that is open or under the keyboard.
  current?: string | null
  reread: () => void
  chooseSessions: (ids: string[]) => void
  onHide: () => void
  onStart: () => void
}) {
  let rows: HTMLDivElement | undefined
  // The current row stays in sight as it moves.
  createEffect(
    on(
      () => props.current,
      (id) => {
        if (id) rows?.querySelector(`[data-row="${id}"]`)?.scrollIntoView?.({ block: "nearest" })
      },
    ),
  )
  const open = () => props.state.fresh.concat(props.state.shown)
  return (
    <aside class="desk-pane desk-left" aria-label="Threads" classList={{ rail: props.hidden }}>
      <Show
        when={!props.hidden}
        fallback={
          <Rail
            count={props.state.counts.needs}
            marks={open().map((e) => e.thread.id === props.current)}
            home={props.home}
            onShow={props.onHide}
          />
        }
      >
        <div class="desk-bar">
          <button
            type="button"
            class="desk-toggle"
            title="Hide the list ([)"
            onClick={props.onHide}
          >
            <Icon name="panel" />
            <span class="sr-only">Hide the list</span>
          </button>
          <SessionFilter
            title={props.state.title}
            sessions={props.state.sessions}
            selected={props.state.picked}
            onChange={props.chooseSessions}
            onPin={(id, pinned) => void pinChat(id, pinned, props.reread)}
          />
          <button
            type="button"
            class="desk-toggle ml-auto"
            title="Start a thread (C)"
            aria-label="Start a thread"
            onClick={props.onStart}
          >
            <Icon name="plus" />
          </button>
        </div>
        <div ref={rows} class="desk-scroll px-2 pb-3">
          <For each={withStarting(props.state.requests, start(), props.state.now)}>
            {(request) => (
              <div class="mb-2">
                <RequestCard request={request} reread={props.reread} />
              </div>
            )}
          </For>
          <For each={open()}>
            {(entry) => (
              <Row
                entry={entry}
                now={props.state.now}
                current={props.current}
                sessions={props.state.sessions}
                reread={props.reread}
              />
            )}
          </For>
          <div class="px-3 pt-1">
            <Show when={open().length === 0}>
              <p class="py-4 text-small text-muted-foreground">
                {props.state.nothingHere ?? "Nothing here."}
              </p>
            </Show>
            <Show when={props.state.elsewhere}>
              <p class="py-2 text-small text-muted-foreground">
                {props.state.elsewhere}{" "}
                <button type="button" class="text-link" onClick={() => props.chooseSessions([])}>
                  Show all sessions
                </button>
              </p>
            </Show>
          </div>
          <Show when={props.state.moving.length > 0}>
            <DeskFold label="With agent" count={props.state.moving.length}>
              <For each={props.state.moving}>
                {(entry) => (
                  <Row
                    entry={entry}
                    now={props.state.now}
                    current={props.current}
                    sessions={props.state.sessions}
                    reread={props.reread}
                  />
                )}
              </For>
            </DeskFold>
          </Show>
          <ComingBack state={props.state} />
          <Show when={props.state.finished.length > 0}>
            <DeskFold label="Finished" count={props.state.finished.length}>
              <For each={props.state.finished}>
                {(entry) => (
                  <Row
                    entry={entry}
                    now={props.state.now}
                    current={props.current}
                    sessions={props.state.sessions}
                    reread={props.reread}
                  />
                )}
              </For>
            </DeskFold>
          </Show>
          <div class="px-3 pt-3">
            <AwayLinks entries={props.state.away} base="/" />
            <a href="/settings" class="inline-flex min-h-11 items-center text-small text-link">
              Settings
            </a>
          </div>
        </div>
      </Show>
    </aside>
  )
}

// Closed: the count and a mark per thread that needs you, the open one darker. Home has no toggle,
// since its threads are on the sheet already.
function Rail(props: { count: number; marks: boolean[]; home: boolean; onShow: () => void }) {
  return (
    <div class="desk-rail">
      <Show when={!props.home}>
        <button type="button" class="desk-toggle" title="Show the list ([)" onClick={props.onShow}>
          <Icon name="panel" />
          <span class="sr-only">Show the list</span>
        </button>
      </Show>
      <Show when={!props.home} fallback={<b title={`${props.count} need you`}>{props.count}</b>}>
        <a href="/" class="desk-rail-count" title="All threads">
          <b title={`${props.count} need you`}>{props.count}</b>
        </a>
      </Show>
      <span class="desk-marks" aria-hidden="true">
        <For each={props.marks}>{(on) => <i classList={{ on }} />}</For>
      </span>
    </div>
  )
}

// One thread in the list: its title (bold when unread) and a count when more than one question
// waits. The open one unfolds to its questions, from the page.
export function Row(props: {
  entry: HomeEntry
  now: number
  current?: string | null
  // On Home the row also says when and what it asks: the list beside a page says neither.
  home?: boolean
  // The chats, to name the one that owns this row in its Pin choice.
  sessions: SessionSummary[]
  reread: () => void
}) {
  const row = () => deskRow(props.entry, props.now)
  const here = () => props.current === row().id
  const count = () =>
    row().blocked ? "Blocked" : props.entry.needsYou > 1 ? String(props.entry.needsYou) : null
  const owner = props.entry.thread.owner
  const chat = owner
    ? {
        session: owner,
        title: props.sessions.find((s) => s.id === owner)?.title ?? "this chat",
        pinned: props.entry.pinned,
      }
    : undefined
  return (
    <ShelfCard id={row().id} title={row().title} reread={props.reread} pin={chat}>
      <a
        draggable={false}
        href={`/thread/${encodeURIComponent(row().id)}`}
        class="desk-row"
        data-row={row().id}
        aria-current={here() ? "true" : undefined}
      >
        <span class="flex min-w-0 items-center">
          <span class="pin-slot">
            <Show when={props.entry.pinned}>
              <span class="pin-mark" role="img" aria-label="Pinned">
                <Icon name="pin" class="size-3" />
              </span>
            </Show>
          </span>
          <span
            class={`truncate text-ui ${row().unread ? "font-bold" : "font-medium"}`}
            classList={{ "font-serif": here() }}
          >
            {row().title}
          </span>
        </span>
        <Show when={row().working}>
          <WorkSpinner />
        </Show>
        <Show when={props.home}>
          <time class="text-right text-small text-muted-foreground tabular-nums">{row().age}</time>
        </Show>
        <Show when={count()}>
          {(text) => (
            <span
              class="desk-count text-small font-semibold"
              classList={{ "text-destructive": row().blocked }}
            >
              {text()}
            </span>
          )}
        </Show>
        <Show when={props.home}>
          <span class="desk-ask truncate text-small text-muted-foreground">
            {props.entry.question ?? row().line}
          </span>
        </Show>
      </a>
      <Show when={here() && deskStops().length > 0}>
        <ol class="desk-nest">
          <For each={deskStops()}>
            {(stop, i) => (
              <li>
                <button type="button" onClick={() => jumpToBlock(stop.block, stop.question)}>
                  <i>{i() + 1}</i>
                  <span>{stop.label}</span>
                </button>
              </li>
            )}
          </For>
        </ol>
      </Show>
      <Show when={props.entry.stale && props.entry.thread.state !== "finished"}>
        <div class="px-3 pb-1">
          <NudgeButton
            thread={row().id}
            stale={props.entry.stale as Stale}
            nudge={props.entry.nudge}
          />
        </div>
      </Show>
    </ShelfCard>
  )
}
