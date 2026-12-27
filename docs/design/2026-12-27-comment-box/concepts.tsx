// The comment box as it is now, and the four concepts.
import { Add, Close, Field, Icon, Quote, Says, Thumbs, Tool, Voice, Writing } from "./parts"
import { kindWord } from "./targets"
import type { Box } from "./useBox"

export type Look = "now" | "line" | "tab" | "ghost" | "place"
// `away`: the target is out of sight. `onSee` brings it back.
type Props = { box: Box; away: boolean; onSee: () => void }

function Now({ box }: Props) {
  const { target, editing } = box
  const words = editing
    ? "Edit your comment"
    : target.kind === "words"
      ? `“${target.words}”`
      : `Comment on this ${kindWord[target.kind]}`
  const add = (
    <button type="button" className="cb-big" disabled={!box.ready} onClick={box.add}>
      {editing ? "Save" : "Add"}
    </button>
  )
  return (
    <div className="cb-now">
      <i className="cb-arrow" />
      <div className="cb-glass">
        <div className="cb-head">
          <span className="cb-cut">{words}</span>
          {box.mode === "idle" && <Tool icon="close" label="Close" size={24} onPress={box.close} />}
        </div>
        <Thumbs box={box} />
        {box.mode !== "idle" ? (
          <Voice box={box} end={add} />
        ) : (
          <div className="cb-row">
            <Tool icon="plus" label="Add a picture" size={24} onPress={box.addPicture} />
            <Field box={box} placeholder="Your comment…" />
            <Tool icon="mic" label="Dictate" size={22} onPress={box.record} />
            {add}
          </div>
        )}
      </div>
    </div>
  )
}

// A. The target's own words on one small line inside the card.
const Line = ({ box, onSee }: Props) => (
  <div className="cb-glass cb-line">
    <div className="cb-top">
      <Quote box={box} onSee={onSee} />
      {box.mode === "idle" && <Close box={box} />}
    </div>
    <Thumbs box={box} />
    <Writing box={box} placeholder="Comment…" />
  </div>
)

// B. The reply bar's row, with the target on a tab of its own above it.
const Tab = ({ box, onSee }: Props) => (
  <div className="cb-tabbed">
    <div className="cb-tab">
      <Quote box={box} onSee={onSee} />
      {box.mode === "idle" && <Close box={box} size={11} />}
    </div>
    <div className="cb-glass">
      <Thumbs box={box} />
      <Writing box={box} placeholder="Comment…" />
    </div>
  </div>
)

const Return = ({ box, onSee }: Props) => (
  <button type="button" className="cb-return" onClick={onSee}>
    <Icon name="up" size={14} w={2.4} />
    <Says target={box.target} />
  </button>
)

// C. One row. The target is the placeholder; its highlight in the page says the rest.
const Ghost = (props: Props) => (
  <div className="cb-tabbed">
    {props.away && <Return {...props} />}
    <div className="cb-glass">
      <Thumbs box={props.box} />
      <Writing
        box={props.box}
        placeholder={props.box.editing ? "Edit your comment…" : `On “${props.box.target.words}”`}
      />
    </div>
  </div>
)

// D. The words are written in the page, under their target; only the tools are on the keyboard.
const Place = (props: Props) => (
  <div className="cb-tabbed">
    {props.away && <Return {...props} />}
    <div className="cb-glass">
      {props.box.mode !== "idle" ? (
        <Voice box={props.box} end={<Add box={props.box} />} />
      ) : (
        <div className="cb-row">
          <button type="button" className="cb-cancel" onClick={props.box.close}>
            Cancel
          </button>
          <span className="cb-gap" />
          <Tool icon="plus" label="Add a picture" onPress={props.box.addPicture} />
          <Tool icon="mic" label="Dictate" onPress={props.box.record} />
          <Add box={props.box} />
        </div>
      )}
    </div>
  </div>
)

export const InPage = ({ box }: { box: Box }) => (
  <div className="cb-inpage">
    <Thumbs box={box} />
    {box.mode === "recording" ? (
      <span className="cb-hear">Recording…</span>
    ) : (
      <Field box={box} placeholder="Comment…" />
    )}
  </div>
)

const looks = { now: Now, line: Line, tab: Tab, ghost: Ghost, place: Place }
export function Dock({ look, ...props }: Props & { look: Look }) {
  const Shape = looks[look]
  return <Shape {...props} />
}
