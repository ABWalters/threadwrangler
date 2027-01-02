// Web stand-in for react-native-keyboard-controller. A browser has no keyboard that pushes the
// page up, so these render as their plain React Native parts. The scroll view keeps the ref method
// the app calls (assureFocusedInputVisible), as a no-op.
import { type ComponentProps, forwardRef, type ReactNode, useImperativeHandle } from "react"
import { ScrollView, View } from "react-native"

export function KeyboardProvider({ children }: { children?: ReactNode }) {
  return <>{children}</>
}

export type KeyboardAwareScrollViewRef = { assureFocusedInputVisible: () => void }

export const KeyboardAwareScrollView = forwardRef<
  KeyboardAwareScrollViewRef,
  ComponentProps<typeof ScrollView> & { bottomOffset?: number }
>(function KeyboardAwareScrollView({ bottomOffset: _offset, ...props }, ref) {
  useImperativeHandle(ref, () => ({ assureFocusedInputVisible: () => {} }), [])
  return <ScrollView {...props} />
})

export type KeyboardAwareScrollViewProps = ComponentProps<typeof KeyboardAwareScrollView>

export function KeyboardStickyView(props: ComponentProps<typeof View>) {
  return <View {...props} />
}

export function useKeyboardState(): { isVisible: boolean; height: number } {
  return { isVisible: false, height: 0 }
}
