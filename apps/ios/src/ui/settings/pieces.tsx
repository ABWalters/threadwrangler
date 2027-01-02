// The sections, rows and sheets Settings is made of. Rows are native grouped list rows from
// @expo/ui (SwiftUI on iOS), so a section looks like the system's Settings. The day chips and the
// week line are the app's own drawing, and sit above a section's rows.

import {
  BottomSheet,
  Button,
  Column,
  Host,
  List,
  ListItem,
  Picker,
  Switch,
  Icon as UiIcon,
  Row as UiRow,
  Text as UiText,
} from "@expo/ui"
import { DAY_NAMES } from "@threadwrangler/core"
import type { ReactNode } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { T } from "../kit.tsx"
import { color, font, pt } from "../theme.ts"

// Native Hosts keep the light scheme: the app's own colours are light only.
const SCHEME = "light" as const

export function Section(props: {
  title?: string
  note?: string
  off?: boolean
  // The app's own drawing above the rows (the week line, the day chips).
  top?: ReactNode
  children: ReactNode
}) {
  return (
    <View style={styles.section}>
      {props.title ? (
        <T accessibilityRole="header" style={styles.heading}>
          {props.title}
        </T>
      ) : null}
      {props.note ? <T style={styles.headingNote}>{props.note}</T> : null}
      {props.top}
      <View pointerEvents={props.off ? "none" : "auto"} style={props.off && styles.off}>
        <Host matchContents={{ vertical: true }} colorScheme={SCHEME} style={styles.host}>
          <List>{props.children}</List>
        </Host>
      </View>
    </View>
  )
}

// A row's trailing side: its value, a button of its own, and the disclosure chevron.
function Trailing(props: {
  value?: string
  action?: { label: string; onPress: () => void }
  chevron?: boolean
}) {
  return (
    <UiRow spacing={8}>
      {props.value ? (
        <UiText textStyle={{ color: color.mutedForeground }}>{props.value}</UiText>
      ) : null}
      {props.action ? (
        <Button variant="text" label={props.action.label} onPress={props.action.onPress} />
      ) : null}
      {props.chevron ? (
        <UiIcon name="chevron.right" size={13} color={color.mutedForeground} />
      ) : null}
    </UiRow>
  )
}

export function Row(props: {
  label: string
  note?: string
  value?: string
  onPress?: () => void
  danger?: boolean
  action?: { label: string; onPress: () => void }
}) {
  return (
    <ListItem
      onPress={props.onPress}
      supportingText={props.note}
      colors={props.danger ? { contentColor: color.destructive } : undefined}
      trailing={
        props.value || props.action || (props.onPress && !props.danger) ? (
          <Trailing
            {...(props.value ? { value: props.value } : {})}
            {...(props.action ? { action: props.action } : {})}
            chevron={!!props.onPress && !props.danger && !props.action}
          />
        ) : undefined
      }
    >
      {props.label}
    </ListItem>
  )
}

// A row that picks one of a few values: a native menu, opened from the row's own value.
export function PickRow<V extends string | number>(props: {
  label: string
  note?: string
  value: V
  items: readonly (readonly [string, V])[]
  onChange: (value: V) => void
}) {
  return (
    <ListItem
      supportingText={props.note}
      trailing={
        <Picker appearance="menu" selectedValue={props.value} onValueChange={props.onChange}>
          {props.items.map(([label, value]) => (
            <Picker.Item key={String(value)} label={label} value={value} />
          ))}
        </Picker>
      }
    >
      {props.label}
    </ListItem>
  )
}

export function SwitchRow(props: {
  label: string
  note?: string
  on: boolean
  onChange: (on: boolean) => void
  disabled?: boolean
}) {
  return (
    <ListItem
      supportingText={props.note}
      trailing={
        <Switch
          value={props.on}
          disabled={props.disabled ?? false}
          onValueChange={props.onChange}
        />
      }
    >
      {props.label}
    </ListItem>
  )
}

export function CheckRow(props: {
  label: string
  note?: string
  on: boolean
  onPress: () => void
}) {
  return (
    <ListItem
      onPress={props.onPress}
      supportingText={props.note}
      trailing={props.on ? <UiIcon name="checkmark" size={17} color={color.primary} /> : undefined}
    >
      {props.label}
    </ListItem>
  )
}

// A sheet of choices, for an action rather than a value (such as Pause on all devices). It lists
// the choices as native rows; picking one runs it and closes the sheet.
export function ChooseSheet(props: {
  title: string
  choices: [string, () => void][]
  onClose: () => void
}) {
  return (
    <BottomSheet isPresented onDismiss={props.onClose} snapPoints={["half"]}>
      <Column>
        <UiText textStyle={{ fontWeight: "bold" }}>{props.title}</UiText>
        <List>
          {props.choices.map(([label, run]) => (
            <ListItem
              key={label}
              onPress={() => {
                props.onClose()
                run()
              }}
            >
              {label}
            </ListItem>
          ))}
          <ListItem onPress={props.onClose}>Cancel</ListItem>
        </List>
      </Column>
    </BottomSheet>
  )
}

export function Days(props: {
  picked: number[]
  what: string
  onChange: (days: number[]) => void
}) {
  return (
    <View style={styles.days}>
      {DAY_NAMES.map((name, day) => {
        const on = props.picked.includes(day)
        return (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={`${name}${props.what}`}
            accessibilityState={{ selected: on }}
            onPress={() =>
              props.onChange(
                on ? props.picked.filter((d) => d !== day) : [...props.picked, day].sort(),
              )
            }
            style={[styles.day, on && styles.dayOn]}
          >
            <T style={[styles.dayName, on && { color: color.onPrimary }]}>{name[0]}</T>
          </Pressable>
        )
      })}
    </View>
  )
}

const pct = (part: number) => `${part * 100}%` as const

// The week, Monday to Sunday: dark is quiet, the arrow is now.
export function WeekLine({ quiet, now }: { quiet: [number, number][]; now: number }) {
  return (
    <View accessible accessibilityLabel="Your week. Quiet times are dark.">
      <T style={[styles.now, { left: pct(now) }]}>▼</T>
      <View style={styles.week}>
        {quiet.map(([from, to]) => (
          <View key={from} style={[styles.dark, { left: pct(from), width: pct(to - from) }]} />
        ))}
        {[1, 2, 3, 4, 5, 6].map((day) => (
          <View key={day} style={[styles.tick, { left: pct(day / 7) }]} />
        ))}
      </View>
    </View>
  )
}

export const styles = StyleSheet.create({
  section: { marginTop: 30 },
  heading: {
    fontFamily: font.medium,
    fontSize: pt(13),
    letterSpacing: 0.3,
    textTransform: "uppercase",
    color: color.mutedForeground,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  headingNote: { fontSize: pt(13), color: color.mutedForeground, marginTop: -4, marginBottom: 6 },
  host: { width: "100%" },
  off: { opacity: 0.45 },
  meta: { fontSize: pt(13), color: color.mutedForeground },
  days: { flexDirection: "row", justifyContent: "space-between", marginVertical: 10 },
  day: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: color.borderStrong,
  },
  dayOn: { backgroundColor: color.primary, borderColor: color.primary },
  dayName: { fontFamily: font.medium },
  week: { height: 16, borderRadius: 5, overflow: "hidden", backgroundColor: color.muted },
  dark: { position: "absolute", top: 0, bottom: 0, backgroundColor: color.primary },
  tick: { position: "absolute", top: 0, bottom: 0, width: 1, backgroundColor: color.background },
  now: { fontSize: pt(10), marginLeft: -5, width: 12 },
})
