// The page from its title down: a tinted top (the title, the words and the milestones line, see
// ThreadHead) and a white sheet over it with the Sent card and the blocks. Blocks that need nothing
// fold away while a send waits and on a finished page. The bar above says the status.
import { onlyNoListener, onlyUnread, sentPhase } from "@threadwrangler/contract"
import {
  finishedAt,
  finishedTook,
  headerServer,
  isClosed,
  isRun,
  type PageSnapshot,
  pageHead,
  pageWorking,
  pendingCount,
  unmentioned,
  workCards,
  workSegments,
  workTitle,
} from "@threadwrangler/core"
import { useEffect, useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { useHub, useStore } from "../ui/hub.tsx"
import { T } from "../ui/kit.tsx"
import { NudgeButton } from "../ui/NudgeButton.tsx"
import { useServers } from "../ui/servers.tsx"
import { color, INSET, sheetShadow } from "../ui/theme.ts"
import { CloseSwipe, swipeToClose } from "./CloseSwipe.tsx"
import { column, SHEET_GAP } from "./column.ts"
import { usePage } from "./context.ts"
import { DoneList } from "./DoneList.tsx"
import { FileRows } from "./FileRows.tsx"
import { FinishCard } from "./FinishCard.tsx"
import { MarkedBlock } from "./Marked.tsx"
import { RemovedLine } from "./Removed.tsx"
import { Receipt, SentCard } from "./Sent.tsx"
import { SpokenNote } from "./SpokenNote.tsx"
import { ThreadHead } from "./ThreadHead.tsx"
import { type } from "./text.ts"
import { WorkHead } from "./Work.tsx"

type Props = {
  snapshot: PageSnapshot
  // Where a block starts, for a jump to it.
  onPlace: (id: string, y: number, parent?: string) => void
  // The bottom of the tinted top, in the page's scroll space: past it the bar shows the title.
  onTop?: (bottom: number) => void
  // Where the sheet starts in the scroll content. Block places are measured inside it.
  onSheet?: (y: number) => void
}

export function PageBody({ snapshot, onPlace, onTop, onSheet }: Props) {
  const { view, blocks, sends, problems, jump } = snapshot
  const [open, setOpen] = useState(false)
  const { page, origin } = usePage()
  const servers = useServers()
  const spoken = useStore(useHub().reply(page.thread).notes).notes
  const newest = sends.at(-1)?.id
  // A new send folds the page again; a jump opens it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new send
  useEffect(() => setOpen(false), [newest])
  useEffect(() => {
    if (jump) setOpen(true)
  }, [jump])
  if (!view) return null
  const { thread } = view
  const finished = thread.state === "finished"
  const head = pageHead(view, sends)
  const phase = sentPhase(sends)
  const waiting = phase === "hold" || phase === "waiting"
  const noListener = onlyNoListener(sends)
  // A spoken comment whose block has gone still shows, so its recording can be dealt with.
  const stray = spoken.filter(
    (n) => ![...blocks, ...(view.files ?? [])].some((b) => b.id === n.place.block),
  )
  const receipt = sends.find((s) => s.ackedAt)
  // A block the user is done with leaves the page and is listed at its end. A finished page takes no
  // closes, so it shows every block.
  const doneNow = (b: (typeof blocks)[number]) =>
    !finished && isClosed(b, snapshot.drafts.closes[b.id])
  const closed = blocks.filter(doneNow)
  // While the agent works, the work card and questions stay in view and the rest folds (working-view).
  const working = !finished && pageWorking({ blocks: view.blocks, stopped: view.stopped })
  // Whether a question or action waits on the user: the work card then drops "Nothing for you".
  const asking = blocks.some((b) => !doneNow(b) && pendingCount(b) > 0)
  const segments = workSegments(
    blocks.filter((b) => b.id !== "finished" && !doneNow(b)),
    (b) => !finished && (pendingCount(b) > 0 || !!b.work),
    working,
  )
  const otherFiles = unmentioned(view.blocks, view.files ?? [])
  const removed = Object.values(snapshot.changes.marks).filter((m) => m.kind === "removed")
  // Removed blocks share a line after the block they followed; null is the top of the page.
  const removedAfter = (after: string | null) => {
    const known = new Set(blocks.map((b) => b.id))
    const marks = finished
      ? []
      : removed.filter((m) => (m.after && known.has(m.after) ? m.after : null) === after)
    if (marks.length === 0) return null
    return (
      <View
        onLayout={(e) => {
          for (const m of marks) onPlace(m.id, e.nativeEvent.layout.y, after ?? "")
        }}
      >
        <RemovedLine marks={marks} />
      </View>
    )
  }
  const card = !!(phase && (phase !== "receipt" || receipt))
  // A block that opens with a heading brings the heading's own space with it.
  const top = (block: (typeof blocks)[number]) => {
    if (card || block !== blocks[0]) return null
    return block.tree.children?.[0]?.type === "heading" ? styles.firstHeading : styles.first
  }
  // One block's view. Inside a work card the card gives its space, so the block adds none.
  const blockView = (block: (typeof blocks)[number], inCard: boolean) => (
    <View
      key={block.id}
      style={[inCard ? null : styles.block, inCard ? null : top(block)]}
      onLayout={(e) => onPlace(block.id, e.nativeEvent.layout.y)}
    >
      {swipeToClose(block, finished) ? (
        <CloseSwipe block={block}>
          <MarkedBlock
            block={block}
            {...(problems.blocks[block.id] ? { error: problems.blocks[block.id] } : {})}
          />
        </CloseSwipe>
      ) : (
        <MarkedBlock
          block={block}
          {...(problems.blocks[block.id] ? { error: problems.blocks[block.id] } : {})}
        />
      )}
      {removedAfter(block.id)}
    </View>
  )
  // Neighbouring work rows sit in one card, with its head over them.
  const draw = (list: typeof blocks) =>
    workCards(list).map((item) =>
      isRun(item) ? (
        <View key={item.run[0]?.id} style={[styles.block, styles.workCard]}>
          <WorkHead
            count={item.run.length}
            stopped={view.stopped}
            asking={asking}
            titles={item.run.map(workTitle)}
          />
          {item.run.map((block) => blockView(block, true))}
        </View>
      ) : (
        blockView(item, false)
      ),
    )
  return (
    <>
      <View
        style={styles.top}
        onLayout={(e) => onTop?.(e.nativeEvent.layout.y + e.nativeEvent.layout.height)}
      >
        {/* The tint goes on above the page, for a pull past its top. */}
        <View style={styles.above} />
        <View style={[column, styles.head]}>
          <ThreadHead
            thread={thread}
            head={head}
            note={view.notes[0]}
            stale={view.stale}
            finishedAt={finished ? finishedAt(thread, view.events) : null}
            words={(!phase || phase === "receipt") && !finished}
            server={headerServer(
              servers.entries.map((e) => ({
                origin: e.server.origin,
                name: e.server.name,
                label: e.label.name,
              })),
              origin,
            )}
          />
          {!finished && !view.stopped && view.stale && (
            <NudgeButton
              thread={thread.id}
              stale={view.stale}
              nudge={view.nudges.at(-1) ?? null}
              onDone={() => void page.refresh()}
            />
          )}
          {!finished && view.undelivered.length > 0 && (
            <T style={[type.small, type.muted, styles.summary]}>
              {onlyUnread(sends)
                ? "No agent has read your items yet. They are kept here."
                : noListener
                  ? "No agent is listening. Your items are kept here and arrive when one subscribes."
                  : "Not delivered: no session to wake. Your items are kept here."}
            </T>
          )}
        </View>
      </View>
      {/* The tint runs on behind the sheet's rounded corners. */}
      <View style={styles.behind} onLayout={(e) => onSheet?.(e.nativeEvent.layout.y)}>
        <View style={styles.sheet}>
          <View style={[column, styles.body]}>
            {card && (
              <View style={styles.cards}>
                {phase && phase !== "receipt" && (
                  <SentCard sends={sends} blocks={view.blocks} phase={phase} />
                )}
                {!finished && phase === "receipt" && receipt && <Receipt send={receipt} />}
              </View>
            )}
            {finished && (
              <View style={styles.finish}>
                <FinishCard
                  stampKey={`${thread.id}@${finishedAt(thread, view.events)}`}
                  took={finishedTook(thread, view.events)}
                  result={thread.summary || null}
                  count={segments.reduce((n, run) => n + (run.fold ? run.blocks.length : 0), 0)}
                  open={open}
                  onToggle={() => setOpen(!open)}
                />
              </View>
            )}
            {/* A removed block at the top has no block to sit under. */}
            <View onLayout={(e) => onPlace("", e.nativeEvent.layout.y)}>{removedAfter(null)}</View>
            {/* Every block is a child of one list, so its place is measured from the same top. */}
            {segments.map((run) => {
              // A finished page's folded blocks open from the FinishCard's last row.
              if (run.fold && finished && !open) return null
              if (run.fold && (waiting || working) && !open) {
                const quiet = working && !waiting
                return (
                  <Pressable
                    key={run.blocks[0]?.id}
                    accessibilityRole="button"
                    onPress={() => setOpen(true)}
                    style={quiet ? styles.quietFold : styles.fold}
                  >
                    <T style={[type.small, type.muted]}>
                      {quiet
                        ? "Show the page"
                        : `Show the page as you sent it · ${run.blocks.length} ${run.blocks.length === 1 ? "block" : "blocks"}`}
                    </T>
                  </Pressable>
                )
              }
              return draw(run.blocks)
            })}
            {closed.length > 0 && (
              <DoneList blocks={closed} onReopen={(block) => page.closeBlock(block, "reopen")} />
            )}
            {stray.map((note) => (
              <SpokenNote key={note.id} note={note} />
            ))}
            {otherFiles.length > 0 && (
              <View style={styles.block}>
                <T accessibilityRole="header" style={type.strong}>
                  Other files
                </T>
                <FileRows files={otherFiles} />
              </View>
            )}
          </View>
        </View>
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  top: { backgroundColor: color.side },
  above: {
    position: "absolute",
    bottom: "100%",
    left: 0,
    right: 0,
    height: 1000,
    backgroundColor: color.side,
  },
  // The title lines up with the sheet's text.
  head: { paddingTop: 16, paddingBottom: 20, paddingHorizontal: INSET + SHEET_GAP },
  behind: { flexGrow: 1, backgroundColor: color.side },
  sheet: {
    flexGrow: 1,
    marginHorizontal: SHEET_GAP,
    backgroundColor: color.background,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    ...sheetShadow,
  },
  body: { maxWidth: column.maxWidth - 2 * SHEET_GAP, paddingTop: 24, paddingBottom: 48 },
  summary: { marginTop: 8 },
  finish: { marginBottom: 8 },
  block: { marginTop: 24 },
  cards: { marginBottom: 4 },
  first: { marginTop: 16 },
  firstHeading: { marginTop: 2 },
  // The work card: one thin border, as the page's other cards have.
  workCard: {
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: 18,
    paddingHorizontal: 16,
  },
  quietFold: { alignSelf: "flex-start", minHeight: 40, justifyContent: "center", marginTop: 20 },
  fold: {
    alignSelf: "center",
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 16,
    marginVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: color.border,
  },
})
