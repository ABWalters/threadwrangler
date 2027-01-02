// Home's thread row as every client draws it (design A, docs/design/2026-12-29-home-mail): one flat
// row, the thread's orb inside a ring of its milestones, the title (bold when it has changed), the
// host and the summary, and one mark at the right: a count of what needs you, or a dot for changes
// only. Pure: the views draw the arcs from `ringArcs` and the mark, and read the words.
import type { HomeEntry, ThreadState } from "@threadwrangler/contract"
import { rowModel } from "./home-model.ts"
import { type PlanMark, planView } from "./plan.ts"

// done: a reached milestone; current: under way (or waiting on you, or quiet); remaining: ahead.
export type RingSegment = "done" | "current" | "remaining"
export type RowMark = { kind: "count"; count: number } | { kind: "dot" }
export type SummaryTone = "plain" | "quiet" | "sending" | "unsent"

export type MailRow = {
  title: string
  // The host, named before the summary. Null when the caller shows no host.
  host: string | null
  summary: string
  tone: SummaryTone
  time: string
  pinned: boolean
  // The title is bold: an open thread with changes since it was last read, or a new request.
  updated: boolean
  mark: RowMark | null
  // One segment per milestone; null when the thread has none, so the orb has no ring.
  ring: RingSegment[] | null
  // The orb's motion, from the thread's display status.
  orb: ThreadState
  working: boolean
  // A stale open thread offers a nudge under the row.
  nudge: boolean
  // What a screen reader hears for the whole row, counts included.
  label: string
}

export type MailRowOptions = {
  now?: number
  // The server's name, given only while several servers show.
  host?: string | null
  // The row's own words when they replace the agent's line: what is still to send, or when a
  // snoozed or archived thread came back. The caller reads these from the device.
  unsent?: string | null
  back?: string | null
}

// A milestone's mark becomes its ring segment: reached is done, ahead is still to come, and anything
// under way (now, quiet, waiting on you) is the current one.
const segmentOf = (mark: PlanMark): RingSegment =>
  mark === "reached" ? "done" : mark === "ahead" ? "remaining" : "current"

export function mailRow(entry: HomeEntry, options: MailRowOptions = {}): MailRow {
  const now = options.now ?? Date.now()
  const card = rowModel(entry, now)
  const open = entry.thread.state !== "finished"
  const plan = planView(
    entry.thread,
    { stale: entry.stale, needs: card.display.kind === "needs" },
    now,
  )
  // A change since the last read, or a new request. "New" stands in for a count of changes.
  const updatedText = card.updated ?? (open && card.isNew ? "New" : null)
  const body = options.back ?? card.line
  const summary = options.unsent ?? (card.blocked ? `${card.display.label} · ${body}` : body)
  const tone: SummaryTone = options.unsent
    ? "unsent"
    : card.sending
      ? "sending"
      : card.old
        ? "quiet"
        : "plain"
  // The mark is the count of what needs you; a dot only when changes are all there is.
  const count = open ? entry.needsYou : 0
  const mark: RowMark | null =
    count > 0 ? { kind: "count", count } : updatedText ? { kind: "dot" } : null
  const host = options.host || null
  const label = [
    entry.thread.title,
    host,
    summary,
    card.needs,
    updatedText,
    entry.pinned ? "Pinned" : null,
    card.age,
    plan?.label,
  ]
    .filter((part): part is string => !!part)
    .join(", ")
  return {
    title: entry.thread.title,
    host,
    summary,
    tone,
    time: card.age,
    pinned: entry.pinned,
    updated: !!updatedText,
    mark,
    ring: plan ? plan.marks.map(segmentOf) : null,
    orb: card.orb,
    working: card.working,
    nudge: open && !!entry.stale,
    label,
  }
}

// The ring as SVG arcs, in a `size` square with the stroke inside it. Degrees run clockwise from the
// top. Each segment is an arc with a small gap, so neighbours read apart; one segment is a full ring.
const GAP = 8
const FULL = 359.9

export type RingArc = { kind: RingSegment; d: string }

export function ringArcs(segments: RingSegment[], size = 44, stroke = 2.5): RingArc[] {
  if (segments.length === 0) return []
  const c = size / 2
  const r = (size - stroke) / 2
  const step = 360 / segments.length
  const gap = segments.length > 1 ? GAP : 0
  return segments.map((kind, i) => {
    const from = i * step + gap / 2
    const to = segments.length === 1 ? from + FULL : (i + 1) * step - gap / 2
    return { kind, d: arcPath(c, r, from, to) }
  })
}

function arcPath(c: number, r: number, from: number, to: number): string {
  const [x0, y0] = pointAt(c, r, from)
  const [x1, y1] = pointAt(c, r, to)
  const large = to - from > 180 ? 1 : 0
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r.toFixed(2)} ${r.toFixed(2)} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`
}

function pointAt(c: number, r: number, degrees: number): [number, number] {
  const rad = (degrees * Math.PI) / 180
  return [c + r * Math.sin(rad), c - r * Math.cos(rad)]
}
