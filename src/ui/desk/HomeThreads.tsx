// Home on the desk: the threads sit on the sheet at reading size, with "With agent" and "Finished"
// as closed lines under them. Today is in the right pane. The sidebar is a rail here, so the list
// is never drawn twice.
import { type HomeSnapshot, withStarting } from "@threadwrangler/core"
import { For, Show } from "solid-js"
import { ActivityDot } from "../components/ActivityDot.tsx"
import { AwayLinks, AwayList } from "../components/Away.tsx"
import { RequestCard } from "../components/RequestCard.tsx"
import { Snackbar } from "../components/Snackbar.tsx"
import { Feed } from "../components/Updates.tsx"
import { SessionFilter } from "../SessionFilter.tsx"
import { StartPill } from "../StartPill.tsx"
import { pinChat } from "../shelf.ts"
import { state as start } from "../startDraft.ts"
import { ComingBack, DeskFold } from "./DeskFold.tsx"
import { Row } from "./ListPane.tsx"

export function HomeThreads(props: {
  state: HomeSnapshot
  chooseSessions: (ids: string[]) => void
  reread: () => void
}) {
  const open = () => props.state.fresh.concat(props.state.shown)
  return (
    <article class="desk-home">
      <ActivityDot entries={() => props.state.all} />
      <Show
        when={props.state.awayView}
        keyed
        fallback={
          <>
            <SessionFilter
              title={props.state.title}
              sessions={props.state.sessions}
              selected={props.state.picked}
              onChange={props.chooseSessions}
              onPin={(id, pinned) => void pinChat(id, pinned, props.reread)}
            />
            <div class="mt-6">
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
                    home
                    sessions={props.state.sessions}
                    reread={props.reread}
                  />
                )}
              </For>
              <Show when={open().length === 0}>
                <p class="py-4 text-small text-muted-foreground">
                  {props.state.nothingHere ?? "Nothing needs you."}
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
                      home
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
                      home
                      sessions={props.state.sessions}
                      reread={props.reread}
                    />
                  )}
                </For>
              </DeskFold>
            </Show>
            <div class="desk-start">
              <StartPill onSent={props.reread} />
            </div>
            <div class="desk-foot">
              <AwayLinks entries={props.state.away} base="/" />
              <a href="/settings" class="inline-flex min-h-11 items-center text-small text-link">
                Settings
              </a>
            </div>
          </>
        }
      >
        {(view) => (
          <AwayList
            view={view}
            entries={props.state.away}
            sessions={props.state.sessions}
            picked={props.state.picked}
            onPick={props.chooseSessions}
            reread={props.reread}
          />
        )}
      </Show>
      <Snackbar />
    </article>
  )
}

// Today, beside Home's sheet.
export function TodayPane(props: { feed: HomeSnapshot["feed"] }) {
  return (
    <aside class="desk-pane desk-right" aria-label="Today">
      <div class="desk-bar" />
      <div class="desk-scroll px-7 py-5">
        <h2 class="font-serif text-heading font-medium">Today</h2>
        <div class="mt-4">
          <Feed items={props.feed} show={30} />
        </div>
      </div>
    </aside>
  )
}
