// One thread on Home, as a flat row (design A, docs/design/2026-12-29-home-mail): the orb inside a ring
// of its milestones, the title (bold when it has changed), the host and the summary, and one mark at
// the right, a count of what needs you or a dot for changes only. What it says comes from the core's
// mailRow; this draws it. The swipe and its menu come from ShelfCard.
import type { HomeEntry, SessionSummary, Stale, ThreadState } from "@threadwrangler/contract"
import {
  backLine,
  backUnseen,
  type MailRow,
  mailRow,
  type RowMark,
  ringArcs,
} from "@threadwrangler/core"
import { Show } from "solid-js"
import { pageHref } from "../panel.ts"
import { storage } from "../platform.ts"
import { notSent } from "../sends.ts"
import { NudgeButton } from "./NudgeButton.tsx"
import { Orb } from "./Orb.tsx"
import { ShelfCard } from "./ShelfCard.tsx"
import { Icon } from "./ui.tsx"
import "./MailRow.css"
import { WorkSpinner } from "./WorkInProgress.tsx"

// A milestone's arc: done in the done tone, the one under way in the agent's cobalt, the rest grey.
const ARC = {
  done: "var(--tone-done-bar)",
  current: "var(--agent)",
  remaining: "var(--border-strong)",
}

export function MailRowView(props: {
  entry: HomeEntry
  now: number
  sessions: SessionSummary[]
  // The server's name, given only while several servers show.
  host?: string | null
  reread: () => void
}) {
  const w = () => props.entry.thread
  const row = (): MailRow => {
    const b = backUnseen(w(), storage)
    return mailRow(props.entry, {
      now: props.now,
      host: props.host ?? null,
      unsent: notSent(w().id),
      back: b ? backLine(b).join(" · ") : null,
    })
  }
  const owner = w().owner
  const chat = owner
    ? {
        session: owner,
        title: props.sessions.find((s) => s.id === owner)?.title ?? "this chat",
        pinned: props.entry.pinned,
      }
    : undefined
  return (
    <ShelfCard id={w().id} title={w().title} reread={props.reread} pin={chat}>
      <a
        draggable={false}
        href={pageHref(w().id)}
        aria-label={row().label}
        class="mail-row flex items-center gap-3 bg-background py-3 pr-1 text-foreground no-underline"
      >
        <MilestoneOrb id={w().id} state={row().orb} ring={row().ring} />
        <div class="min-w-0 flex-1">
          <div class="flex items-baseline gap-2">
            <span
              class="row-title min-w-0 truncate text-body"
              classList={{
                "font-semibold text-strong": row().updated,
                "font-medium": !row().updated,
              }}
            >
              {row().title}
            </span>
            <Show when={row().working}>
              <WorkSpinner />
            </Show>
            <span class="ml-auto flex shrink-0 items-center gap-1.5 text-small text-muted-foreground tabular-nums">
              <Show when={row().pinned}>
                <span class="pin-mark" aria-hidden="true">
                  <Icon name="pin" class="size-3" />
                </span>
              </Show>
              <time data-time>{row().time}</time>
            </span>
          </div>
          <p
            class="mt-0.5 line-clamp-2 break-words text-body"
            classList={{
              "text-agent-ink": row().tone === "sending",
              "text-destructive": row().tone === "unsent",
              "text-foreground":
                row().tone !== "unsent" && row().tone !== "sending" && row().updated,
              "text-muted-foreground":
                row().tone !== "unsent" && row().tone !== "sending" && !row().updated,
            }}
          >
            <Show when={row().host}>
              <span class="text-muted-foreground">{row().host} · </span>
            </Show>
            {row().summary}
          </p>
          <Show when={row().nudge}>
            <div class="mt-1.5">
              <NudgeButton
                thread={w().id}
                stale={props.entry.stale as Stale}
                nudge={props.entry.nudge}
              />
            </div>
          </Show>
        </div>
        <MarkView mark={row().mark} />
      </a>
    </ShelfCard>
  )
}

// The mark on the right: a count of what needs you, or a dot when only changes wait.
function MarkView(props: { mark: RowMark | null }) {
  const count = () => (props.mark?.kind === "count" ? props.mark.count : null)
  return (
    <span class="mark-slot" aria-hidden="true">
      <Show
        when={count() !== null}
        fallback={
          <Show when={props.mark}>
            <span class="mark-dot" />
          </Show>
        }
      >
        <span class="mark-count">{count()}</span>
      </Show>
    </span>
  )
}

// The orb in a 44 px ring of its milestones: one arc per milestone, and no ring without any.
function MilestoneOrb(props: { id: string; state: ThreadState; ring: MailRow["ring"] }) {
  const arcs = () => ringArcs(props.ring ?? [])
  return (
    <span class="relative grid size-11 shrink-0 place-items-center">
      <svg class="absolute inset-0" viewBox="0 0 44 44" aria-hidden="true">
        {arcs().map((arc) => (
          <path
            d={arc.d}
            fill="none"
            stroke={ARC[arc.kind]}
            stroke-width="2.5"
            stroke-linecap="round"
          />
        ))}
      </svg>
      <Orb size={32} id={props.id} state={props.state} />
    </span>
  )
}
