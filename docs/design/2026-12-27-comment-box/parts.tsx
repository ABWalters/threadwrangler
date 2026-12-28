// What every concept shares: icons, the words of the target, and the pieces of the writing row.
import { type ReactNode, useLayoutEffect, useRef } from "react"
import { type Kind, kindWord, type Target } from "./targets"
import type { Box } from "./useBox"

const PATHS = {
  close: "M6 6l12 12M18 6L6 18",
  plus: "M12 4.5v15M4.5 12h15",
  mic: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6",
  up: "M12 19V5M6 11l6-6 6 6",
  down: "M12 5v14M6 13l6 6 6-6",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  pencil: "M4 20l1-4L16.5 4.5l3 3L8 19zM14.5 6.5l3 3",
  text: "M4 6h16M4 12h16M4 18h9",
  heading: "M6 5v14M18 5v14M6 12h12",
  item: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  code: "M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5",
  picture: "M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.5L20 17",
  question:
    "M9 9a3 3 0 1 1 4.4 2.7c-.9.5-1.4 1-1.4 2.1M12 17.5h.01M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z",
  block: "M4 5h16v6H4zM4 15h16v4H4z",
  words: "M9 4h6M9 20h6M12 4v16",
} satisfies Record<Kind | string, string>
export type IconName = keyof typeof PATHS

export const Icon = ({ name, size = 20, w = 2 }: { name: IconName; size?: number; w?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={w}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={PATHS[name]} />
  </svg>
)

// The target in one line: a mark for its kind, then its own words. Only words the user chose are in
// quote marks.
export const Says = ({ target, editing }: { target: Target; editing?: boolean }) => (
  <>
    {editing ? (
      <Icon name="pencil" size={14} />
    ) : target.picture ? (
      <i className="cb-mini" />
    ) : (
      <Icon name={target.kind} size={14} />
    )}
    <span className={`cb-cut ${target.kind === "code" ? "mono" : ""}`}>
      {editing && <b>Edit · </b>}
      {target.kind === "words" ? `“${target.words}”` : target.words}
    </span>
  </>
)

export const Quote = (props: { box: Box; onSee: () => void; className?: string }) => (
  <button
    type="button"
    className={`cb-quote ${props.className ?? ""}`}
    aria-label={`Show the ${kindWord[props.box.target.kind]}: ${props.box.target.words}`}
    onClick={props.onSee}
  >
    <Says target={props.box.target} editing={props.box.editing} />
  </button>
)

export const Close = ({ box, size = 12 }: { box: Box; size?: number }) => (
  <button type="button" className="cb-close" aria-label="Close the comment box" onClick={box.close}>
    <Icon name="close" size={size} w={2.6} />
  </button>
)

export const Tool = (props: {
  icon: IconName
  label: string
  size?: number
  onPress: () => void
}) => (
  <button type="button" className="cb-tool" aria-label={props.label} onClick={props.onPress}>
    <Icon name={props.icon} size={props.size ?? 20} />
  </button>
)

// Six lines, then it scrolls to its end.
export function Field({ box, placeholder }: { box: Box; placeholder: string }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const fit = () => {
      const el = ref.current
      if (!el) return
      el.style.height = "0"
      el.style.height = `${el.scrollHeight}px`
      el.scrollTop = el.scrollHeight
    }
    fit()
    void document.fonts.ready.then(fit)
  }, [box.text])
  return (
    <div className="cb-field">
      <textarea
        ref={ref}
        rows={1}
        value={box.text}
        aria-label="Your comment"
        placeholder={placeholder}
        onChange={(e) => box.type(e.target.value)}
      />
      {!box.text && <i className="cb-caret" />}
    </div>
  )
}

export const Thumbs = ({ box }: { box: Box }) =>
  box.pictures === 0 ? null : (
    <div className="cb-thumbs">
      {Array.from({ length: box.pictures }, (_, i) => (
        <button type="button" key={i} aria-label="Remove picture" onClick={box.dropPicture}>
          <i className={`cb-pic p${i % 2}`} />
          <em>
            <Icon name="close" size={9} w={3} />
          </em>
        </button>
      ))}
    </div>
  )

const WAVE = Array.from({ length: 90 }, (_, i) =>
  Math.round(4 + 20 * Math.abs(Math.sin(i * 1.7) * Math.sin(i * 0.31 + 0.4))),
)
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`

export const Voice = ({ box, end }: { box: Box; end?: ReactNode }) =>
  box.mode === "writing" ? (
    <div className="cb-row">
      <span className="cb-say">Writing it down…</span>
      <i className="cb-spin" />
    </div>
  ) : (
    <div className="cb-row">
      <button
        type="button"
        className="cb-tool"
        aria-label="Discard recording"
        onClick={box.discard}
      >
        <Icon name="close" size={16} />
      </button>
      <span className="cb-wave">
        {WAVE.map((height, i) => (
          <i key={i} style={{ height }} />
        ))}
      </span>
      <span className="cb-time">{clock(box.seconds)}</span>
      <button
        type="button"
        className="cb-tool"
        aria-label="Stop and write the text"
        onClick={box.stop}
      >
        <i className="cb-stop" />
      </button>
      {end}
    </div>
  )

// 34 pt to look at, 44 pt to touch. It holds the comment, so it says Add and never shows an arrow.
export const Add = ({ box }: { box: Box }) =>
  box.ready ? (
    <button type="button" className="cb-add" onClick={box.add}>
      <span>{box.editing ? "Save" : "Add"}</span>
    </button>
  ) : null

// Plus, the words, mic, Add: one row, or the recording in its place.
export const Writing = ({ box, placeholder }: { box: Box; placeholder: string }) =>
  box.mode !== "idle" ? (
    <Voice box={box} end={<Add box={box} />} />
  ) : (
    <div className="cb-row">
      <Tool icon="plus" label="Add a picture" onPress={box.addPicture} />
      <Field box={box} placeholder={placeholder} />
      <Tool icon="mic" label="Dictate" onPress={box.record} />
      <Add box={box} />
    </div>
  )
