import {
  Bar, count, Details, Device, Icon, Milestones, Segments, Server, Status, Tone, type View,
} from "./parts"
import type { Thread } from "./threads"

const Chevron = ({ open }: { open: boolean }) => <Icon name={open ? "up" : "down"} size={13} />
const dots = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" · ")

// The finish summary without its second headline: the bar already says Finished.
const Finish = ({ t }: { t: Thread }) => (
  <section className="th-finish">
    <p className="th-lede">{t.note}</p>
    <p className="th-small">{t.leftOpen}</p>
    <p className="th-small">{t.said}</p>
  </section>
)

// As built. `address` is what the feedback's screenshot shows for a server nobody has named.
export const Current = ({ address, ...view }: View & { address?: string }) => {
  const { t } = view
  return (
    <Device
      view={view}
      shell={{
        bar: () => (
          <Bar>
            <Status t={t} />
            <span className="th-under">
              {address ? <span className="th-cut">{address}</span> : <><Server t={t} /> <span className="th-cut">{t.session}</span></>}
            </span>
          </Bar>
        ),
        head: ({ open, toggle }) => (
          <div className="th-now">
            <h1>{t.title}</h1>
            {t.tone === "finished" ? (
              <section className="th-finish">
                <h1>Finished.</h1>
                <p>{t.note}</p>
                <div className="th-strip"><Segments t={t} /><small>{count(t)}</small></div>
                <p className="th-small">{t.leftOpen}</p>
                <p className="th-small">{t.said}</p>
              </section>
            ) : (
              <>
                {t.goal && <p className="th-goal"><b>Goal</b> {t.goal}</p>}
                <div className="th-say"><p className="th-note">{t.note}</p><p className="th-small">{t.said}</p></div>
                {t.milestones.length > 0 && (
                  <button type="button" className="th-strip" onClick={toggle}>
                    {open ? <b>{count(t)} reached</b> : <Segments t={t} />}
                    <small className={open ? "end" : ""}>{open ? "Hide" : count(t)}</small>
                    <Chevron open={open} />
                  </button>
                )}
                {open && <Milestones t={t} />}
              </>
            )}
          </div>
        ),
      }}
    />
  )
}

// A: the note stays under the title. The rest folds into one small line that opens in place.
export const OneLine = (view: View) => {
  const { t } = view
  return (
    <Device
      view={view}
      shell={{
        bar: ({ past }) => (
          <Bar>
            <Status t={t} />
            {past && <span className="th-under th-ink"><span className="th-cut">{t.title}</span></span>}
          </Bar>
        ),
        head: ({ open, toggle }) => (
          <>
            <h1>{t.title}</h1>
            <button type="button" className="th-line" aria-expanded={open} onClick={toggle}>
              <span className="th-note">{t.note}</span>
              <span className="th-meta">
                {t.milestones.length > 0 && <Segments t={t} small />}
                {dots(count(t), t.tone === "finished" ? `${t.time}, ${t.took}` : t.time)}
                <Chevron open={open} />
              </span>
            </button>
            {open && <div className="th-inline"><Details t={t} /></div>}
          </>
        ),
      }}
    />
  )
}

// B: the title moves into the bar and the page opens on its content.
export const TitleBar = (view: View) => {
  const { t } = view
  return (
    <Device
      view={view}
      shell={{
        bar: ({ open, toggle }) => (
          <Bar queue={!!view.pad}>
            <button type="button" className="th-hold" aria-expanded={open} onClick={toggle}>
              <span className="th-name">{t.title}</span>
              <span className="th-row">
                <Status t={t} />
                <span className="th-small">{count(t)}</span>
                <Chevron open={open} />
              </span>
            </button>
          </Bar>
        ),
        head: () => (t.tone === "finished" ? <Finish t={t} /> : null),
        over: () => (
          <div className="th-drop">
            <h1>{t.title}</h1>
            <Details t={t} note />
          </div>
        ),
      }}
    />
  )
}

const RING = { r: 13, c: 2 * Math.PI * 13 }
function Ring({ t }: { t: Thread }) {
  const n = t.milestones.length
  if (!n) return null
  const gap = n > 1 ? 6 : 0
  const part = RING.c / n
  return (
    <span className="th-ring">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        {t.milestones.map((m, i) => (
          <circle
            key={m.text}
            className={m.mark}
            cx="16"
            cy="16"
            r={RING.r}
            fill="none"
            strokeWidth={m.mark === "ahead" ? 2.5 : 4}
            strokeLinecap="round"
            strokeDasharray={`${part - gap} ${RING.c - part + gap}`}
            strokeDashoffset={-(i * part + gap / 2)}
            transform="rotate(-90 16 16)"
          />
        ))}
      </svg>
      <Tone t={t} />
    </span>
  )
}

// C: the bar's middle becomes one button with a ring. It opens a card; the page keeps its title.
export const RingBar = (view: View) => {
  const { t } = view
  return (
    <Device
      view={view}
      shell={{
        bar: ({ past, open, toggle }) => (
          <Bar>
            <button type="button" className="th-hold ring" aria-expanded={open} onClick={toggle}>
              <Ring t={t} />
              <span className="th-two">
                {t.milestones.length ? (
                  <span className={`th-status ${t.tone}`}><span className="th-cut">{t.status}</span></span>
                ) : (
                  <Status t={t} />
                )}
                <span className={`th-row th-small ${past ? "th-ink" : ""}`}>
                  <span className="th-cut">{past ? t.title : count(t) || t.time}</span>
                  <Chevron open={open} />
                </span>
              </span>
            </button>
          </Bar>
        ),
        head: () => (
          <>
            <h1>{t.title}</h1>
            {t.tone === "finished" && <Finish t={t} />}
          </>
        ),
        over: () => (
          <div className="th-card">
            <Details t={t} note />
          </div>
        ),
      }}
    />
  )
}

// D: status leaves the top. It sits on the reply bar and grows upwards.
export const Tray = (view: View) => {
  const { t } = view
  return (
    <Device
      view={view}
      shell={{
        bar: ({ past }) => <Bar>{past && <span className="th-name">{t.title}</span>}</Bar>,
        head: () => (
          <>
            <h1>{t.title}</h1>
            {t.tone === "finished" && <Finish t={t} />}
          </>
        ),
        over: () => null,
        tray: ({ open, toggle }) => (
          <>
            <button type="button" className="th-tray" aria-expanded={open} onClick={toggle}>
              <span className="th-row">
                <Status t={t} />
                <span className="th-small end">{dots(count(t), t.time)}</span>
                <Icon name={open ? "down" : "up"} size={13} />
              </span>
              {t.tone !== "finished" && <span className="th-cut">{t.note}</span>}
            </button>
            {open && <Details t={t} />}
          </>
        ),
      }}
    />
  )
}
