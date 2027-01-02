// A thread page's one bar: the way back, the status, the queue's previous and next, Snooze, Archive
// (or Restore) and the page's ⋯ menu. The title joins the status once the page's own title has scrolled away. The session is in
// the header's opened line (ThreadHead). The native app draws its own back, arrows and menu, so it
// hides what is marked web-chrome (apps/ios/src/logic/chrome.ts) and keeps the status and title.
import type { Neighbours, PageHead } from "@threadwrangler/core"
import { Show } from "solid-js"
import { homeHref, panelSession } from "../panel.ts"
import { FullView } from "../Shell.tsx"
import { Orb } from "./Orb.tsx"
import { QueueButtons } from "./QueueButtons.tsx"
import { Icon } from "./ui.tsx"

const DOT = { needs: "bg-agent", agent: "bg-foreground", quiet: "bg-muted-foreground" }

// A dot for whose turn it is, a check once finished and a moon while snoozed.
function Mark(props: { tone: PageHead["tone"] }) {
  const drawn = () => (props.tone === "finished" || props.tone === "snoozed" ? props.tone : null)
  return (
    <span data-status-dot class="inline-flex shrink-0" aria-hidden="true">
      <Show
        when={drawn()}
        fallback={<span class={`size-2 rounded-full ${DOT[props.tone as keyof typeof DOT]}`} />}
      >
        {(shape) => (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            class="size-3 fill-none stroke-current stroke-2"
            classList={{ "text-state-active": shape() === "finished" }}
          >
            <path
              d={
                shape() === "finished"
                  ? "m5 12 5 5 9-10"
                  : "M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10Z"
              }
            />
          </svg>
        )}
      </Show>
    </span>
  )
}

// While the page opens with nothing known, the status and the menu keep their places, empty.
export function PageBar(props: {
  head: PageHead | null
  title: string
  past: boolean
  around: Neighbours
  menu: unknown
}) {
  return (
    <header
      class="page-bar page-single sticky top-0 z-20 bg-side"
      classList={{ "border-b border-border": props.past }}
    >
      <div class="relative flex min-h-14 flex-wrap items-center gap-1 sm:flex-nowrap sm:gap-3">
        <a
          href={homeHref()}
          aria-label="All threads"
          class="page-bar-nav web-chrome inline-flex min-h-11 min-w-11 shrink-0 items-center gap-1.5 text-ui font-semibold text-foreground no-underline"
        >
          <Icon name="back" />
          <span class="hidden items-center gap-1.5 sm:inline-flex">
            <Orb size={16} />
            Threadwrangler
          </span>
        </a>
        {/* On a phone the status and title take a line of their own above the title, so the label
            is never cut short; the buttons keep the row above. */}
        <div class="order-last flex min-w-0 basis-full flex-col items-start sm:order-none sm:flex-1 sm:basis-auto sm:flex-row sm:items-center sm:gap-3">
          <p
            class="flex max-w-full items-center gap-1.5 whitespace-nowrap text-small font-semibold sm:h-6 sm:shrink-0 sm:rounded-pill sm:bg-muted sm:px-2.5 sm:text-caption sm:font-normal"
            classList={{
              "text-agent-ink": props.head?.tone === "needs",
              "text-foreground": props.head?.tone !== "needs",
              invisible: !props.head,
            }}
          >
            <Mark tone={props.head?.tone ?? "quiet"} />
            <span>{props.head?.status ?? "\u00a0"}</span>
            <Show when={props.head?.time}>
              <span class="hidden sm:inline">· {props.head?.time}</span>
            </Show>
          </p>
          <Show when={props.past}>
            <p
              data-bar-title
              class="w-full min-w-0 truncate text-caption font-semibold text-foreground sm:w-auto sm:flex-1"
            >
              {props.title}
            </p>
          </Show>
        </div>
        <QueueButtons around={props.around} />
        {props.menu ? (
          <span class="contents">{props.menu as never}</span>
        ) : (
          // Snooze, Archive and ⋯ keep their places while the page opens.
          <span class="contents" aria-hidden="true">
            <span class="size-11 shrink-0" />
            <span class="size-11 shrink-0" />
            <span class="size-10 shrink-0" />
          </span>
        )}
        <Show when={panelSession() === null} fallback={<FullView />}>
          <span class="page-bar-dot web-chrome" aria-hidden="true" />
        </Show>
      </div>
    </header>
  )
}
