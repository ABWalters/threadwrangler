// The sidebar section and side column as host UI nodes. Pure: the window half passes its `ui`
// kit and its `view.Handler`, so the trees can be tested without the host.
import type { NeedYouThread } from "../shared/need-you.ts"

export type UiNode = unknown
export type Props = Record<string, unknown>

export type UiKit = {
  col(props: Props, children: UiNode[]): UiNode
  row(props: Props, children: UiNode[]): UiNode
  text(text: string, props?: Props): UiNode
  button(props: Props): UiNode
  embed(props: Props): UiNode
}

// Wraps a press handler so the host redraws after it runs (the host's `view.Handler`).
export type Handle = (fn: () => void) => unknown

// Rows shown before the "More" row. The viewer lists the rest.
export const SIDEBAR_LIMIT = 6

// Threads waiting on the user, as a sidebar section that matches the host's own rows: left aligned,
// regular weight, muted, with a hover fill and truncated titles. Null when none wait.
export function sidebarSection(
  ui: UiKit,
  handle: Handle,
  threads: NeedYouThread[],
  onOpen: (threadId: string) => void,
  onMore: () => void,
): UiNode | null {
  if (threads.length === 0) return null
  const shown = threads.slice(0, SIDEBAR_LIMIT)
  const rest = threads.length - shown.length
  const row = (key: string, label: string, press: () => void) =>
    ui.row(
      {
        key,
        w: "full",
        h: 28,
        px: 10,
        align: "center",
        radius: 4,
        hover: "surface-1",
        label,
        onPress: handle(press),
      },
      [ui.text(label, { size: 13, color: "text-weak", noWrap: true, truncate: true, grow: 1 })],
    )
  return ui.col({ w: "full", gap: 0, px: 10, py: 8 }, [
    ui.text("Waiting on you", { size: 11, color: "text-weak", pb: 4 }),
    ...shown.map((thread) => row(thread.id, thread.title, () => onOpen(thread.id))),
    ...(rest > 0 ? [row("more", `${rest} more in Threadwrangler`, onMore)] : []),
  ])
}

export type SideState = {
  // The host embed showing the viewer, when it exists yet.
  embed: string | null
  // Why the side view cannot show the viewer right now.
  error: string | null
}

// The side column: a header with a close button, then the embedded viewer (or a short status).
export function sideColumn(
  ui: UiKit,
  handle: Handle,
  state: SideState,
  onClose: () => void,
): UiNode {
  const header = ui.row({ h: 32, px: 10, gap: 8, align: "center" }, [
    ui.text("Threadwrangler", { size: 12, weight: "semibold", color: "text-weak", grow: 1 }),
    ui.button({
      text: "Close",
      variant: "ghost",
      size: "small",
      onPress: handle(onClose),
    }),
  ])
  let body: UiNode
  if (state.error) {
    body = ui.text(state.error, { size: 12, color: "text-weak", px: 12, py: 8 })
  } else if (state.embed) {
    body = ui.embed({ embed: state.embed, label: "Threadwrangler", grow: 1 })
  } else {
    body = ui.text("Opening Threadwrangler…", { size: 12, color: "text-weak", px: 12, py: 8 })
  }
  return ui.col({ w: 380, h: "full", fill: "bg-base" }, [header, body])
}
