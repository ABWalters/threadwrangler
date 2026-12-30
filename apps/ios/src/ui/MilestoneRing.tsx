// The thread's orb inside a 44 pt ring of its milestones (design A, docs/design/2026-12-29-home-mail):
// one arc per milestone, done, current or remaining. The core draws the arcs; this only paints them.
import { type RingSegment, ringArcs } from "@threadwrangler/core"
import type { ReactNode } from "react"
import { StyleSheet, View } from "react-native"
import Svg, { Path } from "react-native-svg"
import { color } from "./theme.ts"

const SIZE = 44

const ARC: Record<RingSegment, string> = {
  done: color.done,
  current: color.agent,
  remaining: color.borderStrong,
}

export function MilestoneRing({
  ring,
  children,
}: {
  ring: RingSegment[] | null
  children: ReactNode
}) {
  return (
    <View style={styles.box}>
      {ring && ring.length > 0 && (
        <Svg style={StyleSheet.absoluteFill} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          {ringArcs(ring, SIZE).map((arc, i) => (
            <Path
              // The arc's own path is unique to its place in the ring, so it is a stable key.
              key={arc.d}
              d={arc.d}
              fill="none"
              stroke={ARC[arc.kind]}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          ))}
        </Svg>
      )}
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" },
})
