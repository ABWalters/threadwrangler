// The window half: a composer pill that counts the threads needing the user, and a /threads command.
// Both open the Threadwrangler viewer in a side browser tab. Logic lives in src/shared; this file
// only wires host services. Host types are declared here (the GUI API is not an npm package).
import { loadNeedYou } from "../shared/load.ts"
import { type NeedYou, NONE } from "../shared/need-you.ts"
import {
  type BrowserContract,
  configuredBase,
  openViewer,
  pillModel,
  viewerUrl,
} from "../shared/viewer.ts"

type Answer = { ok: boolean; status: number; json?: unknown }
type Hooks = { Connect(fn: () => void): unknown }
type Pill = { Refresh(): void }

type WindowHost = {
  // This plugin's `pluginOptions` entry from opencode.json (the host reads it by plugin id).
  options: Readonly<Record<string, unknown>>
  services: {
    // Not the `Browser` service: the host refuses it to plugins while its own browser tools are
    // attached to the session (OpenCode 2.6.7).
    Contracts: { Use(id: "browser"): { State(): string; Get(): BrowserContract } }
    Http: {
      FetchAsync(spec: { url: string; headers: Record<string, string> }): Promise<Answer>
    }
    Sessions: { Routed(): { id: string } | null | undefined }
    System: { OpenExternal(url: string): void }
    Toast: { Info(title: string, description?: string): unknown }
  }
  AddComposerPill(spec: {
    id: string
    order: number
    show(): {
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
  Disposing: Hooks
}

// The host's task scheduler: a global, not a module.
declare const task: {
  spawn(fn: () => unknown): unknown
  wait(seconds?: number): Promise<number>
}

const POLL_SECONDS = 30

const plugin = require("@opencode/plugin")

module.exports = plugin.defineWindow((ctx: WindowHost) => {
  const { Contracts, Http, Sessions, System, Toast } = ctx.services
  const browser = Contracts.Use("browser")
  const base = configuredBase(ctx.options.url)
  // Optional bearer token for a hosted viewer, from the same `pluginOptions` entry as `url`.
  const token =
    typeof ctx.options.token === "string" && ctx.options.token !== "" ? ctx.options.token : null
  let need: NeedYou = base ? NONE : { ...NONE, error: "The Threadwrangler url option is invalid" }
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

  const pill = ctx.AddComposerPill({
    id: "need-you",
    order: 10,
    show: () => {
      const model = pillModel(need)
      if (!model) return null
      return {
        label: model.label,
        tone: "warning",
        title: model.title,
        rows: model.rows.map((row) => ({
          id: row.id,
          label: row.label,
          run: () => open(row.threadId ?? undefined),
        })),
      }
    },
  })

  ctx.AddCommand({
    id: "threads",
    title: "Threadwrangler: Open threads",
    description: "Open the Threadwrangler viewer in a side tab",
    slash: { name: "threads" },
    run: () => open(),
  })

  const refresh = async (): Promise<void> => {
    if (!base) return
    need = await loadNeedYou(base, token, (url, headers) => Http.FetchAsync({ url, headers }))
    pill.Refresh()
  }

  ctx.Disposing.Connect(() => {
    alive = false
  })

  task.spawn(async () => {
    while (alive) {
      await refresh()
      await task.wait(POLL_SECONDS)
    }
  })
})
