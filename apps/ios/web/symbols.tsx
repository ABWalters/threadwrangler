// Web stand-in for expo-symbols (SF Symbols, iOS only). Draws a text glyph for the few names the
// app uses, so layout is visible; the real symbol shapes are not reproduced.
import type { ReactNode } from "react"
import { type StyleProp, Text, type TextStyle } from "react-native"

const GLYPHS: Record<string, string> = {
  "chevron.right": "›",
  "chevron.left": "‹",
  "chevron.down": "⌄",
  "chevron.up": "⌃",
  ellipsis: "…",
  "ellipsis.circle": "⋯",
  bell: "♪",
  "bell.slash": "♪",
  plus: "+",
  xmark: "×",
  checkmark: "✓",
  gear: "⚙",
  magnifyingglass: "⌕",
  moon: "☾",
  "moon.fill": "☾",
  archivebox: "▤",
  "tray.and.arrow.up": "⤒",
}

export const glyph = (name: string): string => GLYPHS[name] ?? "•"

type Props = {
  name: string | Record<string, string>
  size?: number
  tintColor?: string
  style?: StyleProp<TextStyle>
  children?: ReactNode
}

export function SymbolView({ name, size = 20, tintColor, style }: Props) {
  const label = typeof name === "string" ? name : (Object.values(name)[0] ?? "")
  return (
    <Text
      accessibilityElementsHidden
      style={[
        {
          fontSize: size,
          lineHeight: size + 2,
          width: size,
          textAlign: "center",
          color: tintColor,
        },
        style,
      ]}
    >
      {glyph(label)}
    </Text>
  )
}
