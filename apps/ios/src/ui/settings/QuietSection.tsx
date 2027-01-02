// Quiet days and hours, what happens when they end, and whose clock they follow.
import type { Settings, SettingsPatch } from "@threadwrangler/contract"
import { sayDays, sayWindow, weekLine, zoneName } from "@threadwrangler/core"
import { StyleSheet, View } from "react-native"
import { T } from "../kit.tsx"
import { color, pt } from "../theme.ts"
import { Days, PickRow, Row, Section, styles, WeekLine } from "./pieces.tsx"

const MAX_WINDOWS = 10

export function QuietSection(props: {
  settings: Settings
  now: number
  name: string
  off: boolean
  save: (patch: SettingsPatch) => Promise<boolean>
  edit: (window: number) => void
  // Where it applies, after the heading.
  where: string
}) {
  const { settings, save, name } = props
  const week = weekLine(settings, props.now)
  const days = settings.quietDays.length ? sayDays(settings.quietDays) : "none. Tap a day."
  const add = async () => {
    const window = { days: [0, 1, 2, 3, 4], from: 12 * 60, to: 13 * 60 }
    const at = settings.windows.length
    if (await save({ windows: [...settings.windows, window] })) props.edit(at)
  }
  const top = (
    <View style={local.week}>
      <WeekLine quiet={week.quiet} now={week.now} />
      <Days
        picked={settings.quietDays}
        what=", quiet all day"
        onChange={(quietDays) => void save({ quietDays })}
      />
      <T style={styles.meta}>
        <T style={local.bold}>Quiet days:</T> {days} Dark is quiet.
      </T>
    </View>
  )
  return (
    <Section title="Quiet" note={props.where} off={props.off} top={top}>
      {settings.windows.map((w, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: windows have no id; order is their name
        <Row key={i} label={sayWindow(w)} note={sayDays(w.days)} onPress={() => props.edit(i)} />
      ))}
      {settings.windows.length < MAX_WINDOWS && (
        <Row label="Add quiet hours" value="＋" onPress={() => void add()} />
      )}
      <PickRow
        label="When quiet ends"
        note="One summary counts only what still needs you. With Nothing, it waits on Home."
        value={settings.after}
        items={[
          ["One summary", "summary"],
          ["Nothing", "nothing"],
        ]}
        onChange={(after) => void save({ after })}
      />
      <PickRow
        label="Time zone"
        note={settings.zoneMode === "auto" ? `Follows this ${name}` : "Fixed"}
        value={settings.zoneMode}
        items={[
          [`Follow my ${name}`, "auto"],
          [`Always ${zoneName(settings.zone)}`, "fixed"],
        ]}
        onChange={(zoneMode) =>
          void save(
            zoneMode === "auto"
              ? {
                  zoneMode: "auto",
                  deviceZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                }
              : { zoneMode: "fixed" },
          )
        }
      />
    </Section>
  )
}

const local = StyleSheet.create({
  week: {
    paddingTop: 6,
    paddingBottom: 12,
  },
  bold: { fontSize: pt(13), color: color.foreground },
})
