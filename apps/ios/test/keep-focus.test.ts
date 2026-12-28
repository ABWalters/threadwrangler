import { expect, test } from "bun:test"
import { AGAIN_MS, keepFocus, SETTLING_MS, TRIES } from "../src/logic/keep-focus.ts"

const settle = () => Bun.sleep(AGAIN_MS + 20)

function box() {
  let at = 0
  let focused = 0
  const guard = keepFocus(
    () => focused++,
    () => at,
  )
  return { guard, focused: () => focused, after: (ms: number) => (at = ms) }
}

test("a field that loses the focus as it opens takes it back", async () => {
  const { guard, focused, after } = box()
  after(350)
  guard.blurred()
  await settle()
  expect(focused()).toBe(1)
})

test("later, closing the keyboard is left alone", async () => {
  const { guard, focused, after } = box()
  after(SETTLING_MS + 1)
  guard.blurred()
  await settle()
  expect(focused()).toBe(0)
})

test("it gives up rather than fight for the keyboard", async () => {
  const { guard, focused } = box()
  for (let i = 0; i <= TRIES; i++) {
    guard.blurred()
    await settle()
  }
  expect(focused()).toBe(TRIES)
})

test("a box that has gone asks for nothing", async () => {
  const { guard, focused } = box()
  guard.blurred()
  guard.stop()
  await settle()
  expect(focused()).toBe(0)
})
