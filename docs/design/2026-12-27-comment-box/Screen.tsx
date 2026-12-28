// A thread's page on an iPhone or iPad mini, with the keyboard up and one of the comment boxes.
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react"
import "./box.css"
import { Dock, InPage, type Look } from "./concepts"
import { Icon } from "./parts"
import { type TargetId, targets } from "./targets"
import { type Box, type Start, useBox } from "./useBox"

type PieceProps = { id: TargetId; box: Box; look: Look; as?: "div" | "li"; children: ReactNode }

function Piece({ id, box, look, as: Tag = "div", children }: PieceProps) {
  const here = box.open && box.target.id === id
  return (
    <Tag className={`cb-piece ${here ? "on" : ""}`} data-piece={id}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: a sketch of the app's own tap */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: a sketch of the app's own tap */}
      <div className="cb-target" onClick={() => box.tap(id)}>
        {children}
      </div>
      {here && look === "place" && <InPage box={box} />}
      {box.added?.at === id && (
        <div className="cb-pending">
          {box.added.spoken ? (
            <span className="cb-say">Writing it down…</span>
          ) : (
            <>
              <small>Pending</small>
              <p>{box.added.text || "1 picture"}</p>
            </>
          )}
        </div>
      )}
    </Tag>
  )
}

function Article({ box, look }: { box: Box; look: Look }) {
  const on = { box, look }
  return (
    <article>
      <h1>Offline maps for long walks</h1>
      <Piece id="short" {...on}>
        <p>{targets.short.words}</p>
      </Piece>
      <Piece id="picture" {...on}>
        <figure>
          <i className="cb-map" />
          <figcaption>{targets.picture.words}</figcaption>
        </figure>
      </Piece>
      <Piece id="long" {...on}>
        <p>
          Downloads now pick up again{" "}
          <span className={box.open && box.target.id === "words" ? "cb-words" : ""}>
            after a lost signal
          </span>
          , including paused regions, low storage and double taps. A review found one bug that lost
          tiles; it is fixed.
        </p>
      </Piece>
      <Piece id="heading" {...on}>
        <h2>{targets.heading.words}</h2>
      </Piece>
      <ul>
        <Piece id="item" as="li" {...on}>
          {targets.item.words}
        </Piece>
        <li>The app says how much room a region needs</li>
        <li>Deleting a region can be undone for ten seconds</li>
      </ul>
      <Piece id="block" {...on}>
        <h2>{targets.block.words}</h2>
        <p>Each try waits twice as long as the last, and never more than a minute.</p>
      </Piece>
      <div className="cb-code">
        <span>let last = 1_000</span>
        <Piece id="code" {...on}>
          <span>{targets.code.words}</span>
        </Piece>
        <span>await sleep(wait)</span>
      </div>
      <Piece id="question" {...on}>
        <section className="cb-ask">
          <h3>{targets.question.words}</h3>
          <p>
            <i /> Merge it now <em>Recommended</em>
          </p>
          <p>
            <i /> Wait for the field test
          </p>
        </section>
      </Piece>
      <h2>What comes next</h2>
      <p>
        Search still asks the server for place names. The next change keeps a small index with each
        region, so names, huts and springs can be found without a signal.
      </p>
      <p>A national park needs about 3 MB for its index. A long trail needs less than one.</p>
    </article>
  )
}

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"]
const Keyboard = () => (
  <div className="cb-kb" aria-hidden="true">
    <div className="guess">
      <span>The</span>
      <span>I</span>
      <span>This</span>
    </div>
    {ROWS.map((row, i) => (
      <div key={row}>
        {i === 2 && <b>⇧</b>}
        {[...row].map((key) => (
          <i key={key}>{key}</i>
        ))}
        {i === 2 && <b>⌫</b>}
      </div>
    ))}
    <div>
      <b>123</b>
      <i className="space">space</i>
      <b>return</b>
    </div>
  </div>
)

export function Screen({ look, pad, ...start }: { look: Look; pad?: boolean } & Start) {
  const box = useBox(start)
  const scroll = useRef<HTMLDivElement>(null)
  const dock = useRef<HTMLDivElement>(null)
  const [away, setAway] = useState(false)
  const [height, setHeight] = useState(0)
  const { id } = box.target
  // The page has the screen down to the box; the target sits just above it.
  const piece = () =>
    scroll.current?.querySelector<HTMLElement>(`[data-piece="${id === "words" ? "long" : id}"]`)
  const see = (flash: boolean) => {
    const el = piece()
    if (!(el && scroll.current)) return
    const gap = el.getBoundingClientRect().bottom - scroll.current.getBoundingClientRect().bottom
    scroll.current.scrollBy({ top: gap + 14, behavior: flash ? "smooth" : "instant" })
    if (flash) el.animate([{ filter: "brightness(.86)" }, { filter: "none" }], 900)
  }
  const watchTarget = () => {
    const at = piece()?.getBoundingClientRect()
    const page = scroll.current?.getBoundingClientRect()
    if (at && page) setAway(at.bottom < page.top + 24 || at.top > page.bottom - 24)
  }
  useLayoutEffect(() => {
    const measure = () => setHeight(dock.current?.offsetHeight ?? 0)
    const watch = new ResizeObserver(measure)
    if (dock.current) watch.observe(dock.current)
    measure()
    return () => watch.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (!away) see(false)
  }, [height, id, box.open, box.text])
  useEffect(() => {
    if (!start.away) return
    const timer = setTimeout(() => scroll.current?.scrollTo({ top: 1e4 }), 30)
    return () => clearTimeout(timer)
  }, [])
  const typing = box.open && box.mode === "idle"
  return (
    <div className={`cb ${pad ? "pad" : ""} ${typing ? "keys" : ""}`}>
      <div className="cb-clock">
        <span>9:41</span>
        <i />
      </div>
      <header className="cb-bar">
        <span className="cb-round">
          <Icon name="back" />
        </span>
        <span className="cb-status">
          <b>Waiting on you</b>
          <small>Trail Maps</small>
        </span>
        <span className="cb-round two">
          <Icon name="back" />
          <Icon name="next" />
        </span>
      </header>
      <div
        className="cb-scroll"
        ref={scroll}
        onScroll={watchTarget}
        style={{ marginBottom: height }}
      >
        <Article box={box} look={look} />
      </div>
      <footer className="cb-dock" ref={dock}>
        {box.open ? (
          <Dock look={look} box={box} away={away} onSee={() => see(true)} />
        ) : (
          <div className="cb-glass cb-reply">
            <span>Reply…</span>
            <em>Send {box.added && <i>1</i>}</em>
          </div>
        )}
      </footer>
      {typing && <Keyboard />}
    </div>
  )
}

// The box alone on every kind of target, short and long.
const Alone = ({ look, target }: { look: Look; target: TargetId }) => (
  <Dock look={look} box={useBox({ target })} away={false} onSee={() => {}} />
)
export const Targets = ({ look }: { look: Look }) => (
  <div className="cb cb-sheet">
    {(Object.keys(targets) as TargetId[]).map((target) => (
      <Alone key={target} look={look} target={target} />
    ))}
  </div>
)
