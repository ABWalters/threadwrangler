// One set of quiet hours: its start, end and days. Each change saves.

import DateTimePicker from "@react-native-community/datetimepicker"
import type { QuietWindow } from "@threadwrangler/contract"
import { sayDays, sayMinutes } from "@threadwrangler/core"
import { useState } from "react"
import { View } from "react-native"
import { T } from "../kit.tsx"
import { color } from "../theme.ts"
import { Days, Row, Section, styles } from "./pieces.tsx"

// A day without a clock change, so the wheel shows every time.
const asDate = (minutes: number) => new Date(2001, 0, 15, Math.floor(minutes / 60), minutes % 60)

export function WindowEditor(props: {
  window: QuietWindow
  change: (window: QuietWindow) => void
  remove: () => void
}) {
  const { window } = props
  const [open, setOpen] = useState<"from" | "to">("from")
  // The time picker is the system's own, so it sits below the rows, not inside the list.
  return (
    <View>
      <Section title="Times">
        <Row label="Starts" value={sayMinutes(window.from)} onPress={() => setOpen("from")} />
        <Row
          label="Ends"
          {...(window.to <= window.from ? { note: "The next day" } : {})}
          value={sayMinutes(window.to)}
          onPress={() => setOpen("to")}
        />
      </Section>
      {open && (
        <DateTimePicker
          value={asDate(window[open])}
          mode="time"
          display="spinner"
          locale="en_GB"
          accentColor={color.primary}
          onValueChange={(_event, next) =>
            props.change({ ...window, [open]: next.getHours() * 60 + next.getMinutes() })
          }
        />
      )}
      <Section title="Starts on">
        <Days picked={window.days} what="" onChange={(days) => props.change({ ...window, days })} />
        <T style={styles.meta}>
          {window.days.length
            ? `${sayDays(window.days)}.`
            : "Choose at least one day, or this does nothing."}
        </T>
      </Section>
      <Section title="">
        <Row danger label="Delete these quiet hours" onPress={props.remove} />
      </Section>
    </View>
  )
}
