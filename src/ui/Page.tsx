import type { BatchItem, BlockView, SentSend } from "@threadwrangler/contract"
import {
  isFileId,
  newBatchId,
  onlyNoListener,
  onlyUnread,
  pendingSends,
  replied,
  type SentPhase,
  sentPhase,
} from "@threadwrangler/contract"
import {
  commentPlace,
  composerModel,
  createWalk,
  FILTER_KEY,
  filterEntries,
  finishedAt,
  finishedTook,
  isClosed,
  isRun,
  nextPending,
  nextThread,
  openingHead,
  pageHead,
  pageWorking,
  pendingCount,
  readsFor,
  searchWith,
  sessionNames,
  shortcutFor,
  unmentioned,
  workCards,
  workSegments,
  workTitle,
} from "@threadwrangler/core"
// One thread page. Everything you do here is a draft until the composer's one Send, which posts
// a single batch. A rejected batch keeps the drafts and marks each bad item at its block. A sent one
// shows the Sent card at the top of the content: the page folds under it until the agent writes, then
// the card becomes a receipt line and the blocks unfold. A Finished page folds the same way.
import {
  createEffect,
  createMemo,
  createResource,
  createSignal,
  For,
  Index,
  on,
  onCleanup,
  onMount,
  Show,
  untrack,
  useContext,
} from "solid-js"
import { pageActions } from "./actions.ts"
import {
  BatchRejected,
  getHome,
  postBatch,
  retryBatch,
  SendUnanswered,
  undoBatch,
  type View,
} from "./api.ts"
import { assetUrl } from "./assets.ts"
import { uploadsBlocked } from "./attachments.ts"
import { BlockFrame } from "./BlockFrame.tsx"
import { createChanges } from "./changes.ts"
import { ActivityDot } from "./components/ActivityDot.tsx"
import { ChangesPill } from "./components/ChangesPill.tsx"
import { DoneList } from "./components/DoneList.tsx"
import { FilterStrip } from "./components/FilterStrip.tsx"
import { FinishCard } from "./components/FinishCard.tsx"
import { FoldBody, FoldRow } from "./components/Fold.tsx"
import { jumpToBlock } from "./components/jump.ts"
import { NeedsYouSliver } from "./components/NeedsYouSliver.tsx"
import { NudgeButton } from "./components/NudgeButton.tsx"
import { PageBar } from "./components/PageBar.tsx"
import { ShelfButton } from "./components/PageShelf.tsx"
import { PictureSizesContext } from "./components/picture-sizes.ts"
import { RemovedLine } from "./components/RemovedLine.tsx"
import { SentCard, SentReceipt } from "./components/SentCard.tsx"
import { Snackbar } from "./components/Snackbar.tsx"
import { ThreadHead } from "./components/ThreadHead.tsx"
import { clock } from "./components/Updates.tsx"
import { WorkHead } from "./components/WorkInProgress.tsx"
import { Dock } from "./Dock.tsx"
import { InDesk } from "./desk/context.ts"
import { PageContext } from "./desk/PageContext.tsx"
import { goTo } from "./desk/route.ts"
import { sendAndNext } from "./desk/sendNext.ts"
import { dismissDropNotice, draftsFor, dropNotice, dropNoticeText, type Stored } from "./drafts.ts"
import { createFileAddress } from "./files/address.ts"
import { FileRows, FilesContext } from "./files/FileRows.tsx"
import { Reader } from "./files/Reader.tsx"
import { ReaderFoot } from "./files/ReaderFoot.tsx"
import { chosenSessions, filterChanged } from "./filter.ts"
import { coalesce } from "./live.ts"
import { PageLoader } from "./loader/PageLoader.tsx"
import { NativeComments } from "./NativeComments.tsx"
import { NativePage } from "./NativePage.tsx"
import { can, haptic, onNative, shellDrawsLoader, tell } from "./native.ts"
import { createWebPage } from "./pageController.ts"
import { homeHref, pageHref, panelSession } from "./panel.ts"
import { storage, tabStorage } from "./platform.ts"
import { useCoarse } from "./pointer.ts"
import { revealElement, watchAnchors } from "./reveal.ts"
import { TopBar } from "./Shell.tsx"
import { REVEAL } from "./sent.ts"
import "./components/message.css"
import "./components/work.css"
import "./shelf.css"
import { enterPage, leavePage, showCarried } from "./shelf.ts"
import { notify } from "./snackbar.ts"
import { createPageUi } from "./target.ts"
import { knownTitle, rememberTitle } from "./titles.ts"
import { keyboardInset } from "./viewport.ts"

export function Page(props: { id: string }) {
  const opened = props.id
  onMount(() => enterPage(opened))
  onCleanup(() => leavePage(opened))
  // A native shell that draws the composer says so; the page's own bar then steps aside.
  const [shell, setShell] = createSignal(can("drafts"))
  // It may draw the comment box too.
  const [shellBox, setShellBox] = createSignal(can("comments"))
  onNative(() => {
    setShell(can("drafts"))
    setShellBox(can("comments"))
  })
  const drafts = draftsFor(props.id)
  // Home's list, for the next thread that needs you (refetched when anything changes).
  const [home, { refetch: refetchHome }] = createResource(getHome)
  const readHome = coalesce(() => void refetchHome())
  // The core's controller reads the page and keeps it current; a change that moves Home, or a
  // dropped connection, reads Home again.
  let sentFrom = 0
  let sent: (() => void) | undefined
  const controller = createWebPage(
    props.id,
    drafts,
    (change) => {
      if (change === "resync" || readsFor(change, props.id).home) readHome()
    },
    shell,
    () => {
      haptic("success")
      setOpen(false)
      void refetch()
      sent?.()
    },
  )
  const { page, opening } = controller
  const view = createMemo(() => (controller.snapshot().view ?? undefined) as View | undefined)
  // The title is kept for this tab, so the notice on leaving can name the thread.
  createEffect(() => {
    const title = view()?.thread.title
    if (title) rememberTitle(opened, title)
  })
  const refetch = () => page.refresh()
  const address = createFileAddress()
  // The controller reads the file the address names, and marks it read when the reader leaves it.
  createEffect(() => {
    const id = address.file()
    if (id) page.openFile(id)
    else page.closeFile()
  })
  const attached = () => view()?.files ?? []
  const files = { look: () => ({ files: attached(), base: "" }), open: address.open }
  // Files the text never names are listed at the end of the page.
  const otherFiles = createMemo(() => unmentioned(view()?.blocks ?? [], attached()))
  const [stage, setStage] = createSignal<HTMLDivElement>()
  createEffect(() => {
    const { phase } = opening()
    if (shellDrawsLoader() && (phase === "failed" || phase === "offline")) {
      onNative(() => tell("page.failed"))
    }
  })
  const actions = pageActions(drafts)
  // Whether the page is open under the fold. Closed by default; a new send closes it again.
  const [open, setOpen] = createSignal(false)
  let composerBox: HTMLElement | undefined
  const inDesk = useContext(InDesk)
  // Commenting: the discussion open in the popover; a finger taps a block to start.
  const coarse = useCoarse()
  const ui = createPageUi(
    page,
    createMemo(() => controller.snapshot().open),
  )
  const keyboard = keyboardInset()
  // This thread's Home row, when this device has one: the page's top while it opens (openingHead).
  const row = createMemo(() => {
    const h = home()
    return h ? [...h.home, ...(h.away ?? [])].find((e) => e.thread.id === props.id) : undefined
  })
  const openingTop = createMemo(() => openingHead(row()))
  // The threads this page walks through: Home's, under the session filter, in Home's order.
  const visible = createMemo(() => {
    const h = home()
    if (!h) return []
    const only = panelSession()
    const picked = only === null ? chosenSessions() : [only]
    return filterEntries([...h.home, ...(h.away ?? [])], picked)
  })
  // Previous and next follow the walk (core walk.ts), which a page load keeps in the tab.
  const walk = createWalk(tabStorage)
  const around = createMemo(() =>
    home() ? walk.neighbours(props.id, visible()) : { previous: null, next: null },
  )
  const next = createMemo(() => nextThread(visible(), around().next))
  // Said on the page while it narrows the queue; the panel and the desk's list say their own.
  const filtered = () => {
    const picked = inDesk || panelSession() !== null ? [] : chosenSessions()
    return picked.length > 0 ? sessionNames(picked, home()?.sessions ?? []) : ""
  }
  const showAll = () => {
    storage.set(FILTER_KEY, "[]")
    history.replaceState(
      history.state,
      "",
      `${location.pathname}${searchWith(location.search, [])}${location.hash}`,
    )
    filterChanged()
  }
  // Blocks that arrived or changed while this page was open, for the arrival motion (1.2 s).
  const [arrivals, setArrivals] = createSignal<Record<string, "new" | "updated">>({})
  const versions = new Map<string, number>()
  // What changed since the user last read the page (changes.ts).
  const [listOpen, setListOpen] = createSignal(false)
  // The thread title has scrolled away: the bar shows it.
  const [past, setPast] = createSignal(false)
  const changes = createChanges(
    page.changes,
    // A list, a comment or the phone's comment sheet hides the page.
    () => listOpen() || (coarse() && (!!ui.open() || !!drafts.state().compose)),
  )
  // Removed blocks share a line after the block they followed; null is the top of the page.
  const removedAfter = (id: string | null) => {
    const shown = new Set(view()?.blocks.map((b) => b.id))
    return Object.values(changes.marks()).filter((m) => {
      if (m.kind !== "removed") return false
      const after = m.after && shown.has(m.after) ? m.after : null
      return after === id
    })
  }
  if (inDesk) sent = sendAndNext(props.id, () => void page.send())
  // What is on its way, the blocks with that counted as answered, and what needs you here in page
  // order (the edge navigator, C18): all the controller's.
  const sends = createMemo(() => controller.snapshot().sends)
  const settled = createMemo(() => controller.snapshot().blocks)
  const attention = createMemo(() => controller.snapshot().attention)
  const dropped = () => dropNotice(props.id)
  // Blocks are split into runs: those that need you stay out of the fold, the rest fold.
  const needsYou = (block: BlockView) =>
    pendingCount(settled().find((b) => b.id === block.id) ?? block) > 0
  // A finished page is read only: nothing needs you, so every block folds under the Finished card.
  const isFinished = () => view()?.thread.state === "finished"
  // A block the user is done with leaves the page and is listed at its end. A finished page shows
  // every block: it takes no closes.
  const isDone = (block: BlockView) =>
    view()?.thread.state !== "finished" && isClosed(block, actions.closeDraft?.(block))
  // While the agent works, the work list and questions stay in view and the rest folds (working-view).
  const working = () => {
    const v = view()
    return !!v && !isFinished() && pageWorking(v)
  }
  const segments = () =>
    workSegments(
      view()?.blocks.filter((b) => b.id !== "finished" && !isDone(b)) ?? [],
      // Running work stays in view too: it is what is new while you wait.
      (b) => !isFinished() && (needsYou(b) || !!b.work),
      working(),
    )
  // Whether any question or action waits on the user: the work card then drops "Nothing for you".
  const asking = () => openHere() > 0

  const noListener = () => onlyNoListener(sends())

  // The Sent card's phase: hold, waiting or failed while a send is pending; receipt after the agent
  // has written; null when there is nothing to show.
  const phase = (): SentPhase | null => sentPhase(sends())
  const pendingPhase = (): Exclude<SentPhase, "receipt"> | null => {
    const p = phase()
    return p === "receipt" ? null : p
  }
  // The page folds under the Sent card while a send is held or waiting (not while one failed: its
  // items are shown, and the agent never got them), and under a Finished card.
  const foldable = () => {
    const p = pendingPhase()
    return p === "hold" || p === "waiting" || view()?.thread.state === "finished" || working()
  }
  const sending = createMemo(() => controller.snapshot().sending)
  const sendError = createMemo(() => controller.snapshot().error)
  const unsent = createMemo(() => controller.snapshot().unsent)
  // Steps through the pending comments, opening each where it is.
  let lastPending: string | null = null
  const showPending = () => {
    const comment = nextPending(drafts.state().comments, lastPending)
    if (!comment || drafts.state().compose) return
    lastPending = comment.id
    if (isFileId(comment.block)) {
      address.open(comment.block)
      ui.setOpen(commentPlace(comment, view()?.blocks ?? []))
      return
    }
    document.dispatchEvent(new window.CustomEvent(REVEAL, { detail: comment.block }))
    ui.setOpen(commentPlace(comment, view()?.blocks ?? []))
    document.getElementById(`block-${comment.block}`)?.scrollIntoView?.({ block: "start" })
  }
  // A closed comment box lets go of its quote's highlight.
  createEffect(() => {
    if (!drafts.state().compose) ui.setQuoteRange(null)
  })
  // Opens the fold when the navigator, or anything else, asks to show a block under it.
  onMount(() => {
    const reveal = () => setOpen(true)
    document.addEventListener(REVEAL, reveal)
    onCleanup(() => document.removeEventListener(REVEAL, reveal))
  })

  createEffect(
    on(view, (v) => {
      if (!v) return
      const fresh: Record<string, "new" | "updated"> = {}
      const loading = versions.size === 0
      for (const b of v.blocks) {
        const before = versions.get(b.id)
        if (before === undefined) {
          if (!loading) fresh[b.id] = "new"
        } else if (b.version > before) fresh[b.id] = "updated"
        versions.set(b.id, b.version)
      }
      if (Object.keys(fresh).length === 0) return
      setArrivals(fresh)
      setTimeout(() => setArrivals({}), 1200)
    }),
  )

  // A page opened by putting the last one away carries its Undo.
  onMount(() => showCarried(() => void refetchHome()))
  onMount(() => {
    // Shift+N (or ]) goes to the next thread that needs you.
    const key = (e: KeyboardEvent) => {
      const target = next()
      // On the desk, ] shows or hides the details; Shift+N still goes to the next thread.
      if (shortcutFor(e) !== "thread" || !target || address.file()) return
      if (inDesk && e.key === "]") return
      e.preventDefault()
      goTo(pageHref(target.id))
    }
    document.addEventListener("keydown", key)
    onCleanup(() => document.removeEventListener("keydown", key))
  })

  // # links and footnotes open the section they point into, on arrival too.
  onMount(() => onCleanup(watchAnchors()))
  let arrived = false
  createEffect(
    on(view, (v) => {
      if (!v || arrived) return
      arrived = true
      queueMicrotask(() => revealElement(location.hash.slice(1)))
    }),
  )

  // A notice when drafts were dropped. A send that was not delivered shows on the Sent card instead.
  createEffect(
    on(dropped, (count) => {
      if (count === 0) return
      notify({ text: dropNoticeText(count) })
      dismissDropNotice(props.id)
    }),
  )

  const problems = createMemo(() => controller.snapshot().problems)
  // The page's own send was refused; a shell says its own.
  const refusedNow = () => !shell() && Object.keys(problems().blocks).length > 0

  const send = () => {
    sentFrom = window.scrollY
    return page.send()
  }
  // Everything is back: where you were, too.
  const undone = () => {
    void refetch()
    setTimeout(() => window.scrollTo?.(0, sentFrom))
  }
  const undo = async (send: string) => {
    await page.undo(send)
    undone()
  }
  // Sends every undelivered send again. Their items stay on the page.
  const retry = async () => {
    await page.retry()
    void refetch()
  }

  // The bottom bar's one primary action (bar.ts): what is still open here, what is staged, and
  // whether another thread needs you decide it.
  const openHere = () =>
    attention().filter((i) => i.kind === "question" || i.kind === "action" || i.kind === "message")
      .length
  const model = createMemo(() =>
    composerModel({
      open: openHere(),
      counts: drafts.counts(),
      finished: view()?.thread.state === "finished",
      failed: (pendingPhase() === "failed" && !noListener()) || sends().some((s) => s.unsent),
      sent: replied(sends()) && !sends().some((s) => s.unsent),
      next: next(),
      clear: attention().length === 0,
    }),
  )
  const answerFirst = () => {
    const first = attention().find(
      (i) => i.kind === "question" || i.kind === "action" || i.kind === "message",
    )
    if (first) jumpToBlock(first.block, first.question)
  }

  return (
    <>
      <Show when={!shellDrawsLoader()}>
        <PageLoader
          id={props.id}
          title={knownTitle(props.id)}
          stage={stage()}
          headKey={JSON.stringify(openingTop() ?? null)}
          opening={opening()}
          onRetry={page.retryOpening}
        />
      </Show>
      {/* The panel has one session to show, and its bar holds the full view instead. */}
      <Show when={panelSession() === null}>
        <ActivityDot entries={() => home()?.home ?? []} />
      </Show>
      <PictureSizesContext.Provider value={() => view()?.sizes}>
        <Show
          when={view()}
          fallback={
            // The same shell as the loaded page, so the title, status and line keep their places. The
            // loader draws in the sheet, where the content will be.
            <>
              <PageBar
                head={openingTop()?.head ?? null}
                title={row()?.thread.title ?? ""}
                past={false}
                around={around()}
                menu={null}
              />
              <div class="thread-top">
                <FilterStrip
                  names={filtered()}
                  alone={!!home() && !around().previous && !around().next}
                  onClear={showAll}
                />
                <div class="page-single">
                  <div class="page-column min-w-0">
                    <ThreadHead
                      thread={row()?.thread ?? null}
                      title={knownTitle(props.id)}
                      head={openingTop()?.head ?? null}
                      note={row()?.latestNote ?? undefined}
                      stale={row()?.stale ?? null}
                      finishedAt={null}
                      words
                      onPast={() => {}}
                    />
                  </div>
                </div>
              </div>
              <div class="thread-sheet page-single pb-6">
                <div class="page-column min-w-0">
                  <div ref={setStage} class="mt-3.5" />
                </div>
              </div>
            </>
          }
        >
          {(v) => {
            const head = () => pageHead(v(), sends())
            const finished = () => v().thread.state === "finished"
            const receipt = () => sends().find((s) => s.ackedAt)
            const foldWhen = () => {
              const first = pendingSends(sends())[0]
              const at = first ? (first.sentAt ?? first.at) : v().thread.updatedAt
              return clock(at)
            }
            // Blocks under the Finished card: all of them, folded until the card's last row opens them.
            const folded = () =>
              segments().reduce((n, run) => n + (run.fold ? run.blocks.length : 0), 0)
            const removedLine = (after: string | null) => (
              <Show when={!finished() && removedAfter(after).length > 0}>
                <RemovedLine
                  thread={props.id}
                  marks={removedAfter(after)}
                  assetUrl={assetUrl(props.id)}
                  onUnread={(ids) => changes.markUnread(...ids)}
                />
              </Show>
            )
            const frame = (block: BlockView) => (
              <>
                <div class="empty:hidden">
                  <BlockFrame
                    thread={props.id}
                    block={block}
                    assetUrl={assetUrl(props.id)}
                    actions={actions}
                    drafts={drafts}
                    ui={ui}
                    coarse={coarse()}
                    shellBox={shellBox()}
                    error={problems().blocks[block.id]}
                    mark={finished() || block.work ? undefined : changes.marks()[block.id]}
                    readOnly={finished() || !!block.work}
                    stopped={!!v().stopped}
                    arrival={arrivals()[block.id]}
                    onUnread={() => changes.markUnread(block.id)}
                  />
                </div>
                {removedLine(block.id)}
              </>
            )
            // Neighbouring WorkInProgress blocks sit in one work card: its head, then one row each.
            // Read lazily, inside the list, so a page change does not rebuild the blocks.
            const stacked = (blocks: () => BlockView[]) => (
              <For each={workCards(blocks())}>
                {/* Untracked: a block's frame is built once and keeps its own state, not rebuilt
                    when the page changes. */}
                {(item) =>
                  untrack(() =>
                    isRun(item) ? (
                      <section class="work-card">
                        <WorkHead
                          thread={v().thread}
                          titles={item.run.map(workTitle)}
                          stopped={v().stopped}
                          nudge={v().nudges.at(-1) ?? null}
                          asking={asking()}
                          onNudged={() => void refetch()}
                        />
                        <For each={item.run}>{(block) => frame(block)}</For>
                      </section>
                    ) : (
                      frame(item)
                    ),
                  )
                }
              </For>
            )
            return (
              <>
                {/* The bar sticks at the top, tinted. Below it the top is tinted too, and the page is a
                    white sheet over that (DESIGN.md). */}
                <PageBar
                  head={head()}
                  title={v().thread.title}
                  past={past()}
                  around={around()}
                  menu={
                    <ShelfButton
                      thread={v().thread}
                      head={head()}
                      reread={() => void refetch()}
                      chat={v().session?.title ?? null}
                      pinned={v().pinned}
                      next={next()?.id ?? null}
                    />
                  }
                />
                <div class="thread-top">
                  <FilterStrip
                    names={filtered()}
                    alone={!!home() && !around().previous && !around().next}
                    onClear={showAll}
                  />
                  <div class="page-single">
                    <div class="page-column min-w-0">
                      <ThreadHead
                        thread={v().thread}
                        head={head()}
                        note={v().notes[0]}
                        stale={v().stale}
                        finishedAt={finished() ? finishedAt(v().thread, v().events) : null}
                        words={!pendingPhase() && !finished()}
                        onPast={setPast}
                      />
                      <Show when={!finished() && (v().stale || v().undelivered.length > 0)}>
                        <div class="mt-3 flex flex-wrap items-center gap-2.5">
                          <Show when={!v().stopped && v().stale}>
                            {(stale) => (
                              <NudgeButton
                                thread={props.id}
                                stale={stale()}
                                nudge={v().nudges.at(-1) ?? null}
                              />
                            )}
                          </Show>
                          <Show when={v().undelivered.length > 0}>
                            <span class="text-small text-muted-foreground">
                              {onlyUnread(sends())
                                ? "No agent has read your items yet. They are kept here."
                                : noListener()
                                  ? "No agent is listening. Your items are kept here and arrive when one subscribes."
                                  : "Not delivered: no session to wake. Your items are kept here."}
                            </span>
                          </Show>
                        </div>
                      </Show>
                    </div>
                  </div>
                </div>
                <div
                  class="thread-sheet page-single pb-6"
                  classList={{ "opening-in": opening().shown }}
                >
                  <div class="page-column min-w-0">
                    <FilesContext.Provider value={files}>
                      <div class="flex flex-col gap-8">
                        <Show when={pendingPhase()}>
                          {(p) => (
                            <SentCard
                              sends={sends()}
                              blocks={v().blocks}
                              phase={p()}
                              retry={controller.snapshot().retry}
                              error={controller.snapshot().error}
                              onRetry={() => (shell() ? tell("sent.retry") : void retry())}
                              onEdit={(send) =>
                                shell() ? tell("sent.undo", { send }) : void undo(send)
                              }
                            />
                          )}
                        </Show>
                        <Show when={!finished() && phase() === "receipt" && receipt()}>
                          {(send) => <SentReceipt send={send()} />}
                        </Show>
                        <Show when={finished()}>
                          <FinishCard
                            stampKey={`${v().thread.id}@${finishedAt(v().thread, v().events)}`}
                            took={finishedTook(v().thread, v().events)}
                            result={v().thread.summary || null}
                            count={folded()}
                            open={open()}
                            onToggle={() => setOpen(!open())}
                          />
                        </Show>
                        {removedLine(null)}
                        {/* By position: a re-read makes new runs, and the blocks must stay. */}
                        <Index each={segments()}>
                          {(run) => (
                            <Show
                              when={run().fold && foldable()}
                              fallback={stacked(() => run().blocks)}
                            >
                              <div class="flex flex-col">
                                {/* A finished page opens its blocks from the FinishCard's last row. */}
                                <Show when={!finished()}>
                                  <FoldRow
                                    open={open()}
                                    count={run().blocks.length}
                                    label={pendingPhase() ? "the page as you sent it" : "the page"}
                                    when={foldWhen()}
                                    quiet={working() && !pendingPhase()}
                                    onToggle={() => setOpen(!open())}
                                  />
                                </Show>
                                <FoldBody open={open()}>
                                  <div class="flex flex-col gap-8">
                                    {stacked(() => run().blocks)}
                                  </div>
                                </FoldBody>
                              </div>
                            </Show>
                          )}
                        </Index>
                        <Show when={(view()?.blocks ?? []).some(isDone)}>
                          <DoneList
                            blocks={(view()?.blocks ?? []).filter(isDone)}
                            onReopen={(block) => actions.close?.(block, "reopen")}
                          />
                        </Show>
                      </div>
                      <Show when={otherFiles().length > 0}>
                        <section class="mt-8">
                          <h2 class="text-ui font-semibold text-foreground">Other files</h2>
                          <FileRows files={otherFiles()} />
                        </section>
                      </Show>
                    </FilesContext.Provider>
                    {/* With the shell's comment box open, the dock's fade would cover the piece. */}
                    <div
                      class="dock mt-6 pt-10 pb-5"
                      classList={{ invisible: shellBox() && !!drafts.state().compose }}
                    >
                      {/* An unsent one is the Sent card's to say. */}
                      <Show when={!unsent() && sendError()}>
                        <p class="mb-2 text-small text-destructive">{sendError()}</p>
                      </Show>
                      <Show when={problems().general.length > 0}>
                        <p class="mb-2 text-small text-destructive">
                          {problems().general.join("; ")}
                        </p>
                      </Show>
                      <Show when={refusedNow()}>
                        <p class="mb-2 text-small text-destructive">
                          Nothing was sent. Fix the marked items; your drafts are kept.
                        </p>
                      </Show>
                      <Show when={!finished()}>
                        <ChangesPill
                          changes={changes}
                          blocks={v().blocks}
                          open={listOpen()}
                          onOpen={setListOpen}
                          hidden={keyboard() > 0 || (coarse() && !!drafts.state().compose)}
                        />
                      </Show>
                      <div class="dock-box relative" ref={(el) => (composerBox = el)}>
                        <Show
                          when={!shell()}
                          fallback={
                            <NativePage
                              thread={props.id}
                              page={page}
                              command={controller.command}
                              next={next()}
                              covered={!shellBox() && !!drafts.state().compose}
                              onAnswer={answerFirst}
                              onComments={showPending}
                              onSent={(c) => {
                                if (c.outgoing) {
                                  controller.fromShell({
                                    outgoing: c.outgoing,
                                    gone: c.gone ?? [],
                                  })
                                }
                                setOpen(false)
                              }}
                              onRejected={(rejected) => controller.fromShell({ rejected })}
                            />
                          }
                        >
                          {/* A finger's comment box has the screen and the keyboard. */}
                          <Dock
                            hidden={coarse() && !!drafts.state().compose}
                            drafts={drafts}
                            sending={sending()}
                            model={model()}
                            next={next()}
                            clear={attention().length === 0}
                            finished={v().thread.state === "finished"}
                            onAnswer={answerFirst}
                            onSend={() => void send()}
                            onPending={showPending}
                          />
                        </Show>
                      </div>
                      <Snackbar
                        anchor={() => (address.file() ? undefined : composerBox)}
                        here={props.id}
                        sends={!shell()}
                        onUndone={undone}
                      />
                    </div>
                  </div>
                </div>
                <Show when={shellBox()}>
                  <NativeComments drafts={drafts} ui={ui} />
                </Show>
                <Show when={address.file()}>
                  {(file) => (
                    <FilesContext.Provider value={files}>
                      <Reader
                        thread={props.id}
                        file={file()}
                        files={attached()}
                        open={controller.snapshot().file}
                        actions={actions}
                        drafts={drafts}
                        ui={ui}
                        coarse={coarse()}
                        shellBox={shellBox()}
                        finished={finished()}
                        onClose={address.close}
                        foot={
                          <Show when={!shell() && !finished()}>
                            <ReaderFoot
                              drafts={drafts}
                              sending={sending()}
                              error={sendError()}
                              onPending={showPending}
                              onSend={() => void send()}
                            />
                          </Show>
                        }
                      />
                    </FilesContext.Provider>
                  )}
                </Show>
                <Show when={inDesk}>
                  <PageContext
                    id={props.id}
                    thread={v().thread}
                    head={head()}
                    note={v().notes[0]}
                    stale={v().stale}
                    finishedAt={finished() ? finishedAt(v().thread, v().events) : null}
                    session={v().session}
                    items={attention()}
                    entries={home()?.home ?? []}
                  />
                </Show>
                <NeedsYouSliver
                  items={attention()}
                  finished={finished()}
                  covered={keyboard() > 0 || !!drafts.state().compose || !!ui.open()}
                />
              </>
            )
          }}
        </Show>
      </PictureSizesContext.Provider>
    </>
  )
}
