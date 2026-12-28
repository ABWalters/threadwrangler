// The comment box's state, the same in every concept: words, pictures, voice, and where it is.
import { useEffect, useState } from "react"
import { type TargetId, targets } from "./targets"

export type Mode = "idle" | "recording" | "writing"
export type Start = {
  target?: TargetId
  text?: string
  pictures?: number
  mode?: Mode
  editing?: boolean
  // The page has been scrolled away from the target.
  away?: boolean
  // Closed, with what was added waiting on the page.
  added?: "words" | "spoken"
}

const SPOKEN = "Say how long it waits before the first retry."

export function useBox(start: Start) {
  const [target, setTarget] = useState<TargetId>(start.target ?? "long")
  const [open, setOpen] = useState(!start.added)
  const [text, setText] = useState(start.text ?? "")
  const [pictures, setPictures] = useState(start.pictures ?? 0)
  const [mode, setMode] = useState<Mode>(start.mode ?? "idle")
  const [editing, setEditing] = useState(!!start.editing)
  const [seconds, setSeconds] = useState(start.mode === "recording" ? 7 : 0)
  const [added, setAdded] = useState<{ at: TargetId; text: string; spoken: boolean } | null>(
    start.added ? { at: target, text: SPOKEN, spoken: start.added === "spoken" } : null,
  )
  const live = mode === "recording" && !start.mode
  useEffect(() => {
    if (!live) return
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(timer)
  }, [live])
  const clear = () => {
    setOpen(false)
    setText("")
    setPictures(0)
    setMode("idle")
    setEditing(false)
  }
  return {
    target: targets[target] as (typeof targets)[TargetId],
    open,
    text,
    pictures,
    mode,
    editing,
    seconds,
    added,
    ready: mode === "recording" || text.trim() !== "" || pictures > 0,
    type: setText,
    addPicture: () => setPictures((n) => Math.min(4, n + 1)),
    dropPicture: () => setPictures((n) => n - 1),
    record: () => {
      setSeconds(0)
      setMode("recording")
    },
    discard: () => setMode("idle"),
    // Stops and puts the words in the box.
    stop: () => {
      setMode("writing")
      setTimeout(() => {
        setText((t) => `${t}${t ? " " : ""}${SPOKEN}`)
        setMode("idle")
      }, 1200)
    },
    add: () => {
      const spoken = mode === "recording"
      setAdded({ at: target, text: spoken ? SPOKEN : text, spoken })
      clear()
      if (spoken) setTimeout(() => setAdded((a) => a && { ...a, spoken: false }), 1600)
    },
    close: clear,
    // A tap on the page: closes an empty box, or opens one there.
    tap: (id: TargetId) => {
      if (open && (text || pictures || mode !== "idle")) return
      if (open && id === target) return clear()
      clear()
      setTarget(id)
      setOpen(true)
    },
  }
}
export type Box = ReturnType<typeof useBox>
