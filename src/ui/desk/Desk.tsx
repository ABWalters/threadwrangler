// The wide layout (DESIGN.md "The desk"): one sidebar on the left, the sheet with Home or the open
// page in the middle, and a right pane for the page's goal and session (or Today on Home).
// Each side can close: the sidebar to a rail, the right pane away. The phone layout is Home.tsx
// and is left as it is.
import { deskList } from "@threadwrangler/core"
import { createEffect, createSignal, on, onCleanup, Show } from "solid-js"
import { Icon } from "../components/ui.tsx"
import { Page } from "../Page.tsx"
import { storage } from "../platform.ts"
import { useHome } from "../useHome.ts"
import { walkAround } from "../walk.ts"
import { InDesk } from "./context.ts"
import { HomeThreads, TodayPane } from "./HomeThreads.tsx"
import { startThread, useDeskKeys } from "./keys.ts"
import { ListPane } from "./ListPane.tsx"
import { moveInPlace, openId, pageHref } from "./route.ts"
import { deskStops } from "./stops.ts"
import "./desk.css"

const LIST_HIDDEN = "threadwrangler:desk-list-hidden"
const DETAILS_HIDDEN = "threadwrangler:desk-details-hidden"

export function Desk() {
  const { state, choose, chooseSessions, reread } = useHome()
  const [listOff, setListOff] = createSignal(storage.get(LIST_HIDDEN) === "1")
  const [detailsOff, setDetailsOff] = createSignal(storage.get(DETAILS_HIDDEN) === "1")
  const home = () => openId() === null
  // On Home the threads are on the sheet, so the list is a rail. The choice is kept for pages.
  const listHidden = () => home() || listOff()
  const detailsHidden = () => detailsOff()
  const remember = (key: string, off: boolean) => storage.set(key, off ? "1" : "")
  const toggleList = () => {
    if (home()) return
    remember(LIST_HIDDEN, !listOff())
    setListOff(!listOff())
  }
  const toggleDetails = () => {
    remember(DETAILS_HIDDEN, !detailsOff())
    setDetailsOff(!detailsOff())
  }
  // \ closes both, or opens both again.
  const toggleBoth = () => {
    const off = !(listOff() && detailsOff())
    remember(LIST_HIDDEN, off)
    remember(DETAILS_HIDDEN, off)
    setListOff(off)
    setDetailsOff(off)
  }
  // Home lists what needs you, whatever tab the address names; "With agent" is a line under it.
  createEffect(
    on(home, (isHome) => {
      if (isHome && state().tab !== "needs" && !state().awayView) choose("needs")
    }),
  )
  // Every thread Home holds, away ones too: the walk runs over these.
  const threads = () => [...state().all, ...state().away]
  // A page that is put away hands over to the next thread of the walk.
  onCleanup(
    moveInPlace((id) => {
      const next = walkAround(id, threads()).next
      return next && next !== id ? pageHref(next) : "/"
    }),
  )
  useDeskKeys({
    ids: () => deskList(state()).map((e) => e.thread.id),
    // Beside a page, J and K step the walk, as Next and Previous do.
    walkTo: (id, delta) => {
      const around = walkAround(id, threads())
      return delta === 1 ? around.next : around.previous
    },
    toggleList,
    toggleDetails,
    toggleBoth,
  })
  return (
    <InDesk.Provider value={true}>
      <div class="desk" classList={{ "no-list": listHidden(), "no-details": detailsHidden() }}>
        <ListPane
          state={state()}
          home={home()}
          hidden={listHidden()}
          current={openId()}
          reread={reread}
          chooseSessions={chooseSessions}
          onHide={toggleList}
          onStart={startThread}
        />
        <main class="desk-main">
          <Show
            when={openId()}
            keyed
            fallback={
              <HomeThreads state={state()} chooseSessions={chooseSessions} reread={reread} />
            }
          >
            {(id) => <Page id={id} />}
          </Show>
        </main>
        <Show when={home()}>
          <TodayPane feed={state().feed} />
        </Show>
        <button
          type="button"
          class="desk-toggle desk-details-toggle"
          title={detailsHidden() ? "Show details (])" : "Hide details (])"}
          aria-label={detailsHidden() ? "Show details" : "Hide details"}
          aria-expanded={!detailsHidden()}
          onClick={toggleDetails}
        >
          <Icon name="panelRight" />
          <Show when={!home() && detailsHidden() && deskStops().length > 0}>
            <b>{deskStops().length}</b>
          </Show>
        </button>
      </div>
    </InDesk.Provider>
  )
}
