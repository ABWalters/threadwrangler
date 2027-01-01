// Web stand-in for @react-native-community/datetimepicker: a native date or time input with the
// same `value` and `onChange(event, date)` shape.
import { createElement } from "react"

type Props = {
  value: Date
  mode?: "date" | "time" | "datetime"
  onChange?: (event: { type: "set" | "dismissed" }, date?: Date) => void
  [extra: string]: unknown
}

const pad = (n: number) => String(n).padStart(2, "0")

export default function DateTimePicker({ value, mode = "date", onChange }: Props) {
  const isTime = mode === "time"
  const text = isTime
    ? `${pad(value.getHours())}:${pad(value.getMinutes())}`
    : `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
  return createElement("input", {
    type: isTime ? "time" : "date",
    value: text,
    onChange: (event: { target: { value: string } }) => {
      const [a, b] = event.target.value.split(/[-:]/).map(Number)
      const next = new Date(value)
      if (isTime) next.setHours(a ?? 0, b ?? 0)
      else next.setFullYear(a ?? 1970, (b ?? 1) - 1, 1)
      onChange?.({ type: "set" }, next)
    },
  })
}

export { DateTimePicker }
