// A thread's milestones as the app draws them: the strip on a card, and the rows the page header
// opens to. What they say comes from the core (plan.ts).
import { type PlanMark, type PlanView, planLines } from "@threadwrangler/core"
import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { Icon, T } from "../ui/kit.tsx"
import { color } from "../ui/theme.ts"
import { type } from "./text.ts"

// The header's line draws short pieces (14 pt each), not a bar across the row.
export function Segments({ plan, short }: { plan: PlanView; short?: boolean }) {
  return (
    <View accessible accessibilityLabel={plan.label} style={short ? styles.short : styles.segments}>
      {plan.marks.map((mark, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the pieces are places in a fixed row
        <View
          key={i}
          style={[
            short ? styles.shortPiece : styles.segment,
            short ? SHORT_MARK[mark] : styles[mark],
          ]}
        />
      ))}
    </View>
  )
}

export function PlanStrip({ plan }: { plan: PlanView }) {
  return (
    <View style={styles.strip}>
      <Segments plan={plan} />
      <T style={[type.small, type.muted]}>{plan.count}</T>
    </View>
  )
}

const SAID: Record<PlanMark, string> = {
  reached: "Reached",
  now: "Under way",
  quiet: "Under way",
  you: "Waiting on you",
  ahead: "Ahead",
}

// The milestones, one row each. A long list folds what is reached to one line until asked for.
export function PlanRows({ plan }: { plan: PlanView }) {
  const [all, setAll] = useState(false)
  return (
    <View style={styles.rows}>
      {planLines(plan, all).map((line) =>
        line.kind === "more" ? (
          <Pressable
            key={line.text}
            accessibilityRole="button"
            onPress={() => setAll(true)}
            style={[styles.row, styles.more]}
          >
            <View style={styles.mark}>
              <Icon name="chevron.right" size={12} tint={color.mutedForeground} />
            </View>
            <T style={[type.body, type.muted]}>{line.text}</T>
          </Pressable>
        ) : (
          <View
            key={line.text}
            accessible
            accessibilityLabel={`${SAID[line.mark]}: ${line.text}. ${line.meta}`}
            style={styles.row}
          >
            <View style={styles.mark}>
              {line.mark === "reached" ? (
                <Icon name="checkmark" size={14} tint={color.reached} />
              ) : (
                <View style={[styles.dot, DOT[line.mark]]} />
              )}
            </View>
            <T
              style={[
                type.body,
                styles.text,
                line.mark === "reached" || line.mark === "ahead" ? type.muted : type.bold,
              ]}
            >
              {line.text}
            </T>
            <T style={[type.small, type.muted]}>{line.meta}</T>
          </View>
        ),
      )}
    </View>
  )
}

const DOT = StyleSheet.create({
  now: { borderWidth: 7, borderColor: color.foreground },
  quiet: { borderWidth: 1.5, borderStyle: "dashed", borderColor: color.foreground },
  you: { borderWidth: 7, borderColor: color.agent },
  ahead: { borderWidth: 1.5, borderColor: color.borderStrong },
})

const styles = StyleSheet.create({
  strip: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 },
  segments: { flex: 1, flexDirection: "row", alignItems: "center", gap: 3 },
  segment: { flex: 1, borderRadius: 4 },
  short: { flexDirection: "row", alignItems: "center", gap: 2 },
  shortPiece: { width: 14, borderRadius: 4 },
  reached: { height: 4, backgroundColor: color.reached },
  now: { height: 8, backgroundColor: color.foreground },
  quiet: { height: 8, borderWidth: 1.5, borderColor: color.mutedForeground },
  you: { height: 8, backgroundColor: color.agent },
  ahead: { height: 4, backgroundColor: color.borderStrong },
  rows: { marginTop: 4 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 7 },
  more: { minHeight: 44, alignItems: "center" },
  mark: { width: 20, height: 23, alignItems: "center", justifyContent: "center" },
  dot: { width: 14, height: 14, borderRadius: 7 },
  text: { flex: 1 },
})

const SHORT_MARK = StyleSheet.create({
  reached: { height: 4, backgroundColor: color.reached },
  now: { height: 6, backgroundColor: color.foreground },
  quiet: { height: 6, borderWidth: 1.5, borderColor: color.mutedForeground },
  you: { height: 6, backgroundColor: color.agent },
  ahead: { height: 4, backgroundColor: color.borderStrong },
})
