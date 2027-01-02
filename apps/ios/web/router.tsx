// Web stand-in for expo-router, used by the app's own code only. Everything is the real module,
// except Stack.Toolbar: its header items are native (UIKit) and have no web build, so the buttons
// are drawn where the screen declares them, at its top corners.

import * as Router from "expo-router"
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"
import { glyph } from "./symbols.tsx"

export * from "expo-router"

type ButtonProps = {
  icon?: string
  accessibilityLabel?: string
  disabled?: boolean
  onPress?: () => void
  children?: React.ReactNode
}

function ToolbarButton({ icon, accessibilityLabel, disabled, onPress, children }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, disabled && styles.disabled]}
    >
      {children ?? <Text style={styles.glyph}>{glyph(icon ?? "")}</Text>}
    </Pressable>
  )
}

function ToolbarIcon({ sf }: { sf: string }) {
  return <Text style={styles.glyph}>{glyph(sf)}</Text>
}

function ToolbarBadge({ children }: { children?: React.ReactNode }) {
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{children}</Text>
    </View>
  )
}

// A row in the page flow, so it never covers the screen's own title (the native header is not drawn).
function ToolbarRoot({
  placement,
  children,
}: {
  placement?: "left" | "right"
  children?: React.ReactNode
}) {
  const justify: ViewStyle = { justifyContent: placement === "left" ? "flex-start" : "flex-end" }
  return <View style={[styles.bar, justify]}>{children}</View>
}

// A menu has no web form: its trigger is drawn as a button that opens nothing. A menu with a title is
// a sub-menu of a native menu, so it draws nothing here; its items are not drawn either.
function ToolbarMenu({
  icon,
  title,
  accessibilityLabel,
}: {
  icon?: string
  title?: string
  accessibilityLabel?: string
}) {
  if (title) return null
  return <ToolbarButton icon={icon} accessibilityLabel={accessibilityLabel} />
}

function ToolbarMenuAction(_props: { children?: React.ReactNode }) {
  return null
}

const Toolbar = Object.assign(ToolbarRoot, {
  Button: ToolbarButton,
  Icon: ToolbarIcon,
  Badge: ToolbarBadge,
  Menu: ToolbarMenu,
  MenuAction: ToolbarMenuAction,
})

// The real Stack with the toolbar parts added; Stack.Screen and the rest are unchanged.
export const Stack = Object.assign(Router.Stack, { Toolbar })

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 44,
    paddingHorizontal: 8,
  },
  button: { minWidth: 32, height: 32, alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.35 },
  glyph: { fontSize: 20, lineHeight: 24, color: "#0a84ff" },
  badge: {
    position: "absolute",
    top: 0,
    right: 0,
    minWidth: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: "#ff3b30",
  },
  badgeText: { fontSize: 11, color: "#ffffff", textAlign: "center" },
})
