// Web stand-in for @react-native-community/datetimepicker: a native input with the same `value` and
// `onValueChange(event, date)` shape the app uses. Modes: date, time and datetime.
import { createElement } from "react"

type Mode = "date" | "time" | "datetime"

type Props = {
  value: Date
  mode?: Mode
  onValueChange?: (event: { type: "set" | "dismissed" }, date: Date) => void
  [extra: string]: unknown
}

const pad = (n: number) => String(n).padStart(2, "0")

const INPUT_TYPE: Record<Mode, string> = { date: "date", time: "time", datetime: "datetime-local" }

function formatFor(mode: Mode, value: Date): string {
  const date = `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
  const time = `${pad(value.getHours())}:${pad(value.getMinutes())}`
  if (mode === "time") return time
  if (mode === "datetime") return `${date}T${time}`
  return date
}

// Applies the typed text to a copy of `value`; the fields the mode does not show are kept.
function parse(mode: Mode, text: string, value: Date): Date | null {
  const [datePart = "", timePart = ""] = text.split("T")
  const next = new Date(value)
  if (mode !== "time") {
    const [y, m, d] = datePart.split("-").map(Number)
    if (!y || !m || !d) return null
    next.setFullYear(y, m - 1, d)
  }
  if (mode !== "date") {
    const [h, min] = (mode === "time" ? text : timePart).split(":").map(Number)
    if (h === undefined || min === undefined || Number.isNaN(h) || Number.isNaN(min)) return null
    next.setHours(h, min)
  }
  return Number.isNaN(next.getTime()) ? null : next
}

export default function DateTimePicker({ value, mode = "date", onValueChange }: Props) {
  return createElement("input", {
    type: INPUT_TYPE[mode],
    value: formatFor(mode, value),
    onChange: (event: { target: { value: string } }) => {
      const next = parse(mode, event.target.value, value)
      if (next) onValueChange?.({ type: "set" }, next)
    },
  })
}

export { DateTimePicker }
