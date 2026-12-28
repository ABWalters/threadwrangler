// The Markdown blocks with a shape of their own: lists, alerts and collapsible sections.
import type { AlertKind, PageNode, TreeNode } from "@threadwrangler/contract"
import type { SFSymbol } from "expo-symbols"
import { type ReactNode, useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { Icon, T } from "../ui/kit.tsx"
import { color } from "../ui/theme.ts"
import { Inline } from "./Inline.tsx"
import { type Draw, Nodes } from "./Node.tsx"
import { Part } from "./Part.tsx"
import { type } from "./text.ts"

export function List({ node, draw }: { node: Extract<PageNode, { type: "list" }>; draw: Draw }) {
  return (
    <View style={styles.list}>
      {node.children.map((child, i) => {
        const item = child as Extract<PageNode, { type: "listItem" }>
        const task = typeof item.checked === "boolean"
        const children = item.children as TreeNode[]
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: a list keeps its order
          <Part key={i} node={child as TreeNode}>
            <View style={styles.item}>
              {task ? (
                <View
                  accessible
                  accessibilityLabel={item.checked ? "Done" : "Not done"}
                  style={[styles.check, item.checked && styles.checked]}
                >
                  {item.checked ? <Icon name="checkmark" size={11} tint={color.onPrimary} /> : null}
                </View>
              ) : (
                <T style={[type.body, type.muted, styles.marker]}>
                  {node.ordered ? `${(node.start ?? 1) + i}.` : "•"}
                </T>
              )}
              <View style={styles.grow}>
                <Nodes nodes={item.spread ? children : children.flatMap(unwrap)} draw={draw} />
              </View>
            </View>
          </Part>
        )
      })}
    </View>
  )
}

// A tight list's paragraph is its line, with no space of its own.
const unwrap = (node: TreeNode) => (node.type === "paragraph" ? (node.children ?? []) : [node])

// The web's tokens (DESIGN.md, Markdown) in hex: tint, bar and icon colour, and the SF Symbol that
// stands for each tone, as the web's Lucide icon does.
const ALERTS: Record<
  AlertKind,
  { title: string; icon: SFSymbol; tint: string; bar: string; mark: string }
> = {
  note: { title: "Note", icon: "info.circle", tint: color.muted, bar: "#a9a49e", mark: "#6b6e76" },
  tip: { title: "Tip", icon: "lightbulb", tint: "#e7f3ec", bar: "#66927a", mark: "#3d7055" },
  important: {
    title: "Important",
    icon: "exclamationmark.shield",
    tint: "#e6edfc",
    bar: "#4252cf",
    mark: "#4252cf",
  },
  warning: {
    title: "Warning",
    icon: "exclamationmark.triangle",
    tint: "#fdf2dd",
    bar: "#ca933e",
    mark: "#a06616",
  },
  caution: {
    title: "Caution",
    icon: "exclamationmark.octagon",
    tint: "#ffedeb",
    bar: "#bd423a",
    mark: "#bd423a",
  },
}

// A rounded tinted box with a straight bar inside it, the icon and the title. The bar is a view,
// not a border: a border on a rounded box bends into a crescent at each corner.
export function Alert({ kind, children }: { kind: AlertKind; children: ReactNode }) {
  const spec = ALERTS[kind] ?? ALERTS.note
  return (
    <View style={[styles.alert, { backgroundColor: spec.tint }]}>
      <View style={[styles.alertBar, { backgroundColor: spec.bar }]} />
      <View style={styles.alertTitle}>
        <Icon name={spec.icon} size={16} tint={spec.mark} />
        <T style={[type.small, type.bold]}>{spec.title}</T>
      </View>
      {children}
    </View>
  )
}

export function Details({ node, draw }: { node: TreeNode; draw: Draw }) {
  const [open, setOpen] = useState(!!node.attributes?.some((a) => a.name === "open"))
  const all = node.children ?? []
  const isSummary = (n: TreeNode) =>
    n.name === "summary" || !!n.children?.some((c) => c.name === "summary")
  const summary = all.filter(isSummary)
  return (
    <View style={styles.details}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.summary}
      >
        <Icon name={open ? "chevron.down" : "chevron.right"} size={12} />
        <T style={[type.strong, styles.grow]}>
          <Inline nodes={summary.flatMap(summaryText)} />
        </T>
      </Pressable>
      {open && <Nodes nodes={all.filter((n) => !isSummary(n))} draw={draw} />}
    </View>
  )
}

const summaryText = (n: TreeNode): TreeNode[] =>
  n.name === "summary" ? (n.children ?? []) : (n.children ?? []).flatMap(summaryText)

const styles = StyleSheet.create({
  list: { marginVertical: 4 },
  item: { flexDirection: "row", gap: 8, marginVertical: 2 },
  marker: { minWidth: 18, textAlign: "right" },
  grow: { flex: 1 },
  check: {
    width: 16,
    height: 16,
    marginTop: 3,
    marginHorizontal: 1,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: color.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  checked: { backgroundColor: color.agent, borderColor: color.agent },
  alert: {
    marginVertical: 8,
    paddingVertical: 12,
    paddingLeft: 24,
    paddingRight: 16,
    borderRadius: 12,
  },
  alertBar: { position: "absolute", top: 12, bottom: 12, left: 10, width: 3, borderRadius: 2 },
  alertTitle: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  details: {
    marginVertical: 6,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  summary: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
})
