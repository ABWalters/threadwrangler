import type { Thread } from "@threadwrangler/contract"
import { type PageHead, pinWords, seeBack } from "@threadwrangler/core"
// A thread page's ⋯ at the end of its bar (S and E on the keyboard): what the page is about, its
// earlier version, and Snooze and Archive.
import { createEffect, createSignal, onCleanup, onMount, Show } from "solid-js"
import { storage } from "../platform.ts"
import { pinChat, shelfKey, shelve, shelveAndLeave } from "../shelf.ts"
import { PageFacts } from "./PageFacts.tsx"
import { ShelfIcon } from "./ShelfIcon.tsx"
import { ShelfMenu } from "./ShelfMenu.tsx"

// The same box as the queue's arrows in the bar (QueueButtons), hidden in the native app's bar.
const BAR_BUTTON =
  "web-chrome inline-flex size-11 shrink-0 items-center justify-center rounded-full text-foreground hover:bg-muted"

type Props = {
  thread: Thread
  head: PageHead
  reread: () => void
  // The chat's name and whether the user pinned it (the page response says).
  chat: string | null
  pinned: boolean
  // The walk's next thread, where a page put away goes.
  next: string | null
}

// The popover takes its width and place from the nearest positioned ancestor: the bar's row.
export function ShelfButton(props: Props) {
  const [menu, setMenu] = createSignal(false)
  const w = () => props.thread
  let more: HTMLButtonElement | undefined
  const archive = () => {
    if (!w().archived) void shelveAndLeave(w().id, "archive", undefined, props.next)
  }
  createEffect(() => seeBack(w(), storage))
  onMount(() => {
    const keys = (e: KeyboardEvent) => {
      const key = shelfKey(e)
      if (!key) return
      e.preventDefault()
      if (key === "archive") archive()
      else setMenu(true)
    }
    document.addEventListener("keydown", keys)
    onCleanup(() => document.removeEventListener("keydown", keys))
  })
  const restore = () => void shelve(w().id, "restore", undefined, props.reread)
  return (
    <>
      {/* Quiet like the queue's arrows: the same choices as the ⋯ menu, one tap each. */}
      <button
        type="button"
        class={BAR_BUTTON}
        aria-haspopup="menu"
        aria-expanded={menu()}
        aria-label={w().snoozed ? "Change snooze" : "Snooze"}
        title={w().snoozed ? "Change snooze" : "Snooze"}
        onClick={() => setMenu(!menu())}
      >
        <ShelfIcon name="moon" />
      </button>
      <Show
        when={!w().archived}
        fallback={
          <button
            type="button"
            class={BAR_BUTTON}
            aria-label="Restore"
            title="Restore"
            onClick={restore}
          >
            <ShelfIcon name="restore" />
          </button>
        }
      >
        <button
          type="button"
          class={BAR_BUTTON}
          aria-label="Archive"
          title="Archive (E)"
          onClick={archive}
        >
          <ShelfIcon name="box" />
        </button>
      </Show>
      <button
        ref={more}
        type="button"
        class="page-more"
        aria-haspopup="menu"
        aria-expanded={menu()}
        aria-label="More"
        title="More"
        onClick={() => setMenu(!menu())}
      >
        <ShelfIcon name="more" />
      </button>
      <Show when={menu()}>
        <ShelfMenu
          facts={<PageFacts thread={w().id} head={props.head} />}
          snoozed={!!w().snoozed}
          archivable={!w().archived}
          pin={
            w().owner
              ? {
                  label: pinWords(props.chat ?? "this chat", props.pinned),
                  pinned: props.pinned,
                  onPin: () => {
                    setMenu(false)
                    void pinChat(w().owner ?? "", !props.pinned, props.reread)
                  },
                }
              : undefined
          }
          onSnooze={(until) => {
            setMenu(false)
            void shelveAndLeave(w().id, "snooze", until, props.next)
          }}
          onArchive={archive}
          onEnd={() => {
            setMenu(false)
            void shelve(w().id, "end", undefined, props.reread)
          }}
          {...(w().archived
            ? {
                onRestore: () => {
                  setMenu(false)
                  void shelve(w().id, "restore", undefined, props.reread)
                },
              }
            : {})}
          onClose={() => {
            setMenu(false)
            more?.focus()
          }}
        />
      </Show>
    </>
  )
}
