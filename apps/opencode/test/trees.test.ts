// The sidebar section and side column, built with a fake host kit: each node is a plain record, so
// the test can read what would be drawn and which press runs what.
import assert from "node:assert/strict"
import { test } from "node:test"
import { type UiKit, sidebarSection, sideColumn } from "../src/gui/trees.ts"

type Node = { kind: string; props: Record<string, unknown>; children?: Node[] }

const kit: UiKit = {
  col: (props, children) => ({ kind: "col", props, children: children as Node[] }),
  row: (props, children) => ({ kind: "row", props, children: children as Node[] }),
  text: (text, props = {}) => ({ kind: "text", props: { text, ...props } }),
  button: (props) => ({ kind: "button", props }),
  embed: (props) => ({ kind: "embed", props }),
}
const handle = (fn: () => void) => fn

const thread = (id: string, title: string) => ({ id, title, owner: "ses_1" })

test("the sidebar section draws nothing when no thread waits on the user", () => {
  assert.equal(sidebarSection(kit, handle, [], () => {}), null)
})

test("the sidebar section lists each waiting thread, and a press opens that thread", () => {
  const opened: string[] = []
  const node = sidebarSection(
    kit,
    handle,
    [thread("a", "Deploy"), thread("b", "Review")],
    (id) => opened.push(id),
  ) as Node
  const buttons = node.children!.slice(1) as Node[]
  assert.deepEqual(
    buttons.map((button) => button.props.text),
    ["Deploy", "Review"],
  )
  assert.equal(buttons[0].props.variant, "ghost")
  ;(buttons[1].props.onPress as () => void)()
  assert.deepEqual(opened, ["b"])
})

test("the side column shows the embed once it exists", () => {
  const node = sideColumn(kit, handle, { embed: "emb_1", error: null }, () => {}) as Node
  const body = node.children![1] as Node
  assert.equal(body.kind, "embed")
  assert.equal(body.props.embed, "emb_1")
  assert.equal(body.props.grow, 1)
})

test("the side column shows a status while the embed is opening, and the error when it fails", () => {
  const opening = sideColumn(kit, handle, { embed: null, error: null }, () => {}) as Node
  assert.match(String((opening.children![1] as Node).props.text), /Opening/)

  const failed = sideColumn(kit, handle, { embed: null, error: "boom" }, () => {}) as Node
  assert.equal((failed.children![1] as Node).props.text, "boom")
})

test("the side column's close button runs the close callback", () => {
  let closed = 0
  const node = sideColumn(kit, handle, { embed: "e", error: null }, () => closed++) as Node
  const header = node.children![0] as Node
  const close = header.children![1] as Node
  ;(close.props.onPress as () => void)()
  assert.equal(closed, 1)
})
