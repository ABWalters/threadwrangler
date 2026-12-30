// Keyboard triage on the desk. It listens on the window, after everything else has had the key: a
// card, a menu or a popover that took it keeps it.
import { deskKey, stepId } from "@threadwrangler/core"
import { onCleanup, onMount } from "solid-js"
import { OPEN_START } from "../sends.ts"
import { current, dismiss } from "../snackbar.ts"
import { goTo, openId, pageHref } from "./route.ts"

const CONTROL = "a, button, summary, [role=radio], [role=checkbox], [role=tab]"

// A sheet, dialog or menu is over the desk.
export const covered = () =>
  !!document.querySelector("[data-sheet], [data-reader], [role=dialog], [role=menu]")

const row = (id: string) => document.querySelector<HTMLElement>(`.desk [data-row="${id}"]`)

export function pickOption(block: string, index: number): void {
  const options = document.querySelectorAll<HTMLElement>(
    `#block-${block} [role=radio], #block-${block} [role=checkbox]`,
  )
  const option = options[index]
  option?.click()
  option?.focus({ preventScroll: true })
}

// C and the plus: on Home the start box is focused; beside a page, Home opens with it.
export function startThread(): void {
  if (!openId()) {
    const box = document.querySelector<HTMLElement>(".desk-main .start-box")
    const field = box?.querySelector("textarea")
    if (field) field.focus()
    else box?.querySelector("button")?.click()
    return
  }
  sessionStorage.setItem(OPEN_START, "1")
  goTo("/")
}

export function useDeskKeys(props: {
  // The list's rows, in order.
  ids: () => string[]
  // The walk's Next (delta 1) or Previous (delta -1) from the page `id`, or null.
  walkTo: (id: string, delta: 1 | -1) => string | null
  toggleList: () => void
  toggleDetails: () => void
  toggleBoth: () => void
}) {
  // J and K beside a page open the walk's neighbour; on Home they move the focus down the list,
  // where Enter, S and E already work on a row.
  const step = (delta: 1 | -1) => {
    const open = openId()
    if (open) {
      const to = props.walkTo(open, delta)
      if (to) goTo(pageHref(to))
      return
    }
    const focused = (document.activeElement as HTMLElement | null)?.dataset.row ?? null
    const next = stepId(props.ids(), focused, delta)
    if (next) row(next)?.focus()
  }
  onMount(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || covered()) return
      // Escape leaves a field first.
      if (e.key === "Escape" && !deskKey(e)) return (e.target as HTMLElement).blur?.()
      const command = deskKey(e)
      if (!command) return
      const done = () => e.preventDefault()
      switch (command.do) {
        case "next":
        case "prev":
          done()
          return step(command.do === "next" ? 1 : -1)
        case "open": {
          const first = props.ids()[0]
          if (openId() || !first || (e.target as Element).closest?.(CONTROL)) return
          done()
          return goTo(pageHref(first))
        }
        case "back":
          if (!openId()) return
          done()
          return goTo("/")
        case "reply": {
          const field = document.querySelector<HTMLTextAreaElement>(
            ".desk-main [data-bar] textarea",
          )
          if (!field) return
          done()
          return field.focus()
        }
        case "start":
          done()
          return startThread()
        case "undo": {
          const notice = current()
          if (!notice?.undo || !notice.action) return
          done()
          notice.action.run()
          return dismiss(notice.id)
        }
        case "list":
          done()
          return props.toggleList()
        case "details":
          done()
          return props.toggleDetails()
        case "both":
          done()
          return props.toggleBoth()
      }
    }
    window.addEventListener("keydown", key)
    onCleanup(() => window.removeEventListener("keydown", key))
  })
}
