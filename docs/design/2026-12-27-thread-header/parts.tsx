// What every layout shares: the phone, its bar, the page under the header and the reply bar.
import { type ReactNode, useLayoutEffect, useRef, useState } from "react"
import "./header.css"
import { count, type Thread } from "./threads"

const PATHS = {
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  down: "M6 9l6 6 6-6",
  up: "M6 15l6-6 6 6",
  check: "M5 12.5l4.5 4.5L19 7.5",
}
export function Icon({ name, size = 22 }: { name: keyof typeof PATHS | "more" | "own"; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={size < 18 ? 2.4 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "more" ? (
        [5, 12, 19].map((x) => <circle key={x} cx={x} cy="12" r="1.3" fill="currentColor" />)
      ) : name === "own" ? (
        <path d="M3 4.5h18v11.5H3zM12 16v4M8 20h8" />
      ) : (
        <path d={PATHS[name]} />
      )}
    </svg>
  )
}

export function Tone({ t }: { t: Thread }) {
  if (t.tone === "finished")
    return (
      <span className="th-done">
        <Icon name="check" size={13} />
      </span>
    )
  return <i className={`th-dot ${t.tone}`} />
}

export const Status = ({ t }: { t: Thread }) => (
  <span className={`th-status ${t.tone}`}>
    <Tone t={t} />
    <span className="th-cut">{t.status}</span>
  </span>
)

export const Segments = ({ t, small }: { t: Thread; small?: boolean }) => (
  <span className={`th-segs ${small ? "small" : ""}`} aria-hidden="true">
    {t.milestones.map((m) => (
      <i key={m.text} className={m.mark} />
    ))}
  </span>
)

export const Server = ({ t }: { t: Thread }) => (
  <span className="th-server">
    <Icon name="own" size={14} />
    <span className="th-cut">{t.server.name}</span>
  </span>
)

export const Milestones = ({ t }: { t: Thread }) => (
  <ul className="th-miles">
    {t.milestones.map((m) => (
      <li key={m.text} className={m.mark}>
        {m.mark === "reached" ? <Icon name="check" size={16} /> : <i />}
        <span>{m.text}</span>
        <small>{m.meta}</small>
      </li>
    ))}
  </ul>
)

// Everything the header no longer says at rest. The same in every layout.
export function Details({ t, note }: { t: Thread; note?: boolean }) {
  return (
    <div className="th-details">
      {note && (
        <div>
          <p className="th-note">{t.note}</p>
          <p className="th-small">{t.said}</p>
        </div>
      )}
      {t.goal && (
        <p className="th-goal">
          <b>Goal</b> {t.goal}
        </p>
      )}
      {t.milestones.length > 0 && <Milestones t={t} />}
      <div className="th-where">
        <Server t={t} />
        <span>{t.session}</span>
        {t.server.address && <span className="th-address">{t.server.address}</span>}
      </div>
    </div>
  )
}

type BarProps = { children?: ReactNode; queue?: boolean }
export const Bar = ({ children, queue = true }: BarProps) => (
  <header className="th-bar">
    <button type="button" className="th-glass" aria-label="Back">
      <Icon name="back" />
    </button>
    <div className="th-mid">{children}</div>
    <div className="th-glass">
      {queue && (
        <>
          <button type="button" aria-label="Previous in queue">
            <Icon name="back" />
          </button>
          <button type="button" aria-label="Next in queue">
            <Icon name="next" />
          </button>
        </>
      )}
      <button type="button" aria-label="More">
        <Icon name="more" />
      </button>
    </div>
  </header>
)

export function Dock({ t, tray }: { t: Thread; tray?: ReactNode }) {
  return (
    <footer className={`th-dock ${tray ? "tray" : ""}`}>
      {tray}
      <div className="th-reply">
        {t.tone === "needs" && <span className="th-left">1</span>}
        <span className="th-field">Reply…</span>
        {t.tone === "needs" && <span className="th-cta agent">Answer</span>}
        {t.tone === "agent" && <span className="th-cta agent">Next</span>}
        {t.tone === "finished" && <span className="th-cta agent">Next</span>}
      </div>
    </footer>
  )
}

export function Content({ t }: { t: Thread }) {
  if (t.tone === "finished") return <span className="th-fold">Show the page · 5 blocks</span>
  if (t.tone === "agent")
    return (
      <div className="th-content">
        <p>
          <b>The test fails only between midnight and one.</b> The phone and the server then disagree
          about the date, so the sync looks a day old and is dropped.
        </p>
        <h2>What was compared</h2>
        <ul>
          <li>Tuesday 23:40: passes, both on the same date</li>
          <li>Wednesday 00:15: fails, one day apart</li>
        </ul>
        <p>Next is a run with both clocks set to the same zone.</p>
      </div>
    )
  return (
    <div className="th-content">
      <p>
        <b>Downloads now pick up again after a lost signal</b>, including paused regions, low storage,
        double taps and automatic retry. The list of regions has sizes, progress, delete and undo. A
        review found one bug that lost tiles, and three smaller problems; all four are fixed in{" "}
        <u>PR 23</u>.
      </p>
      <section className="th-ask">
        <h3>Merge PR 23 now, or after the field test?</h3>
        <p className="on">
          <i /> Merge it now <em>Recommended</em>
        </p>
        <p>
          <i /> Wait for the field test
        </p>
      </section>
      <h2>What changed for a walker</h2>
      <ul>
        <li>A region can be paused and picked up on another day</li>
        <li>The app says how much room a region needs before it starts</li>
        <li>Deleting a region can be undone for ten seconds</li>
      </ul>
      <h2>What comes next</h2>
      <p>
        Search still asks the server for place names. The next change keeps a small index with each
        region, about 3 MB for a national park, so names, huts and springs are found without a signal.
      </p>
      <p>
        After that comes the time a large map takes to open. It is 2.4 seconds today on a three year old
        phone.
      </p>
      <h2>How it was tested</h2>
      <p>
        Twelve downloads were cut at a random point and picked up again. All twelve finished, and no tile
        was fetched twice.
      </p>
    </div>
  )
}

export type View = { t: Thread; scrolled?: boolean; open?: boolean; pad?: "tall" | "wide"; edge?: Edge }
// How the header is set apart from the content. Without one, the two run on.
export type Edge = "space" | "rule" | "tint" | "sheet" | "raised"
export type Shell = {
  bar: (s: { past: boolean; open: boolean; toggle: () => void }) => ReactNode
  head: (s: { open: boolean; toggle: () => void }) => ReactNode
  over?: (s: { toggle: () => void }) => ReactNode
  tray?: (s: { open: boolean; toggle: () => void }) => ReactNode
}

// The phone or iPad mini. It scrolls and opens for real; `scrolled` and `open` are where it starts.
export function Device({ view, shell }: { view: View; shell: Shell }) {
  const { t, pad, edge } = view
  const top = useRef<HTMLDivElement>(null)
  const [stuck, setStuck] = useState(!!view.scrolled)
  const list = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(!!view.open)
  const [past, setPast] = useState(!!view.scrolled)
  const toggle = () => setOpen((o) => !o)
  useLayoutEffect(() => {
    if (view.scrolled && list.current) list.current.scrollTop = 330
  }, [view.scrolled])
  return (
    <div className={`th ${pad ? `pad ${pad}` : ""} ${edge ? `edge ${edge}` : ""} ${stuck ? "stuck" : ""}`}>
      <div className="th-clock">
        <span>10:16</span>
        <i />
      </div>
      {pad === "wide" && <Side />}
      <div className="th-pane">
        {shell.bar({ past, open, toggle })}
        <div className={`th-scroll ${shell.tray ? "short" : ""}`} ref={list} onScroll={(e) => {
          const y = e.currentTarget.scrollTop
          setPast(y > 56)
          setStuck(!!top.current && y >= top.current.offsetHeight)
        }}>
          {edge && (
            <div className="th-head" ref={top}>
              <div>{shell.head({ open, toggle })}</div>
            </div>
          )}
          <main>
            {!edge && shell.head({ open, toggle })}
            <Content t={t} />
          </main>
        </div>
        {open && shell.over && (
          <>
            <button type="button" className="th-scrim" aria-label="Close" onClick={toggle} />
            {shell.over({ toggle })}
          </>
        )}
        <Dock t={t} tray={shell.tray?.({ open, toggle })} />
      </div>
    </div>
  )
}

// The list beside the page on an iPad on its side.
const Side = () => (
  <aside className="th-side">
    <h2>
      1 needs you. <em>2 with agent.</em>
    </h2>
    <div className="on">
      <b>Trail maps offline: tile downloads and search</b>
      <span>Downloads work; merge PR 23?</span>
    </div>
    <div>
      <b>Why the sync test fails at night</b>
      <span>Two runs compared; the clocks differ</span>
    </div>
    <div>
      <b>Village hall booking page</b>
      <span>The form saves a booking</span>
    </div>
  </aside>
)

export { count }
