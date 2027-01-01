// The window half: a composer pill, a sidebar section and a side view for the threads that need the
// user, plus the /threads commands. Logic lives in src/shared and src/gui/trees.ts; this file only
// wires host services. Host types are declared here (the GUI API is not an npm package).
import { loadNeedYou } from "../shared/load.ts"
import { type NeedYou, NONE, ownerOf } from "../shared/need-you.ts"
import {
  type BrowserContract,
  configuredBase,
  openViewer,
  pillModel,
  sideViewProblem,
  viewerUrl,
} from "../shared/viewer.ts"
import { type UiKit, sideColumn, sidebarSection } from "./trees.ts"

type Answer = { ok: boolean; status: number; json?: unknown }
type Hooks = { Connect(fn: () => void): unknown }
type Pill = { Refresh(): void }
type View = { Handler(fn: () => void): unknown }
type Changed = { Fire(): void; Version(): number }
type Side = {
  open: boolean
  embed: string | null
  error: string | null
  // Bumped on every open and close, so a late create answer for an old open is closed at once.
  generation: number
  url: string
}

type WindowHost = {
  // This plugin's `pluginOptions` entry from opencode.json (the host reads it by plugin id).
  options: Readonly<Record<string, unknown>>
  services: {
    // Not the `Browser` service: the host refuses it to plugins while its own browser tools are
    // attached to the session (OpenCode 2.6.7).
    Contracts: { Use(id: "browser"): { State(): string; Get(): BrowserContract } }
    Embeds: {
      Available(): boolean
      CreateAsync(spec: { url: string }): Promise<string>
      Navigate(id: string, url: string): void
      Close(id: string): void
      State(id: string): { status: string }
      Changed: { Connect(fn: (id: string) => void): unknown }
    }
    Http: {
      FetchAsync(spec: { url: string; headers: Record<string, string> }): Promise<Answer>
    }
    Sessions: {
      Routed(): { id: string } | null | undefined
      Get(id: string): { id: string; parentId?: string | null } | null | undefined
    }
    System: { OpenExternal(url: string): void }
    Toast: { Info(title: string, description?: string): unknown }
  }
  AddComposerPill(spec: {
    id: string
    order: number
    show(props: { sessionId: string; directory: string }): {
      label: string
      tone: string
      title: string
      rows: { id: string; label: string; run(): void }[]
    } | null
  }): Pill
  AddCommand(spec: {
    id: string
    title: string
    description: string
    slash: { name: string }
    run(): void
  }): unknown
  AddSlot(spec: {
    id: string
    at: "sidebar.section" | "window.right"
    render(view: View): unknown
  }): unknown
  CreateSignal(): Changed
  Disposing: Hooks
}

// The host's task scheduler: a global, not a module.
declare const task: {
  spawn(fn: () => unknown): unknown
  wait(seconds?: number): Promise<number>
}

const POLL_SECONDS = 30
const SIDE_URL_FAILED = "The side view could not open."

const plugin = require("@opencode/plugin")
const ui: UiKit = require("@opencode/ui")

module.exports = plugin.defineWindow((ctx: WindowHost) => {
  const { Contracts, Embeds, Http, Sessions, System, Toast } = ctx.services
  const browser = Contracts.Use("browser")
  const base = configuredBase(ctx.options.url)
  // Optional bearer token for a hosted viewer, from the same `pluginOptions` entry as `url`.
  const token =
    typeof ctx.options.token === "string" && ctx.options.token !== "" ? ctx.options.token : null
  const changed = ctx.CreateSignal()
  let need: NeedYou = base ? NONE : { ...NONE, error: "The Threadwrangler url option is invalid" }
  // In memory only: the side view starts closed in every window, and nothing of it is saved.
  const side: Side = { open: false, embed: null, error: null, generation: 0, url: "" }
  let alive = true

  const open = (threadId?: string): void => {
    if (!base) {
      Toast.Info("Threadwrangler url is invalid", "Set the url option to an http or https address.")
      return
    }
    const where = openViewer(viewerUrl(base, threadId), {
      sessionId: Sessions.Routed()?.id ?? null,
      browser: browser.State() === "active" ? browser.Get() : null,
      systemBrowser: (url) => System.OpenExternal(url),
    })
    if (where === "system") {
      Toast.Info("Opened Threadwrangler in your browser", "No side tab is available here.")
    }
  }

  const openSide = (threadId?: string): void => {
    const problem = base
      ? sideViewProblem(base, token)
      : "The Threadwrangler url option is invalid"
    if (!base || problem) {
      Toast.Info("Side view unavailable", problem ?? "The url option is invalid.")
      return
    }
    if (!Embeds.Available()) {
      Toast.Info("Side view unavailable", "Embedded views are not available in this build.")
      return
    }
    const generation = ++side.generation
    side.open = true
    side.error = null
    side.embed = null
    side.url = viewerUrl(base, threadId)
    const requested = side.url
    changed.Fire()
    Embeds.CreateAsync({ url: requested })
      .then((id) => {
        if (generation !== side.generation) {
          Embeds.Close(id)
          return
        }
        side.embed = id
        // A click while the embed was being made may have moved the target.
        if (side.url !== requested) Embeds.Navigate(id, side.url)
        changed.Fire()
      })
      .catch(() => {
        if (generation !== side.generation) return
        side.error = SIDE_URL_FAILED
        changed.Fire()
      })
  }

  const closeSide = (): void => {
    side.generation++
    side.open = false
    side.error = null
    if (side.embed) Embeds.Close(side.embed)
    side.embed = null
    changed.Fire()
  }

  const toggleSide = (threadId?: string): void => {
    if (side.open) closeSide()
    else openSide(threadId)
    pill.Refresh()
  }

  // A pill or sidebar click: navigate the side view when it is open, else open the viewer as before.
  const showThread = (threadId?: string): void => {
    if (side.open && base) {
      side.url = viewerUrl(base, threadId)
      if (side.embed) Embeds.Navigate(side.embed, side.url)
      changed.Fire()
      return
    }
    open(threadId)
  }

  const pill = ctx.AddComposerPill({
    id: "need-you",
    order: 10,
    show: (props) => {
      // A subagent's session answers to its parent chat, when the host names the parent.
      const session = Sessions.Get(props.sessionId)
      const owner = session ? ownerOf(session) : props.sessionId
      const model = pillModel(need, owner, side.open)
      if (!model) return null
      return {
        label: model.label,
        tone: "warning",
        title: model.title,
        rows: model.rows.map((row) => ({
          id: row.id,
          label: row.label,
          run: () => (row.id === "side" ? toggleSide() : showThread(row.threadId ?? undefined)),
        })),
      }
    },
  })

  ctx.AddSlot({
    id: "waiting",
    at: "sidebar.section",
    render: (view) => {
      changed.Version()
      return sidebarSection(
        ui,
        (fn) => view.Handler(fn),
        need.threads,
        (threadId) => showThread(threadId),
      )
    },
  })

  ctx.AddSlot({
    id: "side-view",
    at: "window.right",
    render: (view) => {
      changed.Version()
      if (!side.open) return null
      return sideColumn(ui, (fn) => view.Handler(fn), side, closeSide)
    },
  })

  ctx.AddCommand({
    id: "threads",
    title: "Threadwrangler: Open threads",
    description: "Open the Threadwrangler viewer in a side tab",
    slash: { name: "threads" },
    run: () => open(),
  })

  ctx.AddCommand({
    id: "side",
    title: "Threadwrangler: Toggle side view",
    description: "Show or hide the Threadwrangler viewer beside the window",
    slash: { name: "threads-side" },
    run: () => toggleSide(),
  })

  Embeds.Changed.Connect((id) => {
    if (id === side.embed && Embeds.State(id).status === "unavailable") {
      side.error = "The side view is unavailable. Close and reopen it."
      changed.Fire()
    }
  })

  const refresh = async (): Promise<void> => {
    if (!base) return
    need = await loadNeedYou(base, token, (url, headers) => Http.FetchAsync({ url, headers }))
    pill.Refresh()
    changed.Fire()
  }

  ctx.Disposing.Connect(() => {
    alive = false
    side.generation++
    if (side.embed) Embeds.Close(side.embed)
    side.embed = null
  })

  task.spawn(async () => {
    while (alive) {
      await refresh()
      await task.wait(POLL_SECONDS)
    }
  })
})
