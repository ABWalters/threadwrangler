// Web stand-in for react-native-webview: an iframe with the same `source` and `onLoadEnd` props.
// Page content only reaches the test view as the hub's own pages, so the frame needs no message bridge.
import { createElement, type ReactNode } from "react"
import { type StyleProp, View, type ViewStyle } from "react-native"

type Source = { uri: string } | { html: string }

type Props = {
  source: Source
  style?: StyleProp<ViewStyle>
  onLoadEnd?: () => void
  children?: ReactNode
  [extra: string]: unknown
}

export function WebView({ source, style, onLoadEnd }: Props) {
  const frame = "uri" in source ? { src: source.uri } : { srcDoc: source.html }
  return (
    <View style={[{ flex: 1 }, style]}>
      {createElement("iframe", {
        ...frame,
        title: "web view",
        onLoad: () => onLoadEnd?.(),
        style: { border: 0, width: "100%", height: "100%" },
      })}
    </View>
  )
}
