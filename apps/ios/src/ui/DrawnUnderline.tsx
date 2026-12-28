// The hand-drawn underline under "Sent." and "Finished." (the web's `.sent-stamp` and
// `.finish-stamp`): one pen stroke, 2 pt with round ends, drawn once in 600 ms ease-out after 120 ms
// when `play` is set. Reduced motion shows it whole, and so does a word that is not playing.
import { useEffect } from "react"
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated"
import Svg, { Path } from "react-native-svg"

const AnimatedPath = Animated.createAnimatedComponent(Path)
// The stroke's length: the path is shorter, so a dash this long covers all of it.
const DASH = 100
const PATH = "M2 6c16-3 36-4 55-2 8 .8 15 1.4 23 0"

export function DrawnUnderline(props: { color: string; play: boolean }) {
  const reduced = useReducedMotion()
  const drawn = useSharedValue(props.play && !reduced ? DASH : 0)
  useEffect(() => {
    if (!props.play || reduced) return
    drawn.value = withDelay(120, withTiming(0, { duration: 600, easing: Easing.out(Easing.quad) }))
  }, [props.play, reduced, drawn])
  const animated = useAnimatedProps(() => ({ strokeDashoffset: drawn.value }))
  return (
    <Svg
      pointerEvents="none"
      width={84}
      height={10}
      viewBox="0 0 84 10"
      style={{ position: "absolute", left: -2, bottom: -6, overflow: "visible" }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <AnimatedPath
        d={PATH}
        fill="none"
        stroke={props.color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray={[DASH, DASH]}
        animatedProps={animated}
      />
    </Svg>
  )
}
